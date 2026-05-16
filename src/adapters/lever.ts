import type { Adapter } from './types';

/**
 * Lever adapter. Lever's application form lives at
 *   jobs.lever.co/<company>/<id>/apply
 * Standard semantic HTML inputs; the main win is scoping the scan to
 * skip the marketing header / footer.
 *
 * Files: Lever has a "Resume / CV" file input plus a "LinkedIn URL"
 * shortcut that auto-parses. The shortcut is intentionally not invoked —
 * we hand the user the resume to upload manually (consistent with the
 * file-fallback policy).
 */
export const LEVER_ADAPTER: Adapter = {
  id: 'lever',

  matches(url, doc) {
    if (/(^|\.)lever\.co$/.test(url.hostname)) return true;
    if (doc.querySelector('[data-qa="application-form"], form[name="application"]')) {
      return true;
    }
    return false;
  },

  findFormRoot(doc) {
    return doc.querySelector<HTMLElement>(
      '[data-qa="application-form"], form[name="application"], form.application-form',
    );
  },
};
