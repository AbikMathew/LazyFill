import {
  dispatchBlur,
  dispatchChange,
  dispatchInput,
  getNativeValueSetter,
} from './dispatch';
import type { FillContext, FillResult } from './types';

/**
 * Text-like fields (text, email, tel, number, url, textarea). The retry
 * ladder escalates through:
 *
 *   0. Plain value assignment + events (covers vanilla forms).
 *   1. React/Vue-aware setter via prototype descriptor (handles inputs
 *      whose value is bound to component state).
 *   2. Per-character keystroke simulation (last resort for input fields
 *      with custom keydown handlers).
 */
export async function fillText(ctx: FillContext): Promise<FillResult> {
  const { el, value, attempt } = ctx;

  switch (attempt) {
    case 0:
      return tryPlain(el, value);
    case 1:
      return tryNativeSetter(el, value);
    case 2:
      return tryKeystrokes(el, value);
    default:
      return { status: 'failed', reason: 'ladder_exhausted' };
  }
}

function tryPlain(el: HTMLElement, value: string): FillResult {
  const input = el as HTMLInputElement | HTMLTextAreaElement;
  input.focus();
  input.value = value;
  dispatchInput(input, value);
  dispatchChange(input);
  dispatchBlur(input);
  return input.value === value
    ? { status: 'filled' }
    : { status: 'failed', reason: 'plain_set_rejected' };
}

function tryNativeSetter(el: HTMLElement, value: string): FillResult {
  const setValue = getNativeValueSetter(el);
  if (!setValue) {
    return { status: 'failed', reason: 'no_native_setter' };
  }
  const input = el as HTMLInputElement | HTMLTextAreaElement;
  input.focus();
  setValue(value);
  dispatchInput(input, value);
  dispatchChange(input);
  return input.value === value
    ? { status: 'filled' }
    : { status: 'failed', reason: 'native_setter_rejected' };
}

function tryKeystrokes(el: HTMLElement, value: string): FillResult {
  const input = el as HTMLInputElement | HTMLTextAreaElement;
  const setValue = getNativeValueSetter(el);
  if (!setValue) return { status: 'failed', reason: 'no_native_setter' };

  input.focus();
  setValue('');
  dispatchInput(input);

  let acc = '';
  for (const ch of value) {
    acc += ch;
    setValue(acc);
    input.dispatchEvent(
      new InputEvent('beforeinput', {
        bubbles: true,
        data: ch,
        inputType: 'insertText',
      }),
    );
    input.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        data: ch,
        inputType: 'insertText',
      }),
    );
  }
  dispatchChange(input);
  dispatchBlur(input);
  return input.value === value
    ? { status: 'filled' }
    : { status: 'failed', reason: 'keystroke_rejected' };
}
