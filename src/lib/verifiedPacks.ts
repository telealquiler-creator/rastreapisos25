import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  ListingVerificationRecord,
  PropertyListing,
  VerifiedPack,
} from '../types';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const VERIFIED_PACKS_KEY = 'rastreapisos_verified_packs_v1';

function toLocalDateKey(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isVerifiedToday(
  verification: ListingVerificationRecord | undefined | null,
  now: Date = new Date()
): boolean {
  if (!verification || !verification.verifiedAt) return false;
  return toLocalDateKey(verification.verifiedAt) === toLocalDateKey(now);
}

export interface VerifiedListingEntry {
  listing: PropertyListing;
  verification: ListingVerificationRecord;
  isToday: boolean;
}

export function getVerifiedListingsList(
  listings: PropertyListing[],
  verifications: Record<string, ListingVerificationRecord>,
  opts?: {
    onlyToday?: boolean;
    onlyPublished?: boolean;
    provinceFilter?: string;
  }
): VerifiedListingEntry[] {
  const now = new Date();
  const listingById = new Map(listings.map((l) => [l.id, l]));
  const provinceNorm = (opts?.provinceFilter || '').trim().toLowerCase();

  const entries: VerifiedListingEntry[] = [];
  for (const v of Object.values(verifications)) {
    const listing = listingById.get(v.listingId);
    if (!listing) continue;
    const isToday = isVerifiedToday(v, now);
    if (opts?.onlyToday && !isToday) continue;
    if (opts?.onlyPublished && v.status !== 'publicado') continue;
    if (
      provinceNorm &&
      listing.province.trim().toLowerCase() !== provinceNorm &&
      listing.city.trim().toLowerCase() !== provinceNorm
    ) {
      continue;
    }
    entries.push({ listing, verification: v, isToday });
  }

  return entries.sort((a, b) => {
    if (a.isToday !== b.isToday) return a.isToday ? -1 : 1;
    return b.verification.verifiedAt.localeCompare(a.verification.verifiedAt);
  });
}

export function resolvePackListingIds(
  pack: VerifiedPack,
  listings: PropertyListing[],
  verifications: Record<string, ListingVerificationRecord>
): string[] {
  const existingIds = new Set(listings.map((l) => l.id));
  if (pack.mode === 'manual') {
    return Array.from(new Set(pack.listingIds)).filter((id) => existingIds.has(id));
  }
  const todayPublished = getVerifiedListingsList(listings, verifications, {
    onlyToday: true,
    onlyPublished: true,
    provinceFilter: pack.provinceFilter,
  });
  return todayPublished.slice(0, Math.max(1, pack.count)).map((e) => e.listing.id);
}

export function loadVerifiedPacks(): VerifiedPack[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(VERIFIED_PACKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is VerifiedPack =>
        Boolean(p) &&
        typeof p.id === 'string' &&
        typeof p.name === 'string' &&
        typeof p.price === 'number' &&
        Number.isFinite(p.price) &&
        p.price > 0 &&
        typeof p.count === 'number' &&
        Array.isArray(p.listingIds)
    );
  } catch {
    return [];
  }
}

export function saveVerifiedPacks(packs: VerifiedPack[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VERIFIED_PACKS_KEY, JSON.stringify(packs.slice(0, 100)));
  } catch {
    // ignore storage errors
  }
}


function sanitizePackId(raw: string): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned || `pack-${Date.now()}`;
}

export async function fetchVerifiedPacksFromFirestore(): Promise<VerifiedPack[]> {
  const path = 'verifiedPacks';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    if (snap.empty) return [];
    return snap.docs
      .map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          id: typeof raw.id === 'string' ? raw.id : d.id,
          name: typeof raw.name === 'string' ? raw.name : '',
          description: typeof raw.description === 'string' ? raw.description : '',
          price: typeof raw.price === 'number' && Number.isFinite(raw.price) ? raw.price : 0,
          count: typeof raw.count === 'number' ? raw.count : 1,
          listingIds: Array.isArray(raw.listingIds)
            ? raw.listingIds.filter((id): id is string => typeof id === 'string')
            : [],
          mode: raw.mode === 'manual' ? 'manual' : 'auto_today',
          provinceFilter:
            typeof raw.provinceFilter === 'string' ? raw.provinceFilter : undefined,
          active: Boolean(raw.active),
          createdAt: typeof raw.createdAtText === 'string' ? raw.createdAtText : '',
          updatedAt: typeof raw.updatedAtText === 'string' ? raw.updatedAtText : '',
        } as VerifiedPack;
      })
      .filter((p) => p.name && p.price > 0)
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  } catch (err) {
    console.warn('[verifiedPacks] Firestore read failed:', err);
    return [];
  }
}

export async function saveVerifiedPackToFirestore(pack: VerifiedPack): Promise<void> {
  const current = auth.currentUser;
  if (!current || !current.emailVerified) return;
  const cleanId = sanitizePackId(pack.id);
  const path = `verifiedPacks/${cleanId}`;
  try {
    await setDoc(doc(db, 'verifiedPacks', cleanId), {
      id: cleanId,
      name: (pack.name || '').slice(0, 140),
      description: (pack.description || '').slice(0, 600),
      price: Number.isFinite(pack.price) ? Math.max(0.5, Math.min(10000, pack.price)) : 1,
      count: Number.isFinite(pack.count) ? Math.max(1, Math.min(200, Math.round(pack.count))) : 1,
      listingIds: Array.isArray(pack.listingIds)
        ? pack.listingIds.filter((id): id is string => typeof id === 'string').slice(0, 100)
        : [],
      mode: pack.mode === 'manual' ? 'manual' : 'auto_today',
      provinceFilter: (pack.provinceFilter || '').slice(0, 80),
      active: Boolean(pack.active),
      createdByUid: current.uid,
      createdAtText: (pack.createdAt || new Date().toISOString()).slice(0, 40),
      updatedAtText: (pack.updatedAt || new Date().toISOString()).slice(0, 40),
      updatedAtServer: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteVerifiedPackFromFirestore(packId: string): Promise<void> {
  const current = auth.currentUser;
  if (!current || !current.emailVerified) return;
  const cleanId = sanitizePackId(packId);
  const path = `verifiedPacks/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'verifiedPacks', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
