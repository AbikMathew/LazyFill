import type { Adapter } from './types';

/**
 * Ashby adapter. Ashby application pages live at
 *   jobs.ashbyhq.com/<company>/<id>
 * and embed via `<iframe src="https://jobs.ashbyhq.com/.../embed">`.
 *
 * Ashby is React-heavy with many custom comboboxes; the generic
 * combobox fill ladder handles them, so this adapter just scopes the
 * scan to the application section.
 */
export const ASHBY_ADAPTER: Adapter = {
  id: 'ashby',

  matches(url, doc) {
    if (/(^|\.)ashbyhq\.com$/.test(url.hostname)) return true;
    if (
      doc.querySelector(
        '[data-testid*="application" i], [class*="ApplicationForm"]',
      )
    ) {
      return true;
    }
    return false;
  },

  findFormRoot(doc) {
    return doc.querySelector<HTMLElement>(
      '[data-testid*="application" i], [class*="ApplicationForm"], form',
    );
  },
};
