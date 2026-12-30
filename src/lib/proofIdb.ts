import {
  ListingVerificationRecord,
  PropertyListing,
  VerificationProofImage,
  VerifierSession,
} from '../types';

export type ListingOverridePatch = Partial<
  Pick<
    PropertyListing,
    | 'phoneFull'
    | 'phoneMasked'
    | 'advertiserName'
    | 'price'
    | 'previousPrice'
    | 'listingUrl'
    | 'updatedAt'
  >
>;

const DB_NAME = 'rastreapisos_persistent_db_v1';
const DB_VERSION = 1;
const STORE_PROOFS = 'proofs';
const STORE_META = 'meta';

let dbPromise: Promise<IDBDatabase> | null = null;

function isIdbAvailable(): boolean {
  return typeof window !== 'undefined' && 'indexedDB' in window;
}

function openDb(): Promise<IDBDatabase> {
  if (!isIdbAvailable()) {
    return Promise.reject(new Error('IndexedDB no disponible en este navegador.'));
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PROOFS)) {
        const proofStore = db.createObjectStore(STORE_PROOFS, { keyPath: 'id' });
        proofStore.createIndex('by_listingId', 'listingId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('No se pudo abrir la base de datos local IndexedDB.'));
    };
    request.onblocked = () => {
      console.warn('IndexedDB abierta en otra pestaña; esperando desbloqueo...');
    };
  });
  return dbPromise;
}

function groupProofsByListing(
  rows: VerificationProofImage[]
): Record<string, VerificationProofImage[]> {
  const map: Record<string, VerificationProofImage[]> = {};
  for (const row of rows) {
    if (!row || !row.id || !row.listingId) continue;
    if (!map[row.listingId]) map[row.listingId] = [];
    map[row.listingId].push(row);
  }
  for (const key of Object.keys(map)) {
    map[key].sort((a, b) => (b.uploadedAt || '').localeCompare(a.uploadedAt || ''));
  }
  return map;
}

export async function idbSaveProofs(proofs: VerificationProofImage[]): Promise<boolean> {
  if (!proofs.length) return true;
  if (!isIdbAvailable()) return false;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROOFS, 'readwrite');
      const store = tx.objectStore(STORE_PROOFS);
      for (const proof of proofs) {
        store.put(proof);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Error al guardar capturas en IndexedDB.'));
      tx.onabort = () => reject(tx.error || new Error('Transacción IndexedDB cancelada.'));
    });
    return true;
  } catch (err) {
    console.error('[proofIdb] idbSaveProofs failed:', err);
    return false;
  }
}

export async function idbDeleteProof(proofId: string): Promise<boolean> {
  if (!proofId || !isIdbAvailable()) return false;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROOFS, 'readwrite');
      tx.objectStore(STORE_PROOFS).delete(proofId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Error al borrar captura de IndexedDB.'));
    });
    return true;
  } catch (err) {
    console.error('[proofIdb] idbDeleteProof failed:', err);
    return false;
  }
}

export async function idbLoadAllProofsByListing(): Promise<
  Record<string, VerificationProofImage[]>
> {
  if (!isIdbAvailable()) return {};
  try {
    const db = await openDb();
    const rows = await new Promise<VerificationProofImage[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PROOFS, 'readonly');
      const req = tx.objectStore(STORE_PROOFS).getAll();
      req.onsuccess = () =>
        resolve(Array.isArray(req.result) ? (req.result as VerificationProofImage[]) : []);
      req.onerror = () => reject(req.error || new Error('Error al leer capturas de IndexedDB.'));
    });
    return groupProofsByListing(rows);
  } catch (err) {
    console.error('[proofIdb] idbLoadAllProofsByListing failed:', err);
    return {};
  }
}

export async function idbLoadProofsForListing(
  listingId: string
): Promise<VerificationProofImage[]> {
  if (!listingId || !isIdbAvailable()) return [];
  try {
    const db = await openDb();
    const rows = await new Promise<VerificationProofImage[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PROOFS, 'readonly');
      const index = tx.objectStore(STORE_PROOFS).index('by_listingId');
      const req = index.getAll(listingId);
      req.onsuccess = () =>
        resolve(Array.isArray(req.result) ? (req.result as VerificationProofImage[]) : []);
      req.onerror = () => reject(req.error || new Error('Error al leer capturas por anuncio.'));
    });
    return rows.sort((a, b) => (b.uploadedAt || '').localeCompare(a.uploadedAt || ''));
  } catch (err) {
    console.error('[proofIdb] idbLoadProofsForListing failed:', err);
    return [];
  }
}

