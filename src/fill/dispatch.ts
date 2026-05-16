// Tiny helpers for dispatching synthetic events. Centralized so we can
// audit exactly what we synthesize (relevant for LinkedIn-class sites that
// may flag overly synthetic patterns).

export function dispatchInput(el: HTMLElement, data?: string): void {
  el.dispatchEvent(
    new InputEvent('input', {
      bubbles: true,
      cancelable: false,
      data: data ?? null,
      inputType: 'insertText',
    }),
  );
}

export function dispatchChange(el: HTMLElement): void {
  el.dispatchEvent(new Event('change', { bubbles: true, cancelable: false }));
}

export function dispatchBlur(el: HTMLElement): void {
  el.dispatchEvent(new FocusEvent('blur', { bubbles: false }));
}

export function dispatchKey(el: HTMLElement, key: string): void {
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  el.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }));
}

/**
 * Get the native value setter for an input or textarea, bypassing React's
 * synthetic value descriptor. Returns null if not available (very old
 * browsers or non-input elements).
 */
export function getNativeValueSetter(
  el: HTMLElement,
): ((value: string) => void) | null {
  const proto =
    el.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  return setter ? (value: string) => setter.call(el, value) : null;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
