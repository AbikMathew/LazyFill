// Central registry of chrome.storage.local keys. Keep these stable across
// versions — they survive user data through upgrades.

export const STORAGE_KEYS = {
  profile: 'lazyfill:profile:v1',
  documentsIndex: 'lazyfill:documents:index:v1',
  answerBank: 'lazyfill:answers:v1',
  overrides: 'lazyfill:overrides:v1',
  ai: 'lazyfill:ai:v1',
  mappingCache: 'lazyfill:mapping-cache:v1',
} as const;

export const IDB_DB_NAME = 'lazyfill';
export const IDB_DB_VERSION = 1;
export const IDB_STORES = {
  documentBlobs: 'document_blobs',
} as const;
