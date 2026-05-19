import type { LabelSource } from './types';

export type ResolvedLabel = { text: string; source: LabelSource };

/**
 * Resolve a label for a form field by walking through the standard a11y
 * hooks, then a heuristic fallback. Order matters — earlier sources are
 * higher trust.
 */
export function resolveLabel(el: HTMLElement): ResolvedLabel {
  const doc = el.ownerDocument;

  // 1. <label for="id">
  const id = el.id;
  if (id) {
    try {
      const lbl = doc.querySelector<HTMLLabelElement>(
        `label[for="${CSS.escape(id)}"]`,
      );
      const text = lbl?.textContent?.trim();
      if (text) return { text: clean(text), source: 'label' };
    } catch {
      /* invalid id */
    }
  }

  // 2. Wrapping <label>
  const wrapping = el.closest('label');
  if (wrapping) {
    const clone = wrapping.cloneNode(true) as HTMLElement;
    clone
      .querySelectorAll('input, textarea, select, button')
      .forEach((n) => n.remove());
    const text = clone.textContent?.trim();
    if (text) return { text: clean(text), source: 'label' };
  }

  // 3. aria-labelledby
  const labelledBy = el.getAttribute('aria-labelledby');
  if (labelledBy) {
    const text = labelledBy
      .split(/\s+/)
      .map((refId) => doc.getElementById(refId)?.textContent?.trim() ?? '')
      .filter(Boolean)
      .join(' ');
    if (text) return { text: clean(text), source: 'aria-labelledby' };
  }

  // 4. aria-label
  const ariaLabel = el.getAttribute('aria-label');
  if (ariaLabel?.trim()) return { text: clean(ariaLabel), source: 'aria-label' };

  // 5. placeholder — but skip format-hint placeholders like DD/MM/YYYY,
  //    +91 9876543210, e.g. ... They are NOT real labels and using them
  //    breaks alias matching ("Date of Birth" → "DD/MM/YYYY" mismatch).
  //    Run heuristic FIRST when the placeholder looks like a format hint.
  const placeholder = (el as HTMLInputElement | HTMLTextAreaElement)
    .placeholder;
  const placeholderIsFormatHint =
    !!placeholder && looksLikeFormatHint(placeholder);

  if (placeholder?.trim() && !placeholderIsFormatHint) {
    return { text: clean(placeholder), source: 'placeholder' };
  }

  // 6. Heuristic — preceding text, fieldset legend, etc.
  const heuristic = findHeuristicLabel(el);
  if (heuristic) return { text: clean(heuristic), source: 'heuristic' };

  // 7. Last resort: even a format-hint placeholder is better than nothing.
  if (placeholder?.trim()) {
    return { text: clean(placeholder), source: 'placeholder' };
  }

  return { text: '', source: 'none' };
}

/**
 * Format hints look like field-shape descriptions, not human labels:
 *   DD/MM/YYYY, MM-DD-YY, +1 555 0123, e.g. Sundar, example@gmail.com,
 *   00.00.0000, etc. We don't want these treated as labels.
 */
