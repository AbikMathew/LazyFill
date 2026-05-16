// FieldDescriptor is the compact representation the scanner produces for
// each fillable field on the page. The dictionary resolver and (later) the
// LLM mapping call both operate on these descriptors — not on raw DOM.

export type FieldType =
  | 'text'
  | 'email'
  | 'tel'
  | 'number'
  | 'date'
  | 'url'
  | 'textarea'
  | 'select'
  | 'combobox'
  | 'radio_group'
  | 'checkbox'
  | 'checkbox_group'
  | 'file'
  | 'rich_text';

export type LabelSource =
  | 'label'
  | 'aria-label'
  | 'aria-labelledby'
  | 'placeholder'
  | 'heuristic'
  | 'none';

export type FieldOption = { label: string; value: string };

export type FieldDescriptor = {
  uid: string;
  label: string;
  label_source: LabelSource;
  type: FieldType;
  required: boolean;
  options?: FieldOption[];
  max_length?: number;
  placeholder?: string;
  current_value?: string;
  visible: boolean;
  in_iframe?: { src: string; same_origin: boolean };
  in_shadow_dom?: boolean;
  /**
   * Stable signature used as the cache key for the LLM mapping call. Built
   * from label + type + required + options.length so two visually identical
   * fields on different pages produce the same key.
   */
  signature: string;
};
