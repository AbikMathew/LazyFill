import { dispatchInput, sleep } from './dispatch';
import type { FillContext, FillResult } from './types';

/**
 * Custom comboboxes (role="combobox" with an aria-controlled listbox).
 * Common in Greenhouse, Ashby, Lever, Workday.
 *
 *   0. Open listbox → click matching option.
 *   1. Open listbox → type to filter → click first matching option.
 *
 * Attempts are deliberately distinct: option (0) is faster and works on
 * comboboxes that render all options upfront; (1) handles virtualized lists.
 */
export async function fillCombobox(ctx: FillContext): Promise<FillResult> {
  const { el, value, attempt } = ctx;

  // Open the listbox.
  el.focus();
  el.click();
  await sleep(75);

  const listbox = findListbox(el);
  if (!listbox) {
    pressEscape(el);
    return { status: 'failed', reason: 'no_listbox' };
  }

  if (attempt === 1) {
    // Type into the combobox (works when the combobox itself is an input).
    const input = el as HTMLInputElement;
    if (typeof input.value === 'string') {
      input.value = '';
      dispatchInput(input);
      // Type the value to filter
      for (const ch of value.slice(0, 8)) {
        input.value += ch;
        input.dispatchEvent(
          new InputEvent('input', {
            bubbles: true,
            data: ch,
            inputType: 'insertText',
          }),
        );
      }
      await sleep(150);
    }
  }

  const option = findOption(listbox, value);
  if (!option) {
    pressEscape(el);
    return { status: 'failed', reason: 'no_option_match' };
  }

  option.scrollIntoView({ block: 'nearest' });
  option.click();
  await sleep(50);
  return { status: 'filled' };
}

function findListbox(combobox: HTMLElement): HTMLElement | null {
  const id =
    combobox.getAttribute('aria-controls') ??
    combobox.getAttribute('aria-owns');
  if (id) {
    const found = combobox.ownerDocument.getElementById(id);
    if (found) return found;
  }
  // Fallback: nearest open listbox in the document.
  const all = combobox.ownerDocument.querySelectorAll<HTMLElement>(
    '[role="listbox"]',
  );
  for (const lb of all) {
    const style = combobox.ownerDocument.defaultView?.getComputedStyle(lb);
    if (!style) continue;
    if (style.display !== 'none' && style.visibility !== 'hidden') return lb;
  }
  return null;
}

function findOption(listbox: HTMLElement, target: string): HTMLElement | null {
  const options = listbox.querySelectorAll<HTMLElement>('[role="option"]');
  const lower = target.toLowerCase();
  let exact: HTMLElement | null = null;
  let partial: HTMLElement | null = null;
  for (const opt of options) {
    const text = (opt.textContent ?? '').trim();
    const lowerText = text.toLowerCase();
    if (lowerText === lower) {
      exact = opt;
      break;
    }
    if (!partial && (lowerText.includes(lower) || lower.includes(lowerText))) {
      partial = opt;
    }
  }
  return exact ?? partial;
}

function pressEscape(el: HTMLElement): void {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape', bubbles: true }));
}
