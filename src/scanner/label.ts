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

  // 5. placeholder
  const placeholder = (el as HTMLInputElement | HTMLTextAreaElement)
    .placeholder;
  if (placeholder?.trim())
    return { text: clean(placeholder), source: 'placeholder' };

  // 6. Heuristic — preceding text, fieldset legend, etc.
  const heuristic = findHeuristicLabel(el);
  if (heuristic) return { text: clean(heuristic), source: 'heuristic' };

  return { text: '', source: 'none' };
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
