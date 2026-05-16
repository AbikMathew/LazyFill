import type { FieldResolution } from '~/src/dictionary/resolver';
import type { FieldDescriptor } from '~/src/scanner/types';
import type { ReconcileOutcome } from '~/src/reconcile';
import {
  type PanelItemDraft,
  type PanelItemFilled,
  type PanelItemNeeds,
  type PanelState,
  reasonFromStatus,
} from './types';

/**
 * Combine descriptors, resolver outcomes, and reconciliation outcomes into
 * the panel's state. Outcomes drive the section a field appears in.
 */
export function buildPanelState(
  hostname: string,
  descriptors: FieldDescriptor[],
  resolutions: FieldResolution[],
  outcomes: ReconcileOutcome[],
  drafts: PanelItemDraft[] = [],
): PanelState {
  const draftUids = new Set(drafts.map((d) => d.uid));
  const byUid = new Map<string, FieldDescriptor>();
  for (const d of descriptors) byUid.set(d.uid, d);

  const resolutionByUid = new Map<string, FieldResolution>();
  for (const r of resolutions) resolutionByUid.set(r.uid, r);

  const filled: PanelItemFilled[] = [];
  const needs: PanelItemNeeds[] = [];

  for (const o of outcomes) {
    const descriptor = byUid.get(o.uid);
    if (!descriptor) continue;

    if (o.status === 'filled_ok') {
      const resolution = resolutionByUid.get(o.uid);
      if (resolution && resolution.status === 'resolved') {
        filled.push({
          uid: o.uid,
          label: descriptor.label || '(unlabeled)',
          value: resolution.value,
          key: resolution.key,
        });
      }
      continue;
    }

    // Don't double-list drafted fields under ⚠ — the draft section is
    // their home until the user places them.
    if (draftUids.has(o.uid)) continue;

    const resolution = resolutionByUid.get(o.uid);
    const key =
      resolution &&
      (resolution.status === 'resolved' || resolution.status === 'missing')
        ? resolution.key
        : undefined;

    needs.push({
      uid: o.uid,
      label: descriptor.label || '(unlabeled)',
      reason: reasonFromStatus(o.status),
      detail: o.detail,
      key,
    });
  }

  return {
    hostname,
    total: descriptors.length,
    filled,
    drafts,
    needs,
  };
}
