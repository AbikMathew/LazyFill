import { useEffect, useState } from 'react';
import {
  type Compensation,
  type Profile,
  emptyProfile,
  getProfile,
  saveProfile,
  setAt,
} from '~/src/storage';
import {
  ChipListField,
  FieldRow,
  SelectField,
  TextAreaField,
  TextField,
} from '../components/Field';
import { Section } from '../components/Section';

export function ProfileSection() {
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    getProfile().then(setProfile);
  }, []);

  if (!profile) return <p className="muted">Loading…</p>;

  const set = (path: string, value: unknown) => {
    const next = setAt(profile, path, value);
    setProfile(next);
    void saveProfile(next);
  };

  const setProfileVal = (next: Profile) => {
    setProfile(next);
    void saveProfile(next);
  };

  return (
    <form className="profile-form" onSubmit={(e) => e.preventDefault()}>
      <Section
        title="Identity"
        description="Stored as atoms — any combination of first/middle/last/given/family can be filled."
      >
        <FieldRow>
          <TextField
            label="First name"
            value={profile.identity.first_name}
            onChange={(v) => set('identity.first_name', v)}
          />
          <TextField
            label="Middle name"
            value={profile.identity.middle_name ?? ''}
            onChange={(v) => set('identity.middle_name', v || undefined)}
          />
          <TextField
            label="Last name"
            value={profile.identity.last_name}
            onChange={(v) => set('identity.last_name', v)}
          />
        </FieldRow>
        <FieldRow>
          <TextField
            label="Preferred name"
            value={profile.identity.preferred_name ?? ''}
            onChange={(v) => set('identity.preferred_name', v || undefined)}
          />
          <TextField
            label="Pronouns"
            value={profile.identity.pronouns ?? ''}
            onChange={(v) => set('identity.pronouns', v || undefined)}
          />
          <TextField
            label="Date of birth"
            type="date"
            value={profile.identity.date_of_birth ?? ''}
            onChange={(v) => set('identity.date_of_birth', v || undefined)}
          />
        </FieldRow>
      </Section>

      <Section title="Contact">
        <FieldRow>
          <TextField
            label="Email"
            type="email"
            value={profile.contact.email}
            onChange={(v) => set('contact.email', v)}
          />
          <TextField
            label="Country code"
            value={profile.contact.phone_country_code}
            placeholder="+91"
            onChange={(v) => set('contact.phone_country_code', v)}
          />
          <TextField
            label="Phone number"
            value={profile.contact.phone_national}
            onChange={(v) => set('contact.phone_national', v)}
          />
        </FieldRow>
        <TextField
          label="Address line 1"
          value={profile.contact.address.line1}
          onChange={(v) => set('contact.address.line1', v)}
        />
        <TextField
          label="Address line 2"
          value={profile.contact.address.line2 ?? ''}
          onChange={(v) => set('contact.address.line2', v || undefined)}
        />
        <FieldRow>
          <TextField
            label="City"
            value={profile.contact.address.city}
            onChange={(v) => set('contact.address.city', v)}
          />
          <TextField
            label="State"
            value={profile.contact.address.state}
            onChange={(v) => set('contact.address.state', v)}
          />
          <TextField
            label="Postal code"
            value={profile.contact.address.postal_code}
            onChange={(v) => set('contact.address.postal_code', v)}
          />
          <TextField
            label="Country (ISO-2)"
            value={profile.contact.address.country}
            placeholder="IN"
            onChange={(v) => set('contact.address.country', v.toUpperCase())}
          />
        </FieldRow>
      </Section>

      <Section title="Links">
        <FieldRow>
          <TextField
            label="LinkedIn"
            type="url"
            value={profile.links.linkedin ?? ''}
            onChange={(v) => set('links.linkedin', v || undefined)}
          />
          <TextField
            label="GitHub"
            type="url"
            value={profile.links.github ?? ''}
            onChange={(v) => set('links.github', v || undefined)}
          />
          <TextField
            label="Portfolio"
            type="url"
            value={profile.links.portfolio ?? ''}
            onChange={(v) => set('links.portfolio', v || undefined)}
          />
        </FieldRow>
      </Section>

      <Section title="Work authorization">
        <FieldRow>
          <TextField
            label="Country"
            value={profile.work_authorization.country}
            placeholder="IN"
            onChange={(v) =>
              set('work_authorization.country', v.toUpperCase())
            }
          />
          <SelectField
            label="Status"
            value={profile.work_authorization.status}
            onChange={(v) => set('work_authorization.status', v)}
            options={[
              { value: 'citizen', label: 'Citizen' },
              { value: 'permanent_resident', label: 'Permanent resident' },
              { value: 'work_visa', label: 'Work visa' },
              { value: 'needs_sponsorship', label: 'Needs sponsorship' },
              { value: 'other', label: 'Other' },
            ]}
          />
          <SelectField
            label="Needs future sponsorship"
            value={
              profile.work_authorization.needs_sponsorship_future
                ? 'yes'
                : 'no'
            }
            onChange={(v) =>
              set('work_authorization.needs_sponsorship_future', v === 'yes')
            }
            options={[
              { value: 'no', label: 'No' },
              { value: 'yes', label: 'Yes' },
            ]}
          />
        </FieldRow>
      </Section>

      <Section title="Employment">
        <FieldRow>
          <SelectField
            label="Current status"
            value={profile.employment.current_status}
            onChange={(v) => set('employment.current_status', v)}
            options={[
              { value: 'employed', label: 'Employed' },
              { value: 'unemployed', label: 'Unemployed' },
              { value: 'student', label: 'Student' },
            ]}
          />
          <TextField
            label="Current company"
            value={profile.employment.current_company ?? ''}
            onChange={(v) =>
              set('employment.current_company', v || undefined)
            }
          />
          <TextField
            label="Current title"
            value={profile.employment.current_title ?? ''}
            onChange={(v) => set('employment.current_title', v || undefined)}
          />
        </FieldRow>
        <FieldRow>
          <TextField
            label="Notice period (days)"
            type="number"
            value={profile.employment.notice_period_days?.toString() ?? ''}
            onChange={(v) =>
              set(
                'employment.notice_period_days',
                v ? Number(v) : undefined,
              )
            }
          />
          <TextField
            label="Earliest start date"
            type="date"
            value={profile.employment.earliest_start_date ?? ''}
            onChange={(v) =>
              set('employment.earliest_start_date', v || undefined)
            }
          />
        </FieldRow>
      </Section>

      <Section
        title="Compensation"
        description="Used to autofill current/expected CTC fields. Numbers only — currency goes in the currency field."
      >
        <CompensationEditor
          label="Current compensation"
          value={profile.employment.current_compensation}
          onChange={(v) =>
            setProfileVal({
              ...profile,
              employment: { ...profile.employment, current_compensation: v },
            })
          }
        />
        <CompensationEditor
          label="Expected compensation"
          value={profile.employment.expected_compensation}
          onChange={(v) =>
            setProfileVal({
              ...profile,
              employment: { ...profile.employment, expected_compensation: v },
            })
          }
        />
      </Section>

      <Section
        title="Experience"
        description="Most recent first. Use YYYY-MM for dates; leave end blank for current."
      >
        <ExperienceEditor
          items={profile.experience}
          onChange={(items) =>
            setProfileVal({ ...profile, experience: items })
          }
        />
      </Section>

      <Section title="Education">
        <EducationEditor
          items={profile.education}
          onChange={(items) =>
            setProfileVal({ ...profile, education: items })
          }
        />
      </Section>

      <Section title="Skills">
        <ChipListField
          label=""
          values={profile.skills}
          placeholder="Add skill, Enter"
          onChange={(v) => setProfileVal({ ...profile, skills: v })}
        />
      </Section>

      <Section
        title="Sensitive identifiers — not stored"
        description="PAN, Aadhaar, bank account, and similar IDs are intentionally never stored or autofilled. You'll be prompted to enter them manually on each form."
      >
        <p className="muted small">No fields here by design.</p>
      </Section>
    </form>
  );
}

