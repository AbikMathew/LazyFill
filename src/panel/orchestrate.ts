import { pickAdapter } from '~/src/adapters/registry';
import { requestMappingViaBackground } from '~/src/ai/messages';
import type { MappingDecision, MappingDescriptor, MappingRequest } from '~/src/ai/types';
import { ALL_KEYS, type AnyKey } from '~/src/dictionary/keys';
import { readKey, resolveAll, type FieldResolution } from '~/src/dictionary/resolver';
import { reconcileAll, type ReconcileInput, type ReconcileOutcome } from '~/src/reconcile';
import { scan } from '~/src/scanner/descriptor';
import type { FieldDescriptor } from '~/src/scanner/types';
import {
  findOverrideForHost,
  getProfile,
  saveProfile,
  setAt,
  type Profile,
} from '~/src/storage';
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
 *
 * Manual fills the user has already entered (e.g. they typed "Kottayam"
 * before opening LazyFill, or they corrected a value between fills) are
 * auto-captured into the profile so the same field auto-fills next time.
 */
export async function runPipeline(): Promise<PipelineResult> {
  const adapter = pickAdapter();
  const formRoot = adapter.findFormRoot?.(document) ?? null;

  const rawScan = scan(formRoot);
  const descriptors = adapter.postScan
    ? adapter.postScan(rawScan.descriptors)
    : rawScan.descriptors;

  let profile = await getProfile();
  const override = await findOverrideForHost(location.hostname);
  const resolutions = resolveAll(descriptors, { profile, override });

  const mappingDecisions = await augmentWithLlmMapping(
    descriptors,
    resolutions,
    profile,
    adapter.id,
  );

  const drafts = await buildDrafts(mappingDecisions, descriptors, profile);

  // Auto-capture manual fills into the profile, and promote their
  // resolutions so the panel shows them as filled rather than missing.
  profile = await captureAndPromoteManualFills(descriptors, resolutions, profile);

  const inputs = buildReconcileInputs(descriptors, resolutions);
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
 * Build the reconcile inputs:
 * - File fields → always handed off to manual upload.
 * - Already-filled fields (current_value non-empty) → kind:'skip' so we
 *   don't overwrite a value the user typed.
 * - Resolved fields with empty current value → kind:'fill', value
 *   re-formatted to match the field's expected format hint (e.g. ISO
 *   date → DD/MM/YYYY when placeholder hints at it).
 * - Missing / unmapped → forwarded as-is.
 */
function buildReconcileInputs(
  descriptors: FieldDescriptor[],
  resolutions: FieldResolution[],
): ReconcileInput[] {
  const inputs: ReconcileInput[] = [];
  for (let i = 0; i < descriptors.length; i++) {
    const d = descriptors[i]!;
    const r = resolutions[i]!;
    const currentValue = d.current_value?.trim() ?? '';

    if (d.type === 'file') {
      inputs.push({ uid: d.uid, descriptor: d, kind: 'fill', value: '' });
      continue;
    }

    if (currentValue) {
      // Field already has a value — don't try to refill.
      inputs.push({ uid: d.uid, descriptor: d, kind: 'skip' });
      continue;
    }

    if (r.status === 'resolved') {
      const value = formatValueForField(r.value, d);
      inputs.push({ uid: d.uid, descriptor: d, kind: 'fill', value });
    } else if (r.status === 'missing') {
      inputs.push({ uid: d.uid, descriptor: d, kind: 'missing' });
    } else {
      inputs.push({ uid: d.uid, descriptor: d, kind: 'unmapped' });
    }
  }
  return inputs;
}

/**
 * If the descriptor's placeholder hints at a specific format (DD/MM/YYYY,
 * MM/DD/YYYY, …), re-format the resolved value so the site accepts it.
 * Currently only date hints are translated; phone E.164 → masked formats
 * could be added later.
 */
