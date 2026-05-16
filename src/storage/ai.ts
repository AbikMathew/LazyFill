import { STORAGE_KEYS } from './keys';
import type { AiConfig } from './types';

export async function getAiConfig(): Promise<AiConfig | undefined> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.ai);
  return result[STORAGE_KEYS.ai] as AiConfig | undefined;
}

export async function saveAiConfig(config: AiConfig): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.ai]: config });
}

export async function clearAiConfig(): Promise<void> {
  await chrome.storage.local.remove(STORAGE_KEYS.ai);
}
