// Messaging contract between content script and background. All AI API
// traffic flows through the background service worker so:
//   - CORS / direct-browser-access headers live in one place,
//   - the API key never leaves chrome.storage in the bg context,
//   - rate-limiting / retries can be centralized later.

import type {
  GenerationRequest,
  GenerationResponse,
  MappingDecision,
  MappingRequest,
} from './types';

export type BgRequest =
  | { type: 'lazyfill:mapping'; payload: MappingRequest }
  | { type: 'lazyfill:generate'; payload: GenerationRequest };

export type BgResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function requestMappingViaBackground(
  payload: MappingRequest,
): Promise<MappingDecision[]> {
  const response = (await chrome.runtime.sendMessage({
    type: 'lazyfill:mapping',
    payload,
  })) as BgResponse<MappingDecision[]> | undefined;
  if (!response || !response.ok) return [];
  return response.data;
}

export async function requestGenerationViaBackground(
  payload: GenerationRequest,
): Promise<GenerationResponse | null> {
  const response = (await chrome.runtime.sendMessage({
    type: 'lazyfill:generate',
    payload,
  })) as BgResponse<GenerationResponse> | undefined;
  if (!response || !response.ok) return null;
  return response.data;
}
