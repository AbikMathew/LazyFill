// The full catalog of profile key paths the resolver / LLM may target,
// plus "derived" keys whose values are computed at fill time rather than
// stored directly.

export const PROFILE_KEYS = [
  'identity.first_name',
  'identity.middle_name',
  'identity.last_name',
  'identity.preferred_name',
  'identity.pronouns',
  'identity.date_of_birth',
  'identity.gender',
  'identity.nationality',
  'contact.email',
  'contact.phone_country_code',
  'contact.phone_national',
  'contact.address.line1',
  'contact.address.line2',
  'contact.address.city',
  'contact.address.state',
  'contact.address.postal_code',
  'contact.address.country',
  'links.linkedin',
  'links.github',
  'links.portfolio',
  'links.twitter',
  'links.stackoverflow',
  'work_authorization.country',
  'work_authorization.status',
  'work_authorization.needs_sponsorship_future',
  'employment.current_status',
  'employment.current_company',
  'employment.current_title',
  'employment.notice_period_days',
  'employment.earliest_start_date',
  'employment.expected_compensation.amount',
  'employment.expected_compensation.currency',
  'employment.current_compensation.amount',
  'employment.current_compensation.currency',
  'demographics.gender_identity',
  'demographics.race',
  'demographics.veteran_status',
  'demographics.disability_status',
] as const;

export const DERIVED_KEYS = [
  'derived.full_name',
  'derived.phone_e164',
  'derived.address_full',
  'derived.years_experience',
  'derived.most_recent_company',
  'derived.most_recent_title',
  'derived.linkedin_or_portfolio',
] as const;

export type ProfileKey = (typeof PROFILE_KEYS)[number];
export type DerivedKey = (typeof DERIVED_KEYS)[number];
export type AnyKey = ProfileKey | DerivedKey;

export const ALL_KEYS: readonly AnyKey[] = [...PROFILE_KEYS, ...DERIVED_KEYS];
