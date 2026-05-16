import type { FieldDescriptor } from '~/src/scanner/types';
import type { Adapter } from './types';

/**
 * Greenhouse adapter. Greenhouse forms come in two shells:
 *   - boards.greenhouse.io/<company>/jobs/<id>  (canonical)
 *   - Embedded iframe on a company's career site (<iframe src=".../embed/...">)
 *
 * Field shape is mostly standard semantic HTML — the wins for an adapter
 * are scoping scan to the application form (skipping marketing nav) and
 * the resume-attachment row that Greenhouse renders as a combo of a
 * native file input + a "paste resume text" alternate.
 */
export const GREENHOUSE_ADAPTER: Adapter = {
  id: 'greenhouse',

  matches(url, doc) {
    if (/(^|\.)greenhouse\.io$/.test(url.hostname)) return true;
    if (
      doc.querySelector(
        '#application_form, [data-hook="application-form"], #grnhse_app',
      )
    ) {
      return true;
    }
    return false;
  },

  findFormRoot(doc) {
    const explicit = doc.querySelector<HTMLElement>(
      '#application_form, [data-hook="application-form"], #grnhse_app',
    );
    return explicit ?? null;
  },

  postScan(descriptors) {
    // Greenhouse marks required fields with a trailing asterisk in the
    // label. The label cleaner strips it, but in case any slipped through,
    // also propagate "required" from a `*` suffix to the descriptor.
    return descriptors.map((d) => {
      if (!d.required && /\*\s*$/.test(d.label)) {
        return {
          ...d,
          required: true,
          label: d.label.replace(/\s*\*\s*$/, ''),
        };
      }
      return d;
    });
  },
};

/**
 * Greenhouse renders the "Resume/CV" question as one of:
 *   - <input type="file" id="resume">
 *   - A drop zone with a hidden file input + "Attach" button
 *   - An auto-parse iframe (older flow)
 * The generic file fallback (download → manual upload) covers all three
 * paths uniformly; no Greenhouse-specific override required here.
 */
export function _isGreenhouseFileDescriptor(d: FieldDescriptor): boolean {
  return d.type === 'file';
}
