import { STORAGE_KEYS } from './keys';
import type { Profile } from './types';

export function emptyProfile(): Profile {
  return {
    identity: { first_name: '', last_name: '' },
    contact: {
      email: '',
      phone_country_code: '',
      phone_national: '',
      address: {
        line1: '',
        city: '',
        state: '',
        postal_code: '',
        country: '',
      },
    },
    links: {},
    work_authorization: { country: '', status: 'other' },
    employment: { current_status: 'unemployed' },
    experience: [],
    education: [],
    skills: [],
  };
}

export async function getProfile(): Promise<Profile> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.profile);
  const stored = result[STORAGE_KEYS.profile] as Profile | undefined;
  return stored ?? emptyProfile();
}

export async function saveProfile(profile: Profile): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.profile]: profile });
}

export async function updateProfile(
  patch: (current: Profile) => Profile,
): Promise<Profile> {
  const current = await getProfile();
  const next = patch(current);
  await saveProfile(next);
  return next;
}
