import { dispatchInput } from './dispatch';
import type { FillContext, FillResult } from './types';

export async function fillRichText(ctx: FillContext): Promise<FillResult> {
  const { el, value, attempt } = ctx;
  el.focus();

  switch (attempt) {
    case 0: {
      try {
        const ok = el.ownerDocument.execCommand('insertText', false, value);
        if (ok && (el.textContent ?? '') === value) {
          return { status: 'filled' };
        }
      } catch {
        /* deprecated but still wide-supported; fall through */
      }
      return { status: 'failed', reason: 'execcommand_failed' };
    }
    case 1: {
      el.textContent = value;
      dispatchInput(el, value);
      return (el.textContent ?? '') === value
        ? { status: 'filled' }
        : { status: 'failed', reason: 'text_content_rejected' };
    }
    default:
      return { status: 'failed', reason: 'ladder_exhausted' };
  }
}
