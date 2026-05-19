import { resolveLabel, resolveRadioGroupLabel } from './label';
import type { FieldDescriptor, FieldOption, FieldType } from './types';
import { ensureUid } from './uid';
import { readValue } from './value';
import { findFormRoot, walkFields } from './walker';

const ALREADY_SEEN_RADIO_NAMES = Symbol('lazyfill-seen-radio');

type ScanContext = {
  // Cross-element state during a scan, e.g. so we only emit one descriptor
  // per radio group instead of one per radio button.
  seenRadioNames: Set<string>;
};

export type ScanResult = {
  descriptors: FieldDescriptor[];
  formRoot: HTMLElement | null;
};

/**
 * Scan the page, producing a FieldDescriptor[] for every fillable field.
 * If `rootHint` is provided (e.g. by an adapter), scanning is restricted
 * to that subtree; otherwise the entire document is walked.
 */
export function scan(rootHint?: HTMLElement | null): ScanResult {
  const root = rootHint ?? document.body;
  const ctx: ScanContext = { seenRadioNames: new Set() };
  const descriptors: FieldDescriptor[] = [];

  for (const el of walkFields(root)) {
    const d = describeField(el, ctx);
    if (!d) continue;
    // Skip fields that aren't visible to the user — typically hidden
    // tabs, off-screen widgets, or noscript fallbacks. Visible-only is
    // the right default for an autofill UX; if a user surfaces a hidden
    // field manually, a re-scan will pick it up.
    if (!d.visible) continue;
    // Skip fields whose only "label" is a long sentence that almost
    // certainly isn't a real field label (e.g. "You need to enable
    // JavaScript to run this app" leaking from heuristic siblings).
    if (
      d.label_source === 'heuristic' &&
      (d.label.length > 80 || /\benable\s+javascript\b/i.test(d.label))
    ) {
      continue;
    }
    descriptors.push(d);
  }

  // Use the first field's form as a heuristic for the form root, unless
  // the caller already specified one.
  let formRoot: HTMLElement | null = rootHint ?? null;
  if (!formRoot && descriptors.length) {
    const firstUid = descriptors[0]!.uid;
    const firstEl = root.ownerDocument.querySelector<HTMLElement>(
      `[data-lazyfill-uid="${firstUid}"]`,
    );
    if (firstEl) formRoot = findFormRoot(firstEl);
  }

  return { descriptors, formRoot };
}

export function describeField(
  el: HTMLElement,
  ctx: ScanContext,
): FieldDescriptor | null {
  const type = inferType(el);

  // Radio groups: only emit one descriptor per `name`.
  if (type === 'radio_group') {
    const name = (el as HTMLInputElement).name;
    if (name) {
      if (ctx.seenRadioNames.has(name)) return null;
      ctx.seenRadioNames.add(name);
    }
  }

  const uid = ensureUid(el);
  // For radio groups, the radio's own wrapping <label> is just "Yes"/"No"
  // — we want the question above the group instead.
  const { text: label, source: labelSource } =
    type === 'radio_group'
      ? resolveRadioGroupLabel(el as HTMLInputElement)
      : resolveLabel(el);
  const options = extractOptions(el, type);
  const required = isRequired(el);
  const currentValue = readValue(el, type);
  const inShadowDom = el.getRootNode() instanceof ShadowRoot;
  const inIframe = detectIframe(el);
  const maxLength = (el as HTMLInputElement).maxLength;
  const placeholder = (el as HTMLInputElement).placeholder;

  return {
    uid,
    label,
    label_source: labelSource,
    type,
    required,
    options,
    max_length: typeof maxLength === 'number' && maxLength > 0 ? maxLength : undefined,
    placeholder: placeholder || undefined,
    current_value: currentValue,
    visible: isVisible(el),
    in_iframe: inIframe ?? undefined,
    in_shadow_dom: inShadowDom || undefined,
    signature: makeSignature(label, type, required, options?.length ?? 0),
  };
}

function inferType(el: HTMLElement): FieldType {
  const tag = el.tagName.toLowerCase();
  if (tag === 'textarea') return 'textarea';
  if (tag === 'select') return 'select';

  const editable = el.getAttribute('contenteditable');
  if (editable === '' || editable === 'true') return 'rich_text';

  const role = el.getAttribute('role');
  if (role === 'combobox') return 'combobox';

  if (tag === 'input') {
    const inputType = (el as HTMLInputElement).type;
    switch (inputType) {
      case 'email':
        return 'email';
      case 'tel':
        return 'tel';
      case 'number':
        return 'number';
      case 'date':
      case 'month':
      case 'week':
        return 'date';
      case 'url':
        return 'url';
      case 'file':
        return 'file';
      case 'radio':
        return 'radio_group';
      case 'checkbox':
        return 'checkbox';
      default:
        return 'text';
    }
  }

  return 'text';
}

function extractOptions(
  el: HTMLElement,
  type: FieldType,
): FieldOption[] | undefined {
  if (type === 'select') {
    return Array.from((el as HTMLSelectElement).options).map((o) => ({
      label: o.textContent?.trim() ?? o.value,
      value: o.value,
    }));
  }

  if (type === 'radio_group') {
    const name = (el as HTMLInputElement).name;
    if (!name) return undefined;
    try {
      const radios = el.ownerDocument.querySelectorAll<HTMLInputElement>(
        `input[type="radio"][name="${CSS.escape(name)}"]`,
      );
      return Array.from(radios).map((r) => ({
        label: findInputLabel(r),
        value: r.value,
      }));
    } catch {
      return undefined;
    }
  }

  if (type === 'combobox') {
    const owns = el.getAttribute('aria-owns') ?? el.getAttribute('aria-controls');
    if (owns) {
      const listbox = el.ownerDocument.getElementById(owns);
      if (listbox) {
        return Array.from(
          listbox.querySelectorAll<HTMLElement>('[role="option"]'),
        ).map((o) => ({
          label: o.textContent?.trim() ?? '',
          value: o.getAttribute('data-value') ?? o.textContent?.trim() ?? '',
        }));
      }
    }
    return undefined;
  }

  return undefined;
}

function findInputLabel(input: HTMLInputElement): string {
  const direct = resolveLabel(input);
  return direct.text || input.value;
}

function isRequired(el: HTMLElement): boolean {
  if ((el as HTMLInputElement).required) return true;
  if (el.getAttribute('aria-required') === 'true') return true;
  return false;
}

function isVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  const style = el.ownerDocument.defaultView?.getComputedStyle(el);
  if (!style) return true; // best-effort fallback
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 || rect.height > 0;
}

function detectIframe(
  el: HTMLElement,
): { src: string; same_origin: boolean } | null {
  const doc = el.ownerDocument;
  // If the field's owner document is not the top-level document, it must
  // be inside an iframe. Find which iframe.
  if (doc === document) return null;
  const view = doc.defaultView;
  if (!view) return null;
  const frameEl = view.frameElement as HTMLIFrameElement | null;
  if (!frameEl) return null;
  return {
    src: frameEl.src,
    same_origin: true, // we only got here because cross-origin iframes throw
  };
}

function makeSignature(
  label: string,
  type: FieldType,
  required: boolean,
  optionCount: number,
): string {
  const norm = label.toLowerCase().replace(/\s+/g, ' ').trim();
  return `${norm}|${type}|${required ? 'r' : 'o'}|${optionCount}`;
}

// Exported only to keep the symbol referenced; consumers should not use it.
export const _internal = { ALREADY_SEEN_RADIO_NAMES };
