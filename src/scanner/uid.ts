// Each scanned field gets a uid attached as a data attribute so we can find
// it back during fill + verify + reconcile, even across re-renders. We use
// data attributes rather than CSS selectors because they survive class /
// position changes that virtual-DOM libraries make.

export const UID_ATTR = 'data-lazyfill-uid';

export function ensureUid(el: HTMLElement): string {
  const existing = el.getAttribute(UID_ATTR);
  if (existing) return existing;
  const uid = `lf-${crypto.randomUUID().slice(0, 8)}`;
  el.setAttribute(UID_ATTR, uid);
  return uid;
}

export function findByUid(
  uid: string,
  root: ParentNode = document,
): HTMLElement | null {
  const direct = (root as Document | Element).querySelector(
    `[${UID_ATTR}="${uid}"]`,
  ) as HTMLElement | null;
  if (direct) return direct;

  // Shadow roots
  const hosts = (root as Document | Element).querySelectorAll<HTMLElement>(
    '*',
  );
  for (const host of hosts) {
    if (host.shadowRoot) {
      const inShadow = findByUid(uid, host.shadowRoot);
      if (inShadow) return inShadow;
    }
  }

  // Same-origin iframes
  const iframes = (root as Document | Element).querySelectorAll<HTMLIFrameElement>(
    'iframe',
  );
  for (const iframe of iframes) {
    try {
      const doc = iframe.contentDocument;
      if (doc) {
        const inFrame = findByUid(uid, doc);
        if (inFrame) return inFrame;
      }
    } catch {
      // cross-origin, skip
    }
  }

  return null;
}
