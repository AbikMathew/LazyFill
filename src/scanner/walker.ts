// DOM walker. Yields every fillable field under a root, descending into
// open shadow roots and same-origin iframes. Skips hidden form controls
// (type=hidden, submit, button, reset).

const FIELD_SELECTOR = [
  'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="image"])',
  'textarea',
  'select',
  '[role="combobox"]',
  '[role="textbox"]',
  '[contenteditable="true"]',
  '[contenteditable=""]',
].join(',');

export function* walkFields(root: ParentNode): Generator<HTMLElement> {
  // Direct descendants matching the selector
  const matches = (root as Document | ShadowRoot | Element).querySelectorAll<HTMLElement>(
    FIELD_SELECTOR,
  );
  for (const el of matches) yield el;

  // Recurse into open shadow roots
  const all = (root as Document | ShadowRoot | Element).querySelectorAll<HTMLElement>(
    '*',
  );
  for (const el of all) {
    if (el.shadowRoot) {
      yield* walkFields(el.shadowRoot);
    }
  }

  // Recurse into same-origin iframes
  const iframes = (root as Document | Element).querySelectorAll<HTMLIFrameElement>(
    'iframe',
  );
  for (const iframe of iframes) {
    try {
      const doc = iframe.contentDocument;
      if (doc) yield* walkFields(doc);
    } catch {
      // cross-origin
    }
  }
}

/**
 * Find the nearest enclosing form-like container for a field. Used for
 * grouping related fields when there are multiple forms on the page.
 */
export function findFormRoot(el: HTMLElement): HTMLElement | null {
  const explicit = el.closest('form');
  if (explicit) return explicit;
  // Common ATS / SPA pattern: a wrapper div with role=form or a known
  // data-testid. Fall back to the nearest section/main.
  const wrapper = el.closest<HTMLElement>(
    '[role="form"], [data-testid*="application"], [data-qa*="application"]',
  );
  return wrapper;
}
