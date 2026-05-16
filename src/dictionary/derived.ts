import type { Profile } from '~/src/storage';
import type { DerivedKey } from './keys';

/**
 * Compute a derived value from the atomic profile. Returns undefined if
 * the source atoms aren't populated enough to produce a sensible value.
 */
export function computeDerived(
  key: DerivedKey,
  profile: Profile,
): string | undefined {
  switch (key) {
    case 'derived.full_name': {
      const parts = [
        profile.identity.first_name,
        profile.identity.middle_name,
        profile.identity.last_name,
      ].filter((p): p is string => !!p?.trim());
      return parts.length ? parts.join(' ') : undefined;
    }

    case 'derived.phone_e164': {
      const cc = profile.contact.phone_country_code.trim();
      const num = profile.contact.phone_national.replace(/\D/g, '');
      if (!cc || !num) return undefined;
      const ccClean = cc.startsWith('+') ? cc : `+${cc}`;
      return `${ccClean}${num}`;
    }

    case 'derived.address_full': {
      const a = profile.contact.address;
      const parts = [
        a.line1,
        a.line2,
        a.city,
        a.state,
        a.postal_code,
        a.country,
      ].filter((p): p is string => !!p?.trim());
      return parts.length ? parts.join(', ') : undefined;
    }

    case 'derived.years_experience': {
      if (!profile.experience.length) return undefined;
      const totalMonths = profile.experience.reduce((sum, exp) => {
        const start = parseYearMonth(exp.start_date);
        const end = exp.end_date ? parseYearMonth(exp.end_date) : nowYearMonth();
        if (!start || !end) return sum;
        return sum + (end - start);
      }, 0);
      if (totalMonths <= 0) return undefined;
      const years = Math.round(totalMonths / 12);
      return String(years);
    }

    case 'derived.most_recent_company': {
      const recent = pickMostRecent(profile.experience);
      return recent?.company || undefined;
    }

    case 'derived.most_recent_title': {
      const recent = pickMostRecent(profile.experience);
      return recent?.title || undefined;
    }

    case 'derived.linkedin_or_portfolio':
      return profile.links.linkedin || profile.links.portfolio || undefined;
  }
}

function parseYearMonth(s: string): number | undefined {
  const match = /^(\d{4})(?:-(\d{1,2}))?/.exec(s);
  if (!match) return undefined;
  const year = Number(match[1]);
  const month = match[2] ? Number(match[2]) : 1;
  return year * 12 + (month - 1);
}

function nowYearMonth(): number {
  const now = new Date();
  return now.getFullYear() * 12 + now.getMonth();
}

function pickMostRecent(
  experience: Profile['experience'],
): Profile['experience'][number] | undefined {
  const sorted = [...experience].sort((a, b) => {
    const aEnd = a.end_date ? parseYearMonth(a.end_date) ?? 0 : Infinity;
    const bEnd = b.end_date ? parseYearMonth(b.end_date) ?? 0 : Infinity;
    return bEnd - aEnd;
  });
  return sorted[0];
}
