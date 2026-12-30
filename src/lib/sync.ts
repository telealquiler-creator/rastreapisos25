import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { PropertyListing, SyncConfig } from '../types';
import { auth, db } from './firebase';
import {
  buildListingFingerprint,
  deduplicateListings,
  isValenciaProvinceListing,
  mergeSyncedListings,
  parseRastreaPisosCsv,
} from './csvParser';
import {
  splitGluedZoneParts,
  stripPhonesFromDescription,
} from './listingFilters';

const SYNC_CONFIG_KEY = 'rastreapisos_sync_config_v1';
const SYNC_CACHE_KEY = 'rastreapisos_sync_listings_v1';

export const DEFAULT_SOURCE_URL =
  'https://docs.google.com/spreadsheets/d/1USrRoYfmFv_Mhl00HHEkHP42nKSKtsmpm6KDtYx35JA/edit?usp=sharing';

export const DEFAULT_SYNC_CONFIG: SyncConfig = {
  sourceUrl: DEFAULT_SOURCE_URL,
  autoSyncEnabled: true,
  intervalMinutes: 2,
  lastSyncedAt: null,
  lastNewItemsAt: null,
  lastStatus: 'idle',
  lastError: null,
  lastTotalCount: 0,
  lastAddedCount: 0,
  lastDuplicatesRemoved: 0,
  mode: 'url',
};

export function loadSyncConfig(): SyncConfig {
  try {
    const raw = localStorage.getItem(SYNC_CONFIG_KEY);
    if (!raw) return { ...DEFAULT_SYNC_CONFIG };
    const parsed = JSON.parse(raw) as Partial<SyncConfig>;
    const rawUrl = typeof parsed.sourceUrl === 'string' ? parsed.sourceUrl.trim() : '';
    const rawMode =
      parsed.mode === 'url' || parsed.mode === 'file' ? parsed.mode : 'bundled';
    const rawAuto =
      typeof parsed.autoSyncEnabled === 'boolean'
        ? parsed.autoSyncEnabled
        : true;
    const shouldMigrateToDefaultUrl =
      !rawUrl && rawMode === 'bundled' && rawAuto !== false;

    return {
      sourceUrl: shouldMigrateToDefaultUrl ? DEFAULT_SOURCE_URL : rawUrl,
      autoSyncEnabled: rawAuto,
      intervalMinutes:
        typeof parsed.intervalMinutes === 'number' &&
        [2, 5, 15, 30, 60, 180, 360, 720, 1440].includes(parsed.intervalMinutes)
          ? parsed.intervalMinutes
          : DEFAULT_SYNC_CONFIG.intervalMinutes,
      lastSyncedAt:
        typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
      lastNewItemsAt:
        typeof parsed.lastNewItemsAt === 'string'
          ? parsed.lastNewItemsAt
          : null,
      lastStatus:
        parsed.lastStatus === 'ok' ||
        parsed.lastStatus === 'error' ||
        parsed.lastStatus === 'syncing'
          ? parsed.lastStatus
          : 'idle',
      lastError: typeof parsed.lastError === 'string' ? parsed.lastError : null,
      lastTotalCount:
        typeof parsed.lastTotalCount === 'number' ? parsed.lastTotalCount : 0,
      lastAddedCount:
        typeof parsed.lastAddedCount === 'number' ? parsed.lastAddedCount : 0,
      lastDuplicatesRemoved:
        typeof parsed.lastDuplicatesRemoved === 'number'
          ? parsed.lastDuplicatesRemoved
          : 0,
      mode: shouldMigrateToDefaultUrl ? 'url' : rawMode,
    };
  } catch {
    return { ...DEFAULT_SYNC_CONFIG };
  }
}