function looksLikeFormatHint(placeholder: string): boolean {
  const trimmed = placeholder.trim();
  // Date format patterns: DD/MM/YYYY, M-D-YY, etc.
  if (/^[DMY]{1,4}([/\-.\s])[DMY]{1,4}\1[DMY]{2,4}$/i.test(trimmed)) return true;
  // Phone format patterns: +91 9876543210, (555) 555-5555
  if (/^[+(]?\d[\d\s\-().]{6,}$/.test(trimmed)) return true;
  // e.g. / example: / E.g. ...
  if (/^(e\.?\s*g\.?|example|sample)\b/i.test(trimmed)) return true;
  // All-zero / all-X format patterns: 0000, XXXX-XXXX
  if (/^[0X\-/.\s]+$/i.test(trimmed) && trimmed.length >= 4) return true;
  return false;
}

function clean(s: string): string {
  return s.replace(/\s+/g, ' ').replace(/\s*\*\s*$/, '').trim();
}

const NON_LABEL_TAGS = new Set([
  'nav',
  'header',
  'footer',
  'aside',
  'h1',
  'noscript',
  'script',
  'style',
]);

function findHeuristicLabel(el: HTMLElement): string | null {
  // 1. Enclosing fieldset > legend
  const legend = el.closest('fieldset')?.querySelector('legend');
  if (legend) {
    const text = legend.textContent?.trim();
    if (text && isLabelLike(text)) return text;
  }

  // 2. Walk up to find a preceding-sibling text-bearing element
  let current: Element | null = el;
  for (let depth = 0; depth < 4 && current; depth++) {
    let prev: Element | null = current.previousElementSibling;
    while (prev) {
      if (isCandidateLabelContainer(prev)) {
        const text = prev.textContent?.trim();
        if (text && isLabelLike(text)) return text;
      }
      prev = prev.previousElementSibling;
    }
    current = current.parentElement;
  }
  return null;
}

function isCandidateLabelContainer(el: Element): boolean {
  if (NON_LABEL_TAGS.has(el.tagName.toLowerCase())) return false;
  if (el.getAttribute('role') === 'navigation') return false;
  if (el.querySelector('input, textarea, select')) return false;
  return true;
}

function isLabelLike(text: string): boolean {
  if (text.length === 0 || text.length > 80) return false;
  // Reject very sentence-like text (multiple periods = likely body copy).
  const periods = (text.match(/\./g) || []).length;
  if (periods >= 2) return false;
  // Reject JavaScript-required warnings.
  if (/enable\s+javascript/i.test(text)) return false;
  return true;
}

/**
 * Radio groups: the individual radio's wrapping <label> just says "Yes" /
 * "No" / option text. The actual *question* is usually a heading or
 * paragraph above the group. Find it.
 */
export function resolveRadioGroupLabel(
  el: HTMLInputElement,
): ResolvedLabel {
  // 1. Fieldset legend.
  const legend = el.closest('fieldset')?.querySelector('legend');
  const legendText = legend?.textContent?.trim();
  if (legendText) return { text: clean(legendText), source: 'label' };

  // 2. aria-labelledby on a wrapping container with role=radiogroup.
  const group = el.closest('[role="radiogroup"]');
  const ariaLabelledBy = group?.getAttribute('aria-labelledby');
  if (ariaLabelledBy) {
    const text = ariaLabelledBy
      .split(/\s+/)
      .map((id) => el.ownerDocument.getElementById(id)?.textContent?.trim() ?? '')
      .filter(Boolean)
      .join(' ');
    if (text) return { text: clean(text), source: 'aria-labelledby' };
  }
  const ariaLabel = group?.getAttribute('aria-label');
  if (ariaLabel?.trim()) return { text: clean(ariaLabel), source: 'aria-label' };

  // 3. Heuristic — walk up from the radio (or its wrapping label) looking
  //    for the closest preceding heading/paragraph that isn't itself an
  //    option label like "Yes"/"No".
  let current: Element | null = el.closest('label') ?? el;
  for (let depth = 0; depth < 6 && current; depth++) {
    let prev: Element | null = current.previousElementSibling;
    while (prev) {
      if (isQuestionLikeContainer(prev)) {
        const text = prev.textContent?.trim();
        if (text && text.length < 200 && !isOptionWord(text)) {
          return { text: clean(text), source: 'heuristic' };
        }
      }
      prev = prev.previousElementSibling;
    }
    current = current.parentElement;
  }

  // 4. Fall back to the standard label (will likely be "Yes"/"No"; better
  //    than nothing).
  return resolveLabel(el);
}

function isQuestionLikeContainer(el: Element): boolean {
  const tag = el.tagName.toLowerCase();
  if (['nav', 'header', 'footer', 'aside', 'script', 'style', 'noscript'].includes(tag)) {
    return false;
  }
  // Skip elements that contain form fields (they're not labels for the group).
  if (el.querySelector('input, textarea, select')) return false;
  return true;
}

function isOptionWord(text: string): boolean {
  return /^(yes|no|true|false|n\/a|prefer not|decline)$/i.test(text.trim());
}
