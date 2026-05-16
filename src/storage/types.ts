// Atomic profile — the smallest pieces. Composite values (full name, full
// address, E.164 phone) are derived at fill time, never stored.

export type Compensation = {
  currency: string;
  amount: number;
  period: 'annual' | 'monthly';
  negotiable: boolean;
};

export type Profile = {
  identity: {
    first_name: string;
    middle_name?: string;
    last_name: string;
    preferred_name?: string;
    pronouns?: string;
    date_of_birth?: string; // ISO yyyy-mm-dd
    gender?: string;
    nationality?: string;
  };
  contact: {
    email: string;
    phone_country_code: string; // "+91"
    phone_national: string; // "9876543210"
    address: {
      line1: string;
      line2?: string;
      city: string;
      state: string;
      postal_code: string;
      country: string; // ISO-3166 alpha-2
    };
  };
  links: {
    linkedin?: string;
    github?: string;
    portfolio?: string;
    twitter?: string;
    stackoverflow?: string;
    other?: Array<{ label: string; url: string }>;
  };
  work_authorization: {
    country: string;
    status:
      | 'citizen'
      | 'permanent_resident'
      | 'work_visa'
      | 'needs_sponsorship'
      | 'other';
    needs_sponsorship_future?: boolean;
    notes?: string;
  };
  employment: {
    current_status: 'employed' | 'unemployed' | 'student';
    current_company?: string;
    current_title?: string;
    notice_period_days?: number;
    earliest_start_date?: string; // ISO
    current_compensation?: Compensation;
    expected_compensation?: Compensation;
  };
  experience: Array<{
    id: string;
    company: string;
    title: string;
    start_date: string;
    end_date?: string; // null/undefined = current
    location?: string;
    description?: string;
  }>;
  education: Array<{
    id: string;
    school: string;
    degree: string;
    field?: string;
    start_year?: number;
    end_year?: number;
    gpa?: { value: number; scale: number };
  }>;
  skills: string[];
  demographics?: {
    race?: string;
    gender_identity?: string;
    veteran_status?: string;
    disability_status?: string;
    decline_to_answer?: boolean;
  };
};

// Documents — blobs live in IndexedDB; this is the metadata stored in
// chrome.storage.local for indexing.
export type StoredDocument = {
  id: string;
  kind: 'resume' | 'cover_letter' | 'photo' | 'transcript' | 'other';
  label: string;
  filename: string;
  mime: string;
  size_bytes: number;
  blob_ref: string; // IDB object key
  is_default?: boolean;
  created_at: number;
  updated_at: number;
};

// Answer bank — questions the user has answered manually or via AI draft.
export type AnswerBankEntry = {
  id: string;
  question_signature: string; // normalized; lookup key
  question_raw: string; // verbatim, for display
  field_kind: 'free_text' | 'select' | 'radio' | 'yes_no' | 'rating';
  answer: string | string[] | boolean;
  context_tags?: string[];
  source: 'user_provided' | 'ai_drafted_user_approved';
  created_at: number;
  last_used_at: number;
  use_count: number;
};

// Per-site overrides — user-defined mappings that win over the dictionary
// and the LLM.
export type SiteOverride = {
  id: string;
  hostname_pattern: string; // "*.greenhouse.io" or "company.com/careers/*"
  field_mappings?: Record<string, string>; // descriptor signature → profile key path
  notes?: string;
  enabled: boolean;
  created_at: number;
  updated_at: number;
};

// AI / BYOK config
export type AiProvider = 'anthropic' | 'openai';

export type AiConfig = {
  provider: AiProvider;
  api_key: string;
  mapping_model?: string; // override default per provider
  generation_model?: string;
};
