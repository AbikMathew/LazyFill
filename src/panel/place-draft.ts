import { fillField } from '~/src/fill/ladder';
import { scan } from '~/src/scanner/descriptor';
import { findByUid } from '~/src/scanner/uid';
import { verifyField } from '~/src/verify/rescan';
import { saveDraftToBank } from './drafts';
import type { PanelItemDraft } from './types';

/**
 * Apply a draft's edited text to its field, verify, and optionally save
 * to the answer bank. Returns true on a successful filled_ok outcome.
 */
export async function placeDraft(
  draft: PanelItemDraft,
  saveToBank: boolean,
): Promise<boolean> {
  const el = findByUid(draft.uid);
  if (!el) return false;

  // Re-derive the descriptor for the field so the fill ladder has the
  // current type/options/etc.
  const { descriptors } = scan();
  const descriptor = descriptors.find((d) => d.uid === draft.uid);
  if (!descriptor) return false;

  const result = await fillField(el, descriptor, draft.draft);
  if (result.status !== 'filled') return false;

  const verification = verifyField(el, descriptor, draft.draft);
  const ok = verification.status === 'filled_ok';

  if (ok && saveToBank) {
    try {
      await saveDraftToBank(draft);
    } catch (err) {
      console.warn('[lazyfill] saveDraftToBank failed', err);
    }
  }
  return ok;
}
