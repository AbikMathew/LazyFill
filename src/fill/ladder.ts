import type { FieldDescriptor, FieldType } from '~/src/scanner/types';
import { fillCombobox } from './combobox';
import { fillDate } from './date';
import { fillFile } from './file';
import { fillCheckbox, fillRadio } from './radio';
import { fillRichText } from './richtext';
import { fillSelect } from './select';
import { fillText } from './text';
import type { FillContext, FillResult } from './types';

const MAX_ATTEMPTS_PER_TYPE: Record<FieldType, number> = {
  text: 3,
  email: 3,
  tel: 3,
  number: 3,
  url: 3,
  textarea: 3,
  date: 2,
  select: 1,
  combobox: 2,
  radio_group: 1,
  checkbox: 1,
  checkbox_group: 1,
  file: 1,
  rich_text: 2,
};

/**
 * Fill a single field, escalating through the retry ladder up to the
 * type-specific budget. Returns the FillResult from the first successful
 * attempt, or the final failure.
 */
export async function fillField(
  el: HTMLElement,
  descriptor: FieldDescriptor,
  value: string,
): Promise<FillResult> {
  const budget = MAX_ATTEMPTS_PER_TYPE[descriptor.type];
  let last: FillResult = { status: 'failed', reason: 'no_attempts' };
  for (let attempt = 0; attempt < budget; attempt++) {
    const ctx: FillContext = { el, descriptor, value, attempt };
    last = await fillFor(descriptor.type, ctx);
    if (last.status === 'filled') return last;
    if (last.status === 'unsupported') return last;
  }
  return last;
}

function fillFor(type: FieldType, ctx: FillContext): Promise<FillResult> {
  switch (type) {
    case 'text':
    case 'email':
    case 'tel':
    case 'number':
    case 'url':
    case 'textarea':
      return fillText(ctx);
    case 'date':
      return fillDate(ctx);
    case 'select':
      return fillSelect(ctx);
    case 'combobox':
      return fillCombobox(ctx);
    case 'radio_group':
      return fillRadio(ctx);
    case 'checkbox':
    case 'checkbox_group':
      return fillCheckbox(ctx);
    case 'file':
      return fillFile(ctx);
    case 'rich_text':
      return fillRichText(ctx);
  }
}
