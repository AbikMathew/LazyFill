import type { AdapterId } from '~/src/adapters/types';
import type { FieldType } from '~/src/scanner/types';

export type MappingDescriptor = {
  uid: string;
  label: string;
  type: FieldType;
  required: boolean;
  options_count?: number;
  /** Stable signature for cache lookups. Sent to the model too so it
   * tolerates duplicate labels disambiguated by surrounding context. */
  signature: string;
};

export type MappingDecision =
  /** A profile key path like "identity.first_name" or a derived key. */
  | { uid: string; decision: string }
  | { uid: string; decision: 'unknown' }
  | { uid: string; decision: 'generate_text' };

export type MappingRequest = {
  ats_hint: AdapterId;
  descriptors: MappingDescriptor[];
  /** Catalog of profile and derived keys the model may choose from. No
   * values — only key paths. */
  profile_keys: string[];
};

export type MappingResponse = {
  mappings: MappingDecision[];
};

export type GenerationRequest = {
  question: string;
  job_context: {
    title?: string;
    company?: string;
    jd_excerpt?: string;
  };
  /** Trimmed slice of the profile relevant to the question. */
  candidate_slice: Record<string, unknown>;
};

export type GenerationResponse = {
  draft: string;
};
