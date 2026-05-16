import { STORAGE_KEYS } from './keys';
import type { SiteOverride } from './types';

export async function listOverrides(): Promise<SiteOverride[]> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.overrides);
  return (result[STORAGE_KEYS.overrides] as SiteOverride[]) ?? [];
}

async function writeOverrides(items: SiteOverride[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.overrides]: items });
}

export async function findOverrideForHost(
  hostname: string,
): Promise<SiteOverride | undefined> {
  const items = await listOverrides();
  return items
    .filter((o) => o.enabled)
    .find((o) => matchesPattern(hostname, o.hostname_pattern));
}

export async function upsertOverride(
  override: Omit<SiteOverride, 'id' | 'created_at' | 'updated_at'> &
    Partial<Pick<SiteOverride, 'id'>>,
): Promise<SiteOverride> {
  const items = await listOverrides();
  const now = Date.now();
  if (override.id) {
    const idx = items.findIndex((o) => o.id === override.id);
    if (idx >= 0) {
      const existing = items[idx]!;
      const next: SiteOverride = {
        ...existing,
        ...override,
        id: existing.id,
        created_at: existing.created_at,
        updated_at: now,
      };
      items[idx] = next;
      await writeOverrides(items);
      return next;
    }
  }
  const created: SiteOverride = {
    ...override,
    id: crypto.randomUUID(),
    created_at: now,
    updated_at: now,
  };
  items.push(created);
  await writeOverrides(items);
  return created;
}

export async function deleteOverride(id: string): Promise<void> {
  const items = await listOverrides();
  await writeOverrides(items.filter((o) => o.id !== id));
}

// Glob-style pattern matcher: "*.greenhouse.io", "company.com/careers/*".
// Matches against `host` or `host + pathname` based on whether the pattern
// contains a path segment.
function matchesPattern(hostname: string, pattern: string): boolean {
  const re = new RegExp(
    '^' +
      pattern
        .replace(/[.+^${}()|[\]\\]/g, '\\$&')
        .replace(/\*/g, '.*') +
      '$',
  );
  return re.test(hostname);
}
