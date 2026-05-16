import type { FieldDescriptor } from '~/src/scanner/types';
import { readValue } from '~/src/scanner/value';
import type { VerifyOutcome } from './types';

/**
 * After a fill attempt, re-read the field, check for site-level
 * validation errors, and return a per-field status. Pure DOM logic —
 * no AI. The reconciler is what decides what to do with the outcome.
 */
export function verifyField(
  el: HTMLElement,
  descriptor: FieldDescriptor,
  expected: string,
): VerifyOutcome {
  const validation = detectValidationError(el);
  if (validation) {
    return {
      uid: descriptor.uid,
      status: 'validation_error',
      detail: validation,
    };
  }

  const actual = readValue(el, descriptor.type);
  if (valuesMatch(actual, expected, descriptor)) {
    return { uid: descriptor.uid, status: 'filled_ok' };
  }

  return {
    uid: descriptor.uid,
    status: 'fill_failed',
    detail: `expected ${truncate(expected)} got ${truncate(actual ?? '')}`,
  };
}

function valuesMatch(
  actual: string | undefined,
  expected: string,
  descriptor: FieldDescriptor,
): boolean {
  if (actual === undefined) return false;
  if (actual === expected) return true;

  const a = actual.trim().toLowerCase();
  const b = expected.trim().toLowerCase();
  if (a === b) return true;

  // For selects/comboboxes, a value-vs-label mismatch is fine if either side matches an option.
  if (descriptor.type === 'select' || descriptor.type === 'combobox') {
    const opt = descriptor.options?.find(
      (o) =>
        o.value.toLowerCase() === a ||
        o.label.toLowerCase() === a ||
        o.value.toLowerCase() === b ||
        o.label.toLowerCase() === b,
    );
    if (opt) return true;
  }

  return false;
}

function detectValidationError(el: HTMLElement): string | null {
  if (el.getAttribute('aria-invalid') === 'true') {
    const describedBy = el.getAttribute('aria-describedby');
    if (describedBy) {
      for (const id of describedBy.split(/\s+/)) {
        const desc = el.ownerDocument.getElementById(id);
        const text = desc?.textContent?.trim();
        if (text) return text;
      }
    }
    return 'aria-invalid';
  }

  const input = el as HTMLInputElement;
  if (input.validity && !input.validity.valid) {
    return input.validationMessage || 'native_invalid';
  }

  // Sibling error: very common pattern is a div.error or [role="alert"]
  // adjacent to (or inside the parent of) the field.
  const parent = el.parentElement;
  if (parent) {
    const errorEl = parent.querySelector(
      '[class*="error" i], [class*="invalid" i], [role="alert"]',
    );
    const text = errorEl?.textContent?.trim();
    if (text && text.length < 200) return text;
  }

  return null;
}

function truncate(s: string): string {
  return s.length > 40 ? `${s.slice(0, 37)}…` : s;
}
