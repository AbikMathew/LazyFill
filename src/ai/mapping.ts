import { getAiConfig } from '~/src/storage';
import { getCached, hashRequest, putCached } from './cache';
import { callMapping } from './provider';
import type { MappingDecision, MappingRequest } from './types';

/**
 * Run a mapping call with cache. Returns an empty array (and logs) if AI
 * isn't configured. Designed to be safe to call even when BYOK isn't set
 * up — fields stay "unmapped" and the panel surfaces them as ⚠.
 */
export async function resolveViaMapping(
  request: MappingRequest,
): Promise<MappingDecision[]> {
  const config = await getAiConfig();
  if (!config?.api_key) return [];

  const hash = await hashRequest(request);
  const cached = await getCached(hash);
  if (cached) return cached;

  try {
    const response = await callMapping(request, config);
    await putCached(hash, response.mappings);
    return response.mappings;
  } catch (err) {
    console.error('[lazyfill] mapping call failed', err);
    return [];
  }
}
