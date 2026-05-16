import type { FieldDescriptor } from '~/src/scanner/types';
import type { FillResult } from '~/src/fill/types';

export type AdapterId =
  | 'greenhouse'
  | 'lever'
  | 'ashby'
  | 'linkedin'
  | 'indeed'
  | 'wellfound'
  | 'generic';

/**
 * Adapter contract. Most methods are optional — the registry falls back to
 * the generic implementation. Add overrides only where an ATS does
 * something the generic pipeline mishandles.
 */
export type Adapter = {
  id: AdapterId;
  /** True if this adapter applies to the current page. */
  matches(url: URL, doc: Document): boolean;
  /**
   * Scope the scan to this subtree. Returning null falls back to
   * `document.body`. Useful for ATS pages with multiple forms (e.g. a
   * newsletter signup alongside the application).
   */
  findFormRoot?(doc: Document): HTMLElement | null;
  /**
   * Adjust descriptors after the generic scanner runs — e.g. correct a
   * mislabeled field that the heuristic got wrong on this specific ATS.
   */
  postScan?(descriptors: FieldDescriptor[]): FieldDescriptor[];
  /**
   * Custom fill for ATS-specific widgets. Return null to defer to the
   * generic ladder. Return a FillResult to short-circuit.
   */
  customFill?(
    el: HTMLElement,
    descriptor: FieldDescriptor,
    value: string,
  ): Promise<FillResult | null>;
};