function ExperienceEditor({
  items,
  onChange,
}: {
  items: Profile['experience'];
  onChange: (v: Profile['experience']) => void;
}) {
  const update = (i: number, patch: Partial<Profile['experience'][number]>) =>
    onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));

  return (
    <div className="repeater">
      {items.map((item, i) => (
        <div key={item.id} className="repeater-item">
          <FieldRow>
            <TextField
              label="Company"
              value={item.company}
              onChange={(v) => update(i, { company: v })}
            />
            <TextField
              label="Title"
              value={item.title}
              onChange={(v) => update(i, { title: v })}
            />
          </FieldRow>
          <FieldRow>
            <TextField
              label="Start (YYYY-MM)"
              value={item.start_date}
              placeholder="2023-01"
              onChange={(v) => update(i, { start_date: v })}
            />
            <TextField
              label="End (YYYY-MM)"
              value={item.end_date ?? ''}
              placeholder="present"
              onChange={(v) => update(i, { end_date: v || undefined })}
            />
            <TextField
              label="Location"
              value={item.location ?? ''}
              onChange={(v) => update(i, { location: v || undefined })}
            />
          </FieldRow>
          <TextAreaField
            label="Description"
            value={item.description ?? ''}
            onChange={(v) => update(i, { description: v || undefined })}
          />
          <div className="repeater-actions">
            <button
              type="button"
              className="ghost danger"
              onClick={() => onChange(items.filter((_, j) => j !== i))}
            >
              Remove
            </button>
          </div>
        </div>
      ))}
      <button
        type="button"
        className="ghost"
        onClick={() =>
          onChange([
            ...items,
            {
              id: crypto.randomUUID(),
              company: '',
              title: '',
              start_date: '',
            },
          ])
        }
      >
        + Add experience
      </button>
    </div>
  );
}

