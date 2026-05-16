import type { Adapter } from './types';

/**
 * Fallback adapter — always matches. No overrides; the generic scanner /
 * resolver / fill ladder do all the work. Always last in the registry.
 */
export const GENERIC_ADAPTER: Adapter = {
  id: 'generic',
  matches: () => true,
};