function formatValueForField(value: string, d: FieldDescriptor): string {
  const placeholder = d.placeholder ?? '';
  // ISO yyyy-mm-dd → locale-hinted format
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (iso) {
    const [, y, m, day] = iso;
    if (/D{1,2}[/.\-]M{1,2}[/.\-]Y{2,4}/i.test(placeholder)) {
      return `${day}/${m}/${y}`;
    }
    if (/M{1,2}[/.\-]D{1,2}[/.\-]Y{2,4}/i.test(placeholder)) {
      return `${m}/${day}/${y}`;
    }
  }
  return value;
}

/**
 * For descriptors with a non-empty current_value AND a known atom key
 * (dictionary-resolved or LLM-mapped to an atom), persist that value
 * back to the profile and promote the resolution to 'resolved'. This is
 * the active-learning loop: fields the user types once become part of
 * their profile and auto-fill on every subsequent form.
 *
 * Skipped: derived keys (computed values), file fields, fields whose
 * resolution status was 'unresolved' (we don't know what key to store
 * under — that needs a per-site override or manual mapping).
 */
async function captureAndPromoteManualFills(
  descriptors: FieldDescriptor[],
  resolutions: FieldResolution[],
  profile: Profile,
): Promise<Profile> {
  let updated = profile;
  let changed = false;

  for (let i = 0; i < descriptors.length; i++) {
    const d = descriptors[i]!;
    const r = resolutions[i]!;
    const currentValue = d.current_value?.trim();
    if (!currentValue) continue;

    let key: AnyKey | undefined;
    if (r.status === 'resolved' || r.status === 'missing') {
      key = r.key;
    }
    if (!key || isDerivedKey(key)) continue;

    // Skip no-op writes.
    if (r.status === 'resolved' && r.value === currentValue) continue;

    updated = applyManualFillToProfile(updated, key, currentValue);
    changed = true;

    // Promote the resolution so the panel shows this as 'filled'.
    resolutions[i] = {
      uid: r.uid,
      status: 'resolved',
      key,
      value: currentValue,
    };
  }

  if (changed) {
    await saveProfile(updated);
  }
  return updated;
}

function isDerivedKey(key: string): boolean {
  return key.startsWith('derived.');
}

/**
 * Save a single atom into the profile. Some keys need a structured parent
 * object (Compensation), so they're handled specially. Everything else
 * goes through the generic setAt helper.
 */
function applyManualFillToProfile(
  profile: Profile,
  key: string,
  rawValue: string,
): Profile {
  if (key === 'employment.current_compensation.amount') {
    const cc = profile.employment.current_compensation;
    return {
      ...profile,
      employment: {
        ...profile.employment,
        current_compensation: {
          currency: cc?.currency ?? 'INR',
          amount: Number(rawValue.replace(/[,\s]/g, '')) || 0,
          period: cc?.period ?? 'annual',
          negotiable: cc?.negotiable ?? true,
        },
      },
    };
  }
  if (key === 'employment.expected_compensation.amount') {
    const ec = profile.employment.expected_compensation;
    return {
      ...profile,
      employment: {
        ...profile.employment,
        expected_compensation: {
          currency: ec?.currency ?? 'INR',
          amount: Number(rawValue.replace(/[,\s]/g, '')) || 0,
          period: ec?.period ?? 'annual',
          negotiable: ec?.negotiable ?? true,
        },
      },
    };
  }
  if (key === 'employment.notice_period_days') {
    const n = Number(rawValue);
    return setAt(profile, key, Number.isFinite(n) && n >= 0 ? n : undefined);
  }
  if (key === 'work_authorization.needs_sponsorship_future') {
    const lower = rawValue.toLowerCase();
    return setAt(profile, key, lower === 'yes' || lower === 'true');
  }
  if (key === 'identity.date_of_birth') {
    // Accept either ISO or DD/MM/YYYY in the form; store as ISO.
    const dmy = /^(\d{2})[/.\-](\d{2})[/.\-](\d{4})$/.exec(rawValue);
    if (dmy) return setAt(profile, key, `${dmy[3]}-${dmy[2]}-${dmy[1]}`);
    return setAt(profile, key, rawValue);
  }
  return setAt(profile, key, rawValue);
}

/**
 * For any descriptors still 'unresolved' after the dictionary pass, batch
 * them into a single mapping call. Mutates `resolutions` in place.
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
