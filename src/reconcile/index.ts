import { fillField } from '~/src/fill/ladder';
import type { FillResult } from '~/src/fill/types';
import type { FieldDescriptor } from '~/src/scanner/types';
import { findByUid } from '~/src/scanner/uid';
import type { FieldStatus, VerifyOutcome } from '~/src/verify/types';
import { verifyField } from '~/src/verify/rescan';

export type ReconcileInput =
  | { uid: string; descriptor: FieldDescriptor; kind: 'fill'; value: string }
  | { uid: string; descriptor: FieldDescriptor; kind: 'missing' }
  | { uid: string; descriptor: FieldDescriptor; kind: 'unmapped' }
  | { uid: string; descriptor: FieldDescriptor; kind: 'skip' };

export type ReconcileOutcome = VerifyOutcome & {
  attempts: number;
  /** Original kind from input; lets the panel know whether to show a
   * "needs you" reason of missing/unmapped vs an actual fill failure. */
  origin: ReconcileInput['kind'];
};

export type ReconcileOptions = {
  /**
   * Adapter-supplied override invoked before the generic ladder. Returns
   * null to defer to the ladder; returns a FillResult to short-circuit.
   */
  customFill?: (
    el: HTMLElement,
    descriptor: FieldDescriptor,
    value: string,
  ) => Promise<FillResult | null>;
};

const MAX_REFORMAT_RETRIES = 1;

export async function reconcileField(
  input: ReconcileInput,
  options: ReconcileOptions = {},
): Promise<ReconcileOutcome> {
  if (input.kind === 'missing') {
    return {
      uid: input.uid,
      status: 'missing_data',
      attempts: 0,
      origin: 'missing',
    };
  }
  if (input.kind === 'unmapped') {
    return { uid: input.uid, status: 'unmapped', attempts: 0, origin: 'unmapped' };
  }
  if (input.kind === 'skip') {
    // Field already has a value (we filled it previously or user typed it).
    // Don't overwrite — just mark as ok.
    return {
      uid: input.uid,
      status: 'filled_ok',
      attempts: 0,
      origin: 'fill',
    };
  }

  const { descriptor, value } = input;
  const el = findByUid(descriptor.uid);
  if (!el) {
    return {
      uid: descriptor.uid,
      status: 'fill_failed',
      detail: 'element_no_longer_in_dom',
      attempts: 0,
      origin: 'fill',
    };
  }

  let attempts = 0;
  let result: FillResult = await tryFill(el, descriptor, value, options);
  attempts++;

  if (result.status === 'unsupported') {
    return {
      uid: descriptor.uid,
      status: 'manual_upload_required',
      detail: result.reason,
      attempts,
      origin: 'fill',
    };
  }

  if (result.status === 'failed') {
    return {
      uid: descriptor.uid,
      status: 'fill_failed',
      detail: result.reason,
      attempts,
      origin: 'fill',
    };
  }

  let outcome = verifyField(el, descriptor, value);

  // Reformat-and-retry once on validation errors
  if (outcome.status === 'validation_error') {
    for (let i = 0; i < MAX_REFORMAT_RETRIES; i++) {
      const reformatted = reformatValue(descriptor, value);
      if (!reformatted || reformatted === value) break;
      result = await tryFill(el, descriptor, reformatted, options);
      attempts++;
      if (result.status === 'filled') {
        outcome = verifyField(el, descriptor, reformatted);
        break;
      }
    }
  }

  return { ...outcome, attempts, origin: 'fill' };
}

async function tryFill(
  el: HTMLElement,
  descriptor: FieldDescriptor,
  value: string,
  options: ReconcileOptions,
): Promise<FillResult> {
  if (options.customFill) {
    const custom = await options.customFill(el, descriptor, value);
    if (custom) return custom;
  }
  return fillField(el, descriptor, value);
}

export async function reconcileAll(
  inputs: ReconcileInput[],
  options: ReconcileOptions = {},
): Promise<ReconcileOutcome[]> {
  const out: ReconcileOutcome[] = [];
  for (const inp of inputs) {
    out.push(await reconcileField(inp, options));
  }
  return out;
}

/**
 * Best-effort one-shot reformat. Returns a new value to retry with, or
 * undefined if no reformat is applicable.
 */
function reformatValue(
  descriptor: FieldDescriptor,
  value: string,
): string | undefined {
  switch (descriptor.type) {
    case 'tel':
    case 'number': {
      const digits = value.replace(/\D/g, '');
      return digits !== value ? digits : undefined;
    }
    case 'date': {
      // ISO 2026-05-16 → swap to common locale variants.
      const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
      if (iso) {
        const [, y, m, d] = iso;
        return `${d}/${m}/${y}`;
      }
      return undefined;
    }
    default:
      return undefined;
  }
}

export type { FieldStatus };
