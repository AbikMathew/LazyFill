export type FieldStatus =
  | 'filled_ok'
  | 'fill_failed'
  | 'missing_data'
  | 'validation_error'
  | 'unmapped'
  | 'dependent_appeared'
  | 'manual_upload_required';

export type VerifyOutcome = {
  uid: string;
  status: FieldStatus;
  /** Free-form detail for the panel — e.g. site validation message. */
  detail?: string;
};
