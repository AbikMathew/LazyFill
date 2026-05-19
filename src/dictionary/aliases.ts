import type { FieldType } from '~/src/scanner/types';
import type { AnyKey } from './keys';

export type AliasRule = {
  /** Label pattern (case-insensitive). The label is matched in full. */
  label: RegExp;
  /** Optional whitelist of field types this rule applies to. */
  types?: FieldType[];
  /** Profile or derived key path this rule produces. */
  key: AnyKey;
  /**
   * Lower priority = stronger preference. Used to break ties when multiple
   * rules match the same label. Default 100.
   */
  priority?: number;
};

// Seed set covers the highest-frequency atoms across the ATS we target.
// Grow this list as fixture-tested ATS forms reveal new label variants.
// Convention: each rule's regex is anchored loosely — we run .test() on a
// trimmed lowercase label.
export const ALIASES: AliasRule[] = [
  // Identity ---------------------------------------------------------------
  { label: /^(given|first|fore|local\s*given|legal\s*first)\s*name(\s*\(s\))?$|^firstname$|^fname$/i, key: 'identity.first_name' },
  { label: /^(family|last|sur|local\s*family|legal\s*last)\s*name(\s*\(s\))?$|^lastname$|^surname$|^lname$/i, key: 'identity.last_name' },
  { label: /^middle\s*name$|^middle\s*initial$|^m\.?i\.?$/i, key: 'identity.middle_name' },
  { label: /^(preferred|nick|display)\s*name/i, key: 'identity.preferred_name' },
  { label: /^pronouns?$|preferred\s*pronouns/i, key: 'identity.pronouns' },
  { label: /^full\s*name$|^legal\s*name$|^your\s*name$|^name$/i, key: 'derived.full_name', priority: 150 },
  { label: /(date\s*of\s*birth|d\.?\s*o\.?\s*b\.?|birthday|birth\s*date|born\s*on)/i, key: 'identity.date_of_birth' },
  { label: /^gender$|gender\s*identity/i, key: 'identity.gender' },
  { label: /^nationality$|^citizenship$/i, key: 'identity.nationality' },

  // Contact ----------------------------------------------------------------
  { label: /e[\s-]?mail|email\s*address/i, key: 'contact.email', types: ['email', 'text'] },
  { label: /^phone$|^mobile$|^cell$|telephone|contact\s*(number|phone)|phone\s*(number|#)/i, key: 'derived.phone_e164', types: ['tel', 'text', 'number'] },
  { label: /country\s*code|dialing\s*code|phone\s*country/i, key: 'contact.phone_country_code' },

  // Address ----------------------------------------------------------------
  { label: /^address(\s*line\s*1)?$|^street(\s*address)?$|^line\s*1$/i, key: 'contact.address.line1' },
  { label: /address\s*line\s*2$|^line\s*2$|^apt$|apartment|suite|^unit$/i, key: 'contact.address.line2' },
  { label: /^city$|town/i, key: 'contact.address.city' },
  { label: /^state$|^province$|^region$/i, key: 'contact.address.state' },
  { label: /(post(al)?|zip)\s*code|^zip$|pin\s*code/i, key: 'contact.address.postal_code' },
  { label: /^country$/i, key: 'contact.address.country' },
  { label: /^address$|full\s*address|mailing\s*address|home\s*address/i, key: 'derived.address_full', priority: 150 },

  // Links ------------------------------------------------------------------
  { label: /linked[\s-]?in/i, key: 'links.linkedin' },
  { label: /\bgit\s*hub\b/i, key: 'links.github' },
  { label: /portfolio|personal\s*(site|website|page)/i, key: 'links.portfolio' },
  { label: /twitter|^x\b|x\.com/i, key: 'links.twitter' },
  { label: /stack\s*overflow/i, key: 'links.stackoverflow' },
  { label: /^website$|^web\s*site$|^url$|other\s*url|website\s*\/\s*url/i, key: 'links.portfolio', priority: 130 },
  { label: /social\s*media|other\s*profile/i, key: 'derived.linkedin_or_portfolio', priority: 130 },

  // Work authorization -----------------------------------------------------
  { label: /authori[sz]ed\s*to\s*work|legally\s*allowed\s*to\s*work|work\s*authori[sz]ation\s*status|eligible\s*to\s*work/i, key: 'work_authorization.status' },
  { label: /require\s*(a\s*)?sponsorship|need\s*sponsorship|require\s*a?\s*(work\s*)?visa|future\s*sponsorship/i, key: 'work_authorization.needs_sponsorship_future' },

  // Employment -------------------------------------------------------------
  { label: /current\s*(company|employer|organi[sz]ation)|currently\s*work(ing)?\s*at|present\s*employer/i, key: 'employment.current_company' },
  { label: /current\s*(title|role|position|job\s*title)|present\s*(role|title)/i, key: 'employment.current_title' },
  { label: /notice\s*period|how\s*(much|long)\s*notice/i, key: 'employment.notice_period_days' },
  { label: /earliest\s*(start|joining)|when\s*can\s*you\s*start|how\s*soon\s*can\s*you\s*start|available(\s*to\s*start)?|joining\s*date|^start\s*date$/i, key: 'employment.earliest_start_date' },
  { label: /expected\s*(ctc|compensation|salary|pay|remuneration)|desired\s*salary|salary\s*expectation/i, key: 'employment.expected_compensation.amount' },
  { label: /current\s*(ctc|compensation|salary|pay)|present\s*salary/i, key: 'employment.current_compensation.amount' },
  { label: /years?\s*of\s*(experience|exp)|total\s*experience|how\s*(many|much)\s*years/i, key: 'derived.years_experience' },
  { label: /most\s*recent\s*(company|employer)|last\s*company/i, key: 'derived.most_recent_company' },
  { label: /most\s*recent\s*(title|role|position)/i, key: 'derived.most_recent_title' },

  // Demographics (EEO) -----------------------------------------------------
  { label: /\brace\b|ethnicity/i, key: 'demographics.race' },
  { label: /gender\s*identity/i, key: 'demographics.gender_identity' },
  { label: /veteran\s*status/i, key: 'demographics.veteran_status' },
  { label: /disability\s*status/i, key: 'demographics.disability_status' },
];

/** Match an alias against a normalized label. Returns the best match (lowest priority). */
export function matchAlias(
  label: string,
  type: FieldType,
): AliasRule | undefined {
  const normalized = label.trim();
  if (!normalized) return undefined;

  const matches = ALIASES.filter((rule) => {
    if (rule.types && !rule.types.includes(type)) return false;
    return rule.label.test(normalized);
  });

  if (matches.length === 0) return undefined;
  matches.sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));
  return matches[0];
}
