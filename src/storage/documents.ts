import { openDB, type IDBPDatabase } from 'idb';
import {
  IDB_DB_NAME,
  IDB_DB_VERSION,
  IDB_STORES,
  STORAGE_KEYS,
} from './keys';
import type { StoredDocument } from './types';

type LazyFillDB = {
  [IDB_STORES.documentBlobs]: { key: string; value: Blob };
};

let dbPromise: Promise<IDBPDatabase<LazyFillDB>> | null = null;

function db(): Promise<IDBPDatabase<LazyFillDB>> {
  if (!dbPromise) {
    dbPromise = openDB<LazyFillDB>(IDB_DB_NAME, IDB_DB_VERSION, {
      upgrade(database) {
        if (!database.objectStoreNames.contains(IDB_STORES.documentBlobs)) {
          database.createObjectStore(IDB_STORES.documentBlobs);
        }
      },
    });
  }
  return dbPromise;
}

export async function listDocuments(): Promise<StoredDocument[]> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.documentsIndex);
  return (result[STORAGE_KEYS.documentsIndex] as StoredDocument[]) ?? [];
}

async function writeIndex(docs: StoredDocument[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.documentsIndex]: docs });
}

export async function addDocument(
  meta: Omit<StoredDocument, 'id' | 'blob_ref' | 'created_at' | 'updated_at'>,
  blob: Blob,
): Promise<StoredDocument> {
  const id = crypto.randomUUID();
  const blobRef = `doc:${id}`;
  const now = Date.now();
  const doc: StoredDocument = {
    ...meta,
    id,
    blob_ref: blobRef,
    created_at: now,
    updated_at: now,
  };

  const database = await db();
  await database.put(IDB_STORES.documentBlobs, blob, blobRef);

  const docs = await listDocuments();
  docs.push(doc);
  await writeIndex(docs);
  return doc;
}

export async function getDocumentBlob(id: string): Promise<Blob | undefined> {
  const docs = await listDocuments();
  const doc = docs.find((d) => d.id === id);
  if (!doc) return undefined;
  const database = await db();
  return database.get(IDB_STORES.documentBlobs, doc.blob_ref);
}

export async function deleteDocument(id: string): Promise<void> {
  const docs = await listDocuments();
  const doc = docs.find((d) => d.id === id);
  if (!doc) return;
  const database = await db();
  await database.delete(IDB_STORES.documentBlobs, doc.blob_ref);
  await writeIndex(docs.filter((d) => d.id !== id));
}
