// Read the current value of a field. Mirrors the field-type discrimination
// in descriptor.ts. Used by the scanner to capture pre-fill state and by
// the verifier to check post-fill state. Does NOT write — that's the fill
// engine's job (Phase 3).

import type { FieldType } from './types';

export function readValue(
  el: HTMLElement,
  type: FieldType,
): string | undefined {
  switch (type) {
    case 'text':
    case 'email':
    case 'tel':
    case 'number':
    case 'date':
    case 'url':
    case 'textarea':
      return (el as HTMLInputElement | HTMLTextAreaElement).value;

    case 'select':
      return (el as HTMLSelectElement).value;

    case 'combobox': {
      const input = el as HTMLInputElement;
      if (typeof input.value === 'string') return input.value;
      return el.textContent ?? '';
    }

    case 'radio_group': {
      const name = (el as HTMLInputElement).name;
      if (!name) return undefined;
      const checked = el.ownerDocument.querySelector<HTMLInputElement>(
        `input[type="radio"][name="${CSS.escape(name)}"]:checked`,
      );
      return checked?.value;
    }

    case 'checkbox':
      return (el as HTMLInputElement).checked ? 'true' : 'false';

    case 'checkbox_group': {
      const name = (el as HTMLInputElement).name;
      if (!name) return undefined;
      const checked = el.ownerDocument.querySelectorAll<HTMLInputElement>(
        `input[type="checkbox"][name="${CSS.escape(name)}"]:checked`,
      );
      return Array.from(checked)
        .map((c) => c.value)
        .join(',');
    }

    case 'file':
      return undefined;

    case 'rich_text':
      return el.textContent ?? '';
  }
}
