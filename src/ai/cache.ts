import { STORAGE_KEYS } from '~/src/storage';
import type { MappingDecision, MappingRequest } from './types';

type CacheEntry = {
  key: string;
  mappings: MappingDecision[];
  created_at: number;
};

type CacheShape = {
  entries: CacheEntry[];
};

const MAX_ENTRIES = 200;

export async function hashRequest(req: MappingRequest): Promise<string> {
  const sigs = req.descriptors.map((d) => d.signature).sort();
  const input = `${req.ats_hint}|${sigs.join('||')}`;
  const buf = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function getCached(
  hash: string,
): Promise<MappingDecision[] | undefined> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.mappingCache);
  const cache = (result[STORAGE_KEYS.mappingCache] as CacheShape | undefined) ?? {
    entries: [],
  };
  return cache.entries.find((e) => e.key === hash)?.mappings;
}

export async function putCached(
  hash: string,
  mappings: MappingDecision[],
): Promise<void> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.mappingCache);
  const cache = (result[STORAGE_KEYS.mappingCache] as CacheShape | undefined) ?? {
    entries: [],
  };
  // Remove any existing entry with this key, then prepend the new one.
  const filtered = cache.entries.filter((e) => e.key !== hash);
  filtered.unshift({ key: hash, mappings, created_at: Date.now() });
  cache.entries = filtered.slice(0, MAX_ENTRIES);
  await chrome.storage.local.set({ [STORAGE_KEYS.mappingCache]: cache });
}

export async function clearCache(): Promise<void> {
  await chrome.storage.local.remove(STORAGE_KEYS.mappingCache);
}
