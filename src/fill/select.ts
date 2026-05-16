import { dispatchChange, dispatchInput } from './dispatch';
import type { FillContext, FillResult } from './types';

export async function fillSelect(ctx: FillContext): Promise<FillResult> {
  const { el, value } = ctx;
  const select = el as HTMLSelectElement;
  const match = findOption(select, value);
  if (!match) return { status: 'failed', reason: 'no_matching_option' };

  select.value = match.value;
  dispatchInput(select);
  dispatchChange(select);
  return select.value === match.value
    ? { status: 'filled' }
    : { status: 'failed', reason: 'select_rejected_value' };
}

function findOption(
  select: HTMLSelectElement,
  target: string,
): HTMLOptionElement | null {
  const opts = Array.from(select.options);
  // 1. exact value
  let m = opts.find((o) => o.value === target);
  if (m) return m;
  // 2. exact label
  m = opts.find((o) => (o.textContent ?? '').trim() === target);
  if (m) return m;
  // 3. case-insensitive label
  const lower = target.toLowerCase();
  m = opts.find((o) => (o.textContent ?? '').trim().toLowerCase() === lower);
  if (m) return m;
  // 4. substring (either direction)
  m = opts.find((o) => {
    const t = (o.textContent ?? '').trim().toLowerCase();
    return t.includes(lower) || lower.includes(t);
  });
  return m ?? null;
}
