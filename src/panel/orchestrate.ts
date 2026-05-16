import { pickAdapter } from '~/src/adapters/registry';
import { requestMappingViaBackground } from '~/src/ai/messages';
import type { MappingDecision, MappingDescriptor, MappingRequest } from '~/src/ai/types';
import { ALL_KEYS, type AnyKey } from '~/src/dictionary/keys';
import { readKey, resolveAll, type FieldResolution } from '~/src/dictionary/resolver';
import { reconcileAll, type ReconcileOutcome } from '~/src/reconcile';
import { scan } from '~/src/scanner/descriptor';
import type { FieldDescriptor } from '~/src/scanner/types';
import { findOverrideForHost, getProfile, type Profile } from '~/src/storage';
import { buildPanelState } from './build-state';
import { buildDrafts } from './drafts';
import type { PanelItemDraft, PanelState } from './types';

export type PipelineResult = {
  descriptors: FieldDescriptor[];
  outcomes: ReconcileOutcome[];
  state: PanelState;
  formRoot: HTMLElement | null;
  adapterId: string;
};

/**
 * Full scan → resolve (dictionary) → optionally LLM-map unresolved → fill
 * → verify cycle.
 */
export async function runPipeline(): Promise<PipelineResult> {
  const adapter = pickAdapter();
  const formRoot = adapter.findFormRoot?.(document) ?? null;

  const rawScan = scan(formRoot);
  const descriptors = adapter.postScan
    ? adapter.postScan(rawScan.descriptors)
    : rawScan.descriptors;

  const profile = await getProfile();
  const override = await findOverrideForHost(location.hostname);
  const resolutions = resolveAll(descriptors, { profile, override });

  const mappingDecisions = await augmentWithLlmMapping(
    descriptors,
    resolutions,
    profile,
    adapter.id,
  );

  const drafts = await buildDrafts(mappingDecisions, descriptors, profile);

  const inputs = resolutions.map((r) => {
    const descriptor = descriptors.find((d) => d.uid === r.uid)!;
    // File fields are always treated as a fill attempt — the fill engine
    // returns 'unsupported' which the reconciler routes to the manual-
    // upload ⚠ entry. This avoids the false-positive "couldn't identify"
    // chip on every resume/CV field.
    if (descriptor.type === 'file') {
      return {
        uid: r.uid,
        descriptor,
        kind: 'fill' as const,
        value: '',
      };
    }
    if (r.status === 'resolved') {
      return { uid: r.uid, descriptor, kind: 'fill' as const, value: r.value };
    }
    if (r.status === 'missing') {
      return { uid: r.uid, descriptor, kind: 'missing' as const };
    }
    return { uid: r.uid, descriptor, kind: 'unmapped' as const };
  });

  const outcomes = await reconcileAll(inputs, {
    customFill: adapter.customFill?.bind(adapter),
  });

  const state = buildPanelState(
    location.hostname,
    descriptors,
    resolutions,
    outcomes,
    drafts,
  );

  return { descriptors, outcomes, state, formRoot, adapterId: adapter.id };
}

/**
 * For any descriptors still 'unresolved' after the dictionary pass, batch
 * them into a single mapping call. Mutates `resolutions` in place,
 * replacing unresolved entries with the mapped outcome. Decisions of
 * "unknown" or "generate_text" leave the entry as 'unresolved' (Phase 7
 * will handle generate_text drafts).
 */
async function augmentWithLlmMapping(
  descriptors: FieldDescriptor[],
  resolutions: FieldResolution[],
  profile: Profile,
  atsHint: string,
): Promise<MappingDecision[]> {
  const unresolvedIndices = resolutions
    .map((r, i) => (r.status === 'unresolved' ? i : -1))
    .filter((i) => i >= 0);
  if (unresolvedIndices.length === 0) return [];

  const mappingDescriptors: MappingDescriptor[] = [];
  for (const i of unresolvedIndices) {
    const r = resolutions[i]!;
    const d = descriptors.find((desc) => desc.uid === r.uid);
    if (!d) continue;
    const md: MappingDescriptor = {
      uid: d.uid,
      label: d.label,
      type: d.type,
      required: d.required,
      signature: d.signature,
    };
    if (d.options?.length !== undefined) md.options_count = d.options.length;
    mappingDescriptors.push(md);
  }

  if (mappingDescriptors.length === 0) return [];

  const request: MappingRequest = {
    ats_hint: atsHint as MappingRequest['ats_hint'],
    descriptors: mappingDescriptors,
    profile_keys: ALL_KEYS as unknown as string[],
  };

  const decisions = await requestMappingViaBackground(request);
  if (decisions.length === 0) return [];

  const knownKeys = new Set<string>(ALL_KEYS);

  for (const decision of decisions) {
    const idx = resolutions.findIndex((r) => r.uid === decision.uid);
    if (idx < 0) continue;

    if (decision.decision === 'unknown' || decision.decision === 'generate_text') {
      // Leave as unresolved — generate_text drafts are produced separately.
      continue;
    }
    if (!knownKeys.has(decision.decision)) continue;

    resolutions[idx] = readKey(
      decision.uid,
      decision.decision as AnyKey,
      profile,
    );
  }

  return decisions;
}

export type { PanelItemDraft };
