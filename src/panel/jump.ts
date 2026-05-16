import { findByUid } from '~/src/scanner/uid';

/**
 * Scroll to a field by its uid and briefly highlight it. Used by the
 * panel's "Jump to field" links.
 */
export function jumpToField(uid: string): void {
  const el = findByUid(uid);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.focus({ preventScroll: true });

  el.classList.add('lf-highlight');
  // The .lf-highlight style is injected at host level (page), not just the
  // shadow root, so it applies to the focused field. Inject it once.
  ensurePageHighlightStyle(el.ownerDocument);
  setTimeout(() => el.classList.remove('lf-highlight'), 2000);
}

let injectedDocs = new WeakSet<Document>();

function ensurePageHighlightStyle(doc: Document): void {
  if (injectedDocs.has(doc)) return;
  injectedDocs.add(doc);
  const style = doc.createElement('style');
  style.id = 'lazyfill-highlight-style';
  style.textContent = `
    .lf-highlight {
      outline: 2px solid #b45309 !important;
      outline-offset: 2px !important;
      box-shadow: 0 0 0 4px rgba(180, 83, 9, 0.15) !important;
    }
  `;
  doc.head.appendChild(style);
}