function EducationEditor({
  items,
  onChange,
}: {
  items: Profile['education'];
  onChange: (v: Profile['education']) => void;
}) {
  const update = (i: number, patch: Partial<Profile['education'][number]>) =>
    onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));

  return (
    <div className="repeater">
      {items.map((item, i) => (
        <div key={item.id} className="repeater-item">
          <FieldRow>
            <TextField
              label="School"
              value={item.school}
              onChange={(v) => update(i, { school: v })}
            />
            <TextField
              label="Degree"
              value={item.degree}
              onChange={(v) => update(i, { degree: v })}
            />
            <TextField
              label="Field of study"
              value={item.field ?? ''}
              onChange={(v) => update(i, { field: v || undefined })}
            />
          </FieldRow>
          <FieldRow>
            <TextField
              label="Start year"
              type="number"
              value={item.start_year?.toString() ?? ''}
              onChange={(v) =>
                update(i, { start_year: v ? Number(v) : undefined })
              }
            />
            <TextField
              label="End year"
              type="number"
              value={item.end_year?.toString() ?? ''}
              onChange={(v) =>
                update(i, { end_year: v ? Number(v) : undefined })
              }
            />
          </FieldRow>
          <div className="repeater-actions">
            <button
              type="button"
              className="ghost danger"
              onClick={() => onChange(items.filter((_, j) => j !== i))}
            >
              Remove
            </button>
          </div>
        </div>
      ))}
      <button
        type="button"
        className="ghost"
        onClick={() =>
          onChange([
            ...items,
            { id: crypto.randomUUID(), school: '', degree: '' },
          ])
        }
      >
        + Add education
      </button>
    </div>
  );
}

function CompensationEditor({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: Compensation;
  onChange: (v: Compensation | undefined) => void;
}) {
  const enabled = !!value;
  const current: Compensation = value ?? {
    currency: 'INR',
    amount: 0,
    period: 'annual',
    negotiable: true,
  };
  const update = (patch: Partial<Compensation>) =>
    onChange({ ...current, ...patch });

  return (
    <div className="repeater-item">
      <div className="comp-header">
        <strong>{label}</strong>
        <label className="comp-toggle">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onChange(e.target.checked ? current : undefined)}
          />
          Enabled
        </label>
      </div>
      {enabled && (
        <>
          <FieldRow>
            <TextField
              label="Amount"
              type="number"
              value={current.amount.toString()}
              onChange={(v) => update({ amount: v ? Number(v) : 0 })}
            />
            <TextField
              label="Currency"
              value={current.currency}
              placeholder="INR"
              onChange={(v) => update({ currency: v.toUpperCase() || 'INR' })}
            />
            <SelectField
              label="Period"
              value={current.period}
              onChange={(v) => update({ period: v })}
              options={[
                { value: 'annual', label: 'Annual (CTC)' },
                { value: 'monthly', label: 'Monthly' },
              ]}
            />
            <SelectField
              label="Negotiable"
              value={current.negotiable ? 'yes' : 'no'}
              onChange={(v) => update({ negotiable: v === 'yes' })}
              options={[
                { value: 'yes', label: 'Yes' },
                { value: 'no', label: 'No' },
              ]}
            />
          </FieldRow>
        </>
      )}
    </div>
  );
}

// Re-export the empty seed for the first-run banner.
export { emptyProfile };
