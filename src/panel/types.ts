import type { AnyKey } from '~/src/dictionary/keys';
import type { FieldDescriptor } from '~/src/scanner/types';
import type { FieldStatus } from '~/src/verify/types';

export type PanelItemFilled = {
  uid: string;
  label: string;
  value: string;
  key: AnyKey;
};

export type PanelItemDraft = {
  uid: string;
  label: string;
  /** The question as displayed to the user. */
  question: string;
  /** The draft text — user-editable before placement. */
  draft: string;
  source: 'bank' | 'generated';
  placed: boolean;
};

export type PanelItemNeeds = {
  uid: string;
  label: string;
  reason:
    | 'missing'
    | 'unmapped'
    | 'fill_failed'
    | 'validation_error'
    | 'manual_upload';
  detail?: string;
  /** Profile key the field maps to, when known — for the quick-add UX. */
  key?: AnyKey;
};

export type PanelState = {
  hostname: string;
  total: number;
  filled: PanelItemFilled[];
  drafts: PanelItemDraft[];
  needs: PanelItemNeeds[];
  /** UID of the form root, for the pre-submit gate. */
  formRootUid?: string;
};

export type SubmitGateDecision = 'submit' | 'fix';

/** Map verify status → UI reason chip. */
export function reasonFromStatus(
  status: FieldStatus,
): PanelItemNeeds['reason'] {
  switch (status) {
    case 'missing_data':
      return 'missing';
    case 'unmapped':
      return 'unmapped';
    case 'validation_error':
      return 'validation_error';
    case 'manual_upload_required':
      return 'manual_upload';
    case 'fill_failed':
    default:
      return 'fill_failed';
  }
}

export const REASON_LABEL: Record<PanelItemNeeds['reason'], string> = {
  missing: 'Not in your profile',
  unmapped: "Couldn't identify this field",
  fill_failed: "Site didn't accept the value",
  validation_error: 'Format rejected',
  manual_upload: 'Upload manually',
};

export type PanelStateRef = { current: PanelState };

// Used by the descriptor map for re-verify on submit.
export type DescriptorMap = Map<string, FieldDescriptor>;