async function idbPutMeta<T>(key: string, value: T): Promise<boolean> {
  if (!isIdbAvailable()) return false;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error(`Error al guardar meta "${key}" en IndexedDB.`));
    });
    return true;
  } catch (err) {
    console.error(`[proofIdb] idbPutMeta(${key}) failed:`, err);
    return false;
  }
}

async function idbGetMeta<T>(key: string): Promise<T | null> {
  if (!isIdbAvailable()) return null;
  try {
    const db = await openDb();
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => reject(req.error || new Error(`Error al leer meta "${key}" en IndexedDB.`));
    });
  } catch (err) {
    console.error(`[proofIdb] idbGetMeta(${key}) failed:`, err);
    return null;
  }
}

export const idbSaveVerifications = (map: Record<string, ListingVerificationRecord>) =>
  idbPutMeta('verifications', map);
export const idbLoadVerifications = () =>
  idbGetMeta<Record<string, ListingVerificationRecord>>('verifications');

export const idbSaveSessions = (sessions: VerifierSession[]) =>
  idbPutMeta('sessions', sessions);
export const idbLoadSessions = () => idbGetMeta<VerifierSession[]>('sessions');

export const idbSaveAdClicks = (clicks: Record<string, string>) =>
  idbPutMeta('adClicks', clicks);
export const idbLoadAdClicks = () => idbGetMeta<Record<string, string>>('adClicks');

export const idbSaveListingOverrides = (
  overrides: Record<string, ListingOverridePatch>
) => idbPutMeta('listingOverrides', overrides);
export const idbLoadListingOverrides = () =>
  idbGetMeta<Record<string, ListingOverridePatch>>('listingOverrides');

export interface VerificationDraftData {
  listingId: string;
  updatedAt: string;
  startedAt: string;
  accumulatedMs: number;
  status: string;
  portalRef: string;
  checkedUrl: string;
  phoneConfirmed: boolean;
  seenPhone: string;
  nameConfirmed: boolean;
  seenName: string;
  adExists: boolean | null;
  hasPhotos: boolean | null;
  phoneMatches: boolean | null;
  nameMatches: boolean | null;
  priceMatches: boolean | null;
  newPrice: string;
  templateSent: boolean | null;
  whatsappChecked: boolean;
  whatsappContactable?: boolean;
  ownerReplied?: boolean;
  confirmedParticular: boolean;
  visitsAllowed: boolean;
  notes: string;
  verifierObservations?: string;
  clickedAt: string;
  proofs: VerificationProofImage[];
}

export const idbSaveDraft = (listingId: string, draft: VerificationDraftData) =>
  idbPutMeta(`draft:${listingId}`, draft);

export const idbLoadDraft = (listingId: string) =>
  idbGetMeta<VerificationDraftData>(`draft:${listingId}`);

export async function idbDeleteDraft(listingId: string): Promise<boolean> {
  if (!listingId || !isIdbAvailable()) return false;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).delete(`draft:${listingId}`);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Error al borrar borrador.'));
    });
    return true;
  } catch (err) {
    console.error('[proofIdb] idbDeleteDraft failed:', err);
    return false;
  }
}

export interface StoredPrivateCertificateRecord {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  uploadedAt: string;
}

const PRIVATE_CERT_KEY = 'private_solvency_certificate_v1';

export const idbSavePrivateCertificate = (cert: StoredPrivateCertificateRecord) =>
  idbPutMeta(PRIVATE_CERT_KEY, cert);

export const idbLoadPrivateCertificate = () =>
  idbGetMeta<StoredPrivateCertificateRecord>(PRIVATE_CERT_KEY);

export async function idbDeletePrivateCertificate(): Promise<boolean> {
  if (!isIdbAvailable()) return false;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).delete(PRIVATE_CERT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error || new Error('Error al borrar el certificado privado.'));
    });
    return true;
  } catch (err) {
    console.error('[proofIdb] idbDeletePrivateCertificate failed:', err);
    return false;
  }
}