export function saveSyncConfig(config: SyncConfig): void {
  try {
    localStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadCachedSyncedListings(): PropertyListing[] | null {
  try {
    const raw = localStorage.getItem(SYNC_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return deduplicateListings(parsed as PropertyListing[]).unique
        .filter((item) => isValenciaProvinceListing(item))
        .map((item) => {
          const zone = splitGluedZoneParts(item.neighborhood, item.city);
          return {
            ...item,
            neighborhood: zone.neighborhood,
            city: zone.city,
            description: stripPhonesFromDescription(item.description),
          };
        });
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedSyncedListings(listings: PropertyListing[] | null): void {
  try {
    if (!listings) {
      localStorage.removeItem(SYNC_CACHE_KEY);
      return;
    }
    localStorage.setItem(SYNC_CACHE_KEY, JSON.stringify(listings));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function countNewListings(
  previous: PropertyListing[],
  next: PropertyListing[]
): number {
  const prevKeys = new Set(previous.map((p) => buildListingFingerprint(p)));
  let added = 0;
  for (const item of next) {
    if (!prevKeys.has(buildListingFingerprint(item))) {
      added += 1;
    }
  }
  return added;
}

export async function syncListingsFromUrl(
  url: string,
  currentListings: PropertyListing[]
): Promise<{
  listings: PropertyListing[];
  addedCount: number;
  removedCount: number;
  duplicatesRemoved: number;
  fetchedAt: string;
}> {
  const trimmed = url.trim();
  if (!trimmed.startsWith('https://')) {
    throw new Error('La URL del listado debe empezar por https://');
  }

  const response = await fetch('/api/sync-csv', {
    method: 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: trimmed }),
  });

  const payload = (await response.json()) as {
    ok?: boolean;
    csv?: string;
    rowHyperlinks?: Record<string, string>;
    fetchedAt?: string;
    error?: string;
  };

  if (!response.ok || !payload.ok || typeof payload.csv !== 'string') {
    throw new Error(
      payload.error || 'No se pudo descargar el listado desde esa URL.'
    );
  }

  const fetchedAt = payload.fetchedAt || new Date().toISOString();
  const parsed = parseRastreaPisosCsv(
    payload.csv,
    currentListings,
    payload.rowHyperlinks || {}
  );
  const merged = mergeSyncedListings(currentListings, parsed, fetchedAt, {
    removeMissing: true,
  });

  return {
    listings: merged.listings,
    addedCount: merged.addedCount,
    removedCount: merged.removedCount,
    duplicatesRemoved: merged.duplicatesRemoved,
    fetchedAt,
  };
}

export async function fetchSyncConfigFromFirestore(): Promise<SyncConfig | null> {
  try {
    const snap = await getDoc(doc(db, 'appSettings', 'sync'));
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    const mode =
      raw.mode === 'url' || raw.mode === 'file' ? raw.mode : 'bundled';
    const interval =
      typeof raw.intervalMinutes === 'number' &&
      [2, 5, 15, 30, 60, 180, 360, 720, 1440].includes(raw.intervalMinutes)
        ? raw.intervalMinutes
        : DEFAULT_SYNC_CONFIG.intervalMinutes;
    return {
      ...DEFAULT_SYNC_CONFIG,
      sourceUrl: typeof raw.sourceUrl === 'string' ? raw.sourceUrl : DEFAULT_SOURCE_URL,
      autoSyncEnabled: typeof raw.autoSyncEnabled === 'boolean' ? raw.autoSyncEnabled : true,
      intervalMinutes: interval,
      mode,
      lastSyncedAt: typeof raw.lastSyncedAt === 'string' ? raw.lastSyncedAt : null,
      lastNewItemsAt: typeof raw.lastNewItemsAt === 'string' ? raw.lastNewItemsAt : null,
      lastTotalCount: typeof raw.lastTotalCount === 'number' ? raw.lastTotalCount : 0,
      lastAddedCount: typeof raw.lastAddedCount === 'number' ? raw.lastAddedCount : 0,
      lastDuplicatesRemoved:
        typeof raw.lastDuplicatesRemoved === 'number' ? raw.lastDuplicatesRemoved : 0,
    };
  } catch {
    return null;
  }
}

export async function saveSyncConfigToFirestore(config: SyncConfig): Promise<void> {
  const current = auth.currentUser;
  if (!current || !current.emailVerified) return;
  try {
    await setDoc(doc(db, 'appSettings', 'sync'), {
      id: 'sync',
      sourceUrl: (config.sourceUrl || '').slice(0, 1000),
      autoSyncEnabled: Boolean(config.autoSyncEnabled),
      intervalMinutes: Number.isFinite(config.intervalMinutes)
        ? Math.max(2, Math.min(1440, Math.round(config.intervalMinutes)))
        : 2,
      mode: config.mode === 'url' || config.mode === 'file' ? config.mode : 'bundled',
      lastSyncedAt: (config.lastSyncedAt || '').slice(0, 40),
      lastNewItemsAt: (config.lastNewItemsAt || '').slice(0, 40),
      lastTotalCount: Number.isFinite(config.lastTotalCount) ? Math.max(0, Math.floor(config.lastTotalCount)) : 0,
      lastAddedCount: Number.isFinite(config.lastAddedCount) ? Math.max(0, Math.floor(config.lastAddedCount)) : 0,
      lastDuplicatesRemoved: Number.isFinite(config.lastDuplicatesRemoved)
        ? Math.max(0, Math.floor(config.lastDuplicatesRemoved))
        : 0,
      updatedByUid: current.uid,
      updatedAtServer: serverTimestamp(),
    });
  } catch (err) {
    console.warn('[sync] Firestore sync config save skipped:', err);
  }
}
