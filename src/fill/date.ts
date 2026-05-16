import {
  dispatchBlur,
  dispatchChange,
  dispatchInput,
  getNativeValueSetter,
} from './dispatch';
import type { FillContext, FillResult } from './types';

/**
 * Dates. The descriptor type is "date" both for native <input type=date>
 * (which wants ISO yyyy-mm-dd) and for text inputs that ask for a date in
 * an arbitrary locale format. We escalate through:
 *
 *   0. Native value setter with the value as-given (works for ISO into
 *      native pickers).
 *   1. Try common locale formats based on the page locale.
 *   2. (Future) open picker, navigate aria-labelled cells. Not yet
 *      implemented — falls through to "failed" so the reconciler surfaces
 *      a manual ⚠.
 */
export async function fillDate(ctx: FillContext): Promise<FillResult> {
  const { el, value, attempt } = ctx;

  switch (attempt) {
    case 0:
      return trySet(el, value);
    case 1: {
      // Try locale variants if the value looks like an ISO date.
      const variants = isoToLocaleVariants(value, detectLocale(el));
      for (const variant of variants) {
        const result = trySet(el, variant);
        if (result.status === 'filled') return result;
      }
      return { status: 'failed', reason: 'no_locale_variant_accepted' };
    }
    default:
      return {
        status: 'unsupported',
        reason: 'picker_navigation_not_implemented',
      };
  }
}

function trySet(el: HTMLElement, value: string): FillResult {
  const setValue = getNativeValueSetter(el);
  const input = el as HTMLInputElement;
  input.focus();
  if (setValue) {
    setValue(value);
  } else {
    input.value = value;
  }
  dispatchInput(input, value);
  dispatchChange(input);
  dispatchBlur(input);
  return input.value === value
    ? { status: 'filled' }
    : { status: 'failed', reason: 'date_set_rejected' };
}

function detectLocale(el: HTMLElement): string {
  const lang =
    el.closest('[lang]')?.getAttribute('lang') ??
    el.ownerDocument.documentElement.lang ??
    navigator.language;
  return lang || 'en-US';
}

function isoToLocaleVariants(iso: string, locale: string): string[] {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return [];
  const [, y, m, d] = match;
  const variants: string[] = [];

  // Locale-aware ordering
  const lower = locale.toLowerCase();
  const dmy = lower.startsWith('en-gb') || lower.startsWith('en-in') || lower.startsWith('hi');
  if (dmy) {
    variants.push(`${d}/${m}/${y}`, `${d}-${m}-${y}`, `${d}.${m}.${y}`);
  } else {
    variants.push(`${m}/${d}/${y}`, `${m}-${d}-${y}`);
  }
  // Cross-locale fallbacks
  variants.push(`${y}/${m}/${d}`);
  return variants;
}
