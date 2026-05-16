import { resolveLabel } from '~/src/scanner/label';
import { dispatchChange } from './dispatch';
import type { FillContext, FillResult } from './types';

export async function fillRadio(ctx: FillContext): Promise<FillResult> {
  const { el, value } = ctx;
  const name = (el as HTMLInputElement).name;
  if (!name) return { status: 'failed', reason: 'radio_no_name' };

  const radios = el.ownerDocument.querySelectorAll<HTMLInputElement>(
    `input[type="radio"][name="${CSS.escape(name)}"]`,
  );
  const target = value.trim().toLowerCase();

  let match: HTMLInputElement | undefined;

  // 1. exact value
  for (const r of radios) {
    if (r.value.toLowerCase() === target) {
      match = r;
      break;
    }
  }

  // 2. label exact / substring
  if (!match) {
    for (const r of radios) {
      const lbl = resolveLabel(r).text.toLowerCase();
      if (lbl === target || lbl.includes(target) || target.includes(lbl)) {
        match = r;
        break;
      }
    }
  }

  // 3. yes/no shortcuts
  if (!match && (target === 'true' || target === 'yes')) {
    match = Array.from(radios).find((r) =>
      ['yes', 'true', 'y', '1'].includes(r.value.toLowerCase()),
    );
  }
  if (!match && (target === 'false' || target === 'no')) {
    match = Array.from(radios).find((r) =>
      ['no', 'false', 'n', '0'].includes(r.value.toLowerCase()),
    );
  }

  if (!match) return { status: 'failed', reason: 'no_radio_match' };

  match.click();
  if (!match.checked) {
    // Some hidden / custom radios — try setting checked + dispatching
    match.checked = true;
    dispatchChange(match);
  }
  return match.checked
    ? { status: 'filled' }
    : { status: 'failed', reason: 'radio_did_not_check' };
}

export async function fillCheckbox(ctx: FillContext): Promise<FillResult> {
  const { el, value } = ctx;
  const input = el as HTMLInputElement;
  const truthy =
    value === 'true' ||
    value === '1' ||
    value.toLowerCase() === 'yes' ||
    value.toLowerCase() === 'on';
  if (input.checked !== truthy) input.click();
  return input.checked === truthy
    ? { status: 'filled' }
    : { status: 'failed', reason: 'checkbox_did_not_toggle' };
}
