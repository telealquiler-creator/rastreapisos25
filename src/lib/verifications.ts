import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  ListingVerificationRecord,
  PropertyListing,
  VerificationProofImage,
  VerificationProofKind,
  VerificationStatus,
  VerifierSession,
} from '../types';
import { auth, db, OperationType } from './firebase';
import {
  ListingOverridePatch,
  VerificationDraftData,
  idbDeleteDraft,
  idbDeleteProof,
  idbLoadAdClicks,
  idbLoadAllProofsByListing,
  idbLoadDraft,
  idbLoadListingOverrides,
  idbLoadProofsForListing,
  idbLoadSessions,
  idbLoadVerifications,
  idbSaveAdClicks,
  idbSaveDraft,
  idbSaveListingOverrides,
  idbSaveProofs,
  idbSaveSessions,
  idbSaveVerifications,
} from './proofIdb';

export type { ListingOverridePatch, VerificationDraftData };
export const saveVerificationDraft = idbSaveDraft;
export const loadVerificationDraft = idbLoadDraft;
export const deleteVerificationDraft = idbDeleteDraft;

const SESSIONS_KEY = 'rastreapisos_verifier_sessions_v1';
const VERIFICATIONS_KEY = 'rastreapisos_listing_verifications_v1';
const PROOFS_KEY = 'rastreapisos_verification_proofs_v1';
const CLICK_LOG_KEY = 'rastreapisos_verifier_ad_clicks_v1';
const OVERRIDES_KEY = 'rastreapisos_listing_overrides_v1';

const MAX_PROOF_DATA_URL_LEN = 420_000; // ~315KB binary JPEG — safely inside Firestore 1MB limit
const MAX_PDF_DATA_URL_LEN = 880_000; // ~660KB binary PDF — safely inside Firestore 1MB limit
const MAX_PDF_LOCAL_BYTES = 8 * 1024 * 1024; // 8 MB max locally in IndexedDB
const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;

export type CloudSyncBlockReason =
  | 'signed_out'
  | 'email_unverified'
  | 'permission_denied'
  | 'offline'
  | 'error';

export interface CloudWriteResult {
  ok: boolean;
  reason?: CloudSyncBlockReason;
  message?: string;
}

function logFirestoreIssue(
  error: unknown,
  operationType: OperationType,
  path: string | null
): CloudWriteResult {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: string }).code)
      : '';
  const errInfo = {
    error: rawMessage,
    code,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));

  const lower = rawMessage.toLowerCase();
  if (
    code === 'permission-denied' ||
    lower.includes('missing or insufficient permissions') ||
    lower.includes('permission_denied')
  ) {
    return {
      ok: false,
      reason: 'permission_denied',
      message:
        'Tu cuenta no tiene permisos de verificador/admin en Firestore todavía (sí se ha guardado en este navegador).',
    };
  }
  if (code === 'unavailable' || lower.includes('offline')) {
    return {
      ok: false,
      reason: 'offline',
      message: 'Sin conexión a la nube. Guardado en este navegador (IndexedDB).',
    };
  }
  return {
    ok: false,
    reason: 'error',
    message: `No se pudo sincronizar en la nube (${code || rawMessage.slice(0, 80)}). Guardado en este navegador.`,
  };
}

export function getCloudSyncStatus(): CloudWriteResult {
  const current = auth.currentUser;
  if (!current) {
    return {
      ok: false,
      reason: 'signed_out',
      message: 'Sesión local (no conectada a Firebase). Todo se guarda en este navegador (IndexedDB).',
    };
  }
  if (!current.emailVerified) {
    return {
      ok: false,
      reason: 'email_unverified',
      message:
        'Tu correo aún no está verificado en Firebase. Todo se guarda en este navegador (IndexedDB), pero para subir a la nube verifica tu correo o entra con Google.',
    };
  }
  return { ok: true };
}

function sanitizeDocId(raw: string, prefix = 'v'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (cleaned && VALID_ID_RE.test(cleaned)) return cleaned;
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function isVerifiedCloudSession(): boolean {
  return getCloudSyncStatus().ok;
}

export function formatExactTimestampEs(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatShortTimestampEs(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDurationMs(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '< 1 min';
  const totalMinutes = Math.floor(ms / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours <= 0 && mins <= 0) return '< 1 min';
  if (hours <= 0) return `${mins} min`;
  return `${hours} h ${String(mins).padStart(2, '0')} min`;
}

export function formatStopwatchMs(ms?: number): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return '—';
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getSessionDurationMs(session: VerifierSession, nowMs = Date.now()): number {
  const start = new Date(session.startedAt).getTime();
  if (Number.isNaN(start)) return 0;
  const end = session.endedAt ? new Date(session.endedAt).getTime() : nowMs;
  if (Number.isNaN(end) || end <= start) return 0;
  return end - start;
}

export function maskPhoneForBadge(phone: string): string {
  const trimmed = (phone || '').trim();
  if (!trimmed) return '';
  if (trimmed.toLowerCase().includes('x')) return trimmed;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 6) return '***';
  const local = digits.startsWith('34') && digits.length === 11 ? digits.slice(2) : digits;
  return `${local.slice(0, 3)} *** ${local.slice(-2)}`;
}

export function extractPortalRefFromUrl(
  rawUrl?: string,
  fallbackRef?: number
): string {
  const url = (rawUrl || '').trim();
  if (url) {
    const idealista = url.match(/\/inmueble\/(\d{5,14})/i);
    if (idealista) return `ID-${idealista[1]}`;
    const fotocasa = url.match(/\/(\d{7,14})\/d(?:\b|\/|\?)/i);
    if (fotocasa) return `FC-${fotocasa[1]}`;
    const milanuncios = url.match(/-(\d{6,14})\.htm/i);
    if (milanuncios) return `MA-${milanuncios[1]}`;
    const pisos = url.match(/-(\d{6,14})_\d+/i);
    if (pisos) return `PC-${pisos[1]}`;
    const habitaclia = url.match(/-i(\d{5,14})\.htm/i);
    if (habitaclia) return `HB-${habitaclia[1]}`;
    const generic = url.match(/(?:\/|-|=)(\d{6,14})(?:\/|\?|$|\.htm)/);
    if (generic) return generic[1];
  }
  return fallbackRef ? String(fallbackRef) : '';
}

export function inferPortalName(listing: PropertyListing): string {
  if (listing.portal && listing.portal.trim()) return listing.portal.trim();
  const url = (listing.listingUrl || '').toLowerCase();
  if (url.includes('idealista')) return 'Idealista';
  if (url.includes('fotocasa')) return 'Fotocasa';
  if (url.includes('milanuncios')) return 'Milanuncios';
  if (url.includes('habitaclia')) return 'Habitaclia';
  if (url.includes('pisos.com')) return 'Pisos.com';
  if (url.includes('yaencontre')) return 'Yaencontre';
  if (url.includes('badi')) return 'Badi';
  return 'Portal externo';
}

/**
 * Compresses an uploaded/pasted screenshot into a readable JPEG data URL
 * guaranteed to fit comfortably inside a Firestore document (< 420 KB).
 */
export async function compressScreenshotFile(file: File): Promise<{
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
}> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona o pega un archivo de imagen válido (PNG, JPG o WebP).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('La imagen es demasiado grande (máximo 15 MB antes de optimizar).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('El archivo no contiene una imagen válida.'));
    el.src = rawDataUrl;
  });

  const attempts = [
    { maxW: 1400, quality: 0.78 },
    { maxW: 1280, quality: 0.7 },
    { maxW: 1100, quality: 0.62 },
    { maxW: 960, quality: 0.54 },
    { maxW: 820, quality: 0.45 },
  ];

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Tu navegador no permite optimizar la captura.');
  }

  let bestUrl = '';
  let bestW = img.naturalWidth || img.width;
  let bestH = img.naturalHeight || img.height;

  for (const step of attempts) {
    const origW = img.naturalWidth || img.width || 1;
    const origH = img.naturalHeight || img.height || 1;
    const scale = origW > step.maxW ? step.maxW / origW : 1;
    const w = Math.max(1, Math.round(origW * scale));
    const h = Math.max(1, Math.round(origH * scale));
    canvas.width = w;
    canvas.height = h;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const candidate = canvas.toDataURL('image/jpeg', step.quality);
    bestUrl = candidate;
    bestW = w;
    bestH = h;
    if (candidate.length <= MAX_PROOF_DATA_URL_LEN) {
      break;
    }
  }

  if (bestUrl.length > MAX_PROOF_DATA_URL_LEN) {
    throw new Error(
      'La captura ocupa demasiado incluso tras comprimirla. Recórtala ligeramente e inténtalo de nuevo.'
    );
  }

  const sizeBytes = Math.round((bestUrl.length * 3) / 4);
  return {
    dataUrl: bestUrl,
    width: bestW,
    height: bestH,
    sizeBytes,
  };
}

export function isPdfFile(file: File): boolean {
  return (
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf')
  );
}

export function isPdfProofDataUrl(dataUrl?: string): boolean {
  return typeof dataUrl === 'string' && dataUrl.startsWith('data:application/pdf');
}

export async function readPdfProofFile(file: File): Promise<{
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  fileName: string;
  exceedsCloudLimit: boolean;
}> {
  if (!isPdfFile(file)) {
    throw new Error('Selecciona un archivo PDF válido (.pdf).');
  }
  if (file.size <= 0) {
    throw new Error('El archivo PDF está vacío.');
  }
  if (file.size > MAX_PDF_LOCAL_BYTES) {
    throw new Error('El PDF es demasiado grande (máximo 8 MB).');
  }

  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  const headerText = String.fromCharCode(...head);
  if (headerText !== '%PDF-') {
    throw new Error('El archivo seleccionado no es un PDF válido.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const value = String(reader.result || '');
      // Normalize generic MIME prefix when browser omits application/pdf
      if (value.startsWith('data:application/octet-stream;base64,')) {
        resolve(
          value.replace(
            'data:application/octet-stream;base64,',
            'data:application/pdf;base64,'
          )
        );
      } else {
        resolve(value);
      }
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo PDF.'));
    reader.readAsDataURL(file);
  });

  if (!isPdfProofDataUrl(rawDataUrl)) {
    throw new Error('No se pudo codificar el archivo PDF correctamente.');
  }

  return {
    dataUrl: rawDataUrl,
    width: 1,
    height: 1,
    sizeBytes: file.size,
    fileName: file.name,
    exceedsCloudLimit: rawDataUrl.length > MAX_PDF_DATA_URL_LEN,
  };
}

export function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx < 0) return null;
    const header = dataUrl.slice(0, commaIdx);
    const mimeMatch = header.match(/^data:([^;,]+)/i);
    const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
    const b64 = dataUrl.slice(commaIdx + 1);
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

// ─── LocalStorage + IndexedDB Dual Persistence ───────────────────────────

export function loadVerifierSessions(): VerifierSession[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveVerifierSessions(sessions: VerifierSession[]): void {
  if (typeof window === 'undefined') return;
  const trimmed = sessions.slice(0, 300);
  try {
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(trimmed));
  } catch (err) {
    console.warn('[verifications] localStorage full saving sessions, relying on IndexedDB:', err);
  }
  void idbSaveSessions(trimmed);
}

export function loadListingVerifications(): Record<string, ListingVerificationRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(VERIFICATIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveListingVerifications(
  map: Record<string, ListingVerificationRecord>
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VERIFICATIONS_KEY, JSON.stringify(map));
  } catch (err) {
    console.warn('[verifications] localStorage full saving verifications, relying on IndexedDB:', err);
  }
  void idbSaveVerifications(map);
}

export function loadLocalVerificationProofs(): Record<string, VerificationProofImage[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PROOFS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * Persists screenshots into IndexedDB (hundreds of MB capacity) so they never
 * overflow localStorage's 5 MB quota and vanish silently on reload/restart.
 */
export async function persistProofsLocally(
  proofs: VerificationProofImage[]
): Promise<boolean> {
  if (!proofs.length) return true;
  return idbSaveProofs(proofs);
}

export async function deleteProofLocally(proofId: string): Promise<boolean> {
  return idbDeleteProof(proofId);
}

export async function hydrateAllVerifierDataFromIdb(): Promise<{
  proofsByListing: Record<string, VerificationProofImage[]>;
  verifications: Record<string, ListingVerificationRecord> | null;
  sessions: VerifierSession[] | null;
  adClicks: Record<string, string> | null;
  overrides: Record<string, ListingOverridePatch> | null;
}> {
  // 1) Migrate any legacy base64 proofs still in localStorage into IndexedDB
  const legacyProofsMap = loadLocalVerificationProofs();
  const legacyFlat: VerificationProofImage[] = [];
  for (const arr of Object.values(legacyProofsMap)) {
    if (Array.isArray(arr)) {
      for (const p of arr) {
        if (p && p.id && p.listingId && p.dataUrl) legacyFlat.push(p);
      }
    }
  }
  if (legacyFlat.length > 0) {
    const migrated = await idbSaveProofs(legacyFlat);
    if (migrated && typeof window !== 'undefined') {
      try {
        // Free up MBs of localStorage quota ONLY after IndexedDB confirms safe persistence
        window.localStorage.removeItem(PROOFS_KEY);
      } catch {
        // ignore
      }
    }
  }

  // 2) Load everything from IndexedDB
  const [proofsByListing, verifications, sessions, adClicks, overrides] =
    await Promise.all([
      idbLoadAllProofsByListing(),
      idbLoadVerifications(),
      idbLoadSessions(),
      idbLoadAdClicks(),
      idbLoadListingOverrides(),
    ]);

  // 3) If IndexedDB has no proofs yet but legacy localStorage had some (e.g. failed migration), keep them visible
  const mergedProofs: Record<string, VerificationProofImage[]> = { ...proofsByListing };
  if (legacyFlat.length > 0 && Object.keys(mergedProofs).length === 0) {
    for (const [lid, arr] of Object.entries(legacyProofsMap)) {
      mergedProofs[lid] = arr;
    }
  }

  return { proofsByListing: mergedProofs, verifications, sessions, adClicks, overrides };
}

export async function loadProofsForListingFromIdb(
  listingId: string
): Promise<VerificationProofImage[]> {
  return idbLoadProofsForListing(listingId);
}

/**
 * Legacy synchronous wrapper kept for compatibility; writes strictly to IndexedDB
 * (no longer stuffs megabytes of base64 JPEG data into localStorage!).
 */
export function saveLocalVerificationProofs(
  map: Record<string, VerificationProofImage[]>
): void {
  const flat: VerificationProofImage[] = [];
  for (const arr of Object.values(map)) {
    if (Array.isArray(arr)) flat.push(...arr);
  }
  if (flat.length > 0) {
    void idbSaveProofs(flat);
  }
}

export function loadAdClickTimestamps(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CLICK_LOG_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveAdClickTimestamp(listingId: string, iso: string): Record<string, string> {
  const prev = loadAdClickTimestamps();
  const next = { ...prev, [listingId]: iso };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CLICK_LOG_KEY, JSON.stringify(next));
    } catch (err) {
      console.warn('[verifications] localStorage full saving adClick, relying on IndexedDB:', err);
    }
  }
  void idbSaveAdClicks(next);
  return next;
}

export function saveAllAdClickTimestamps(next: Record<string, string>): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CLICK_LOG_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  void idbSaveAdClicks(next);
}

// ─── Persistent Listing Overrides (Never overwritten by CSV auto-sync) ───

export function loadListingOverrides(): Record<string, ListingOverridePatch> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveAllListingOverrides(
  overrides: Record<string, ListingOverridePatch>
): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(OVERRIDES_KEY, JSON.stringify(overrides));
    } catch (err) {
      console.warn('[verifications] localStorage full saving listing overrides, relying on IndexedDB:', err);
    }
  }
  void idbSaveListingOverrides(overrides);
}

export function applyListingOverrides(
  listings: PropertyListing[],
  overrides: Record<string, ListingOverridePatch>
): PropertyListing[] {
  const keys = Object.keys(overrides);
  if (keys.length === 0) return listings;
  return listings.map((item) => {
    const patch = overrides[item.id];
    if (!patch) return item;
    return {
      ...item,
      ...patch,
    };
  });
}

// ─── Firestore Sync (Hardened Schema + Explicit Error Reporting) ────────

export async function saveVerifierSessionToFirestore(
  session: VerifierSession
): Promise<CloudWriteResult> {
  const status = getCloudSyncStatus();
  if (!status.ok) return status;
  const cleanId = sanitizeDocId(session.id, 'vs');
  const path = `verifierSessions/${cleanId}`;
  try {
    await setDoc(doc(db, 'verifierSessions', cleanId), {
      id: cleanId,
      verifierUid: session.verifierUid.slice(0, 128),
      verifierName: (session.verifierName || 'Verificador').slice(0, 120),
      verifierEmail: (session.verifierEmail || '').slice(0, 200),
      startedAt: session.startedAt.slice(0, 40),
      endedAt: session.endedAt ? session.endedAt.slice(0, 40) : '',
      status: session.status === 'finalizada' ? 'finalizada' : 'activa',
      adsOpenedCount: Math.max(0, Math.min(100000, Math.floor(session.adsOpenedCount || 0))),
      adsVerifiedCount: Math.max(0, Math.min(100000, Math.floor(session.adsVerifiedCount || 0))),
      openedListingIds: (session.openedListingIds || []).slice(0, 500),
      notes: (session.notes || '').slice(0, 500),
      updatedAtServer: serverTimestamp(),
    });
    return { ok: true };
  } catch (error) {
    return logFirestoreIssue(error, OperationType.WRITE, path);
  }
}

export async function fetchVerifierSessionsFromFirestore(
  isAdmin: boolean,
  uid: string
): Promise<VerifierSession[]> {
  if (!isVerifiedCloudSession()) return [];
  const path = 'verifierSessions';
  try {
    const colRef = collection(db, path);
    const q = isAdmin
      ? query(colRef, limit(300))
      : query(colRef, where('verifierUid', '==', uid), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          id: typeof raw.id === 'string' ? raw.id : d.id,
          verifierUid: typeof raw.verifierUid === 'string' ? raw.verifierUid : '',
          verifierName:
            typeof raw.verifierName === 'string' ? raw.verifierName : 'Verificador',
          verifierEmail:
            typeof raw.verifierEmail === 'string' ? raw.verifierEmail : '',
          startedAt:
            typeof raw.startedAt === 'string'
              ? raw.startedAt
              : new Date().toISOString(),
          endedAt:
            typeof raw.endedAt === 'string' && raw.endedAt
              ? raw.endedAt
              : undefined,
          status: raw.status === 'finalizada' ? 'finalizada' : 'activa',
          adsOpenedCount:
            typeof raw.adsOpenedCount === 'number' ? raw.adsOpenedCount : 0,
          adsVerifiedCount:
            typeof raw.adsVerifiedCount === 'number' ? raw.adsVerifiedCount : 0,
          openedListingIds: Array.isArray(raw.openedListingIds)
            ? (raw.openedListingIds as string[])
            : [],
          notes: typeof raw.notes === 'string' ? raw.notes : undefined,
        } as VerifierSession;
      })
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  } catch (error) {
    logFirestoreIssue(error, OperationType.LIST, path);
    return [];
  }
}

export async function saveListingVerificationToFirestore(
  record: ListingVerificationRecord
): Promise<CloudWriteResult> {
  const status = getCloudSyncStatus();
  if (!status.ok) return status;
  const cleanId = sanitizeDocId(record.listingId, 'lv');
  const path = `listingVerifications/${cleanId}`;
  try {
    const payload: Record<string, unknown> = {
      id: cleanId,
      listingId: cleanId,
      rastreaReference: (record.rastreaReference || '').slice(0, 60),
      portal: (record.portal || '').slice(0, 80),
      portalRef: (record.portalRef || '').slice(0, 80),
      checkedUrl: (record.checkedUrl || '').slice(0, 500),
      status: record.status,
      verifierUid: record.verifierUid.slice(0, 128),
      verifierName: (record.verifierName || 'Verificador').slice(0, 120),
      sessionId: (record.sessionId || '').slice(0, 128),
      sessionStartedAt: (record.sessionStartedAt || '').slice(0, 40),
      clickedAdAt: (record.clickedAdAt || '').slice(0, 40),
      verifiedAt: (record.verifiedAt || '').slice(0, 40),
      phoneConfirmed: Boolean(record.phoneConfirmed),
      seenPhoneMasked: (record.seenPhoneMasked || '').slice(0, 40),
      advertiserNameConfirmed: Boolean(record.advertiserNameConfirmed),
      seenAdvertiserName: (record.seenAdvertiserName || '').slice(0, 120),
      hasDateTimeVisible: Boolean(record.hasDateTimeVisible),
      hasUrlVisible: Boolean(record.hasUrlVisible),
      hasContactVisible: Boolean(record.hasContactVisible),
      whatsappChecked: Boolean(record.whatsappChecked),
      confirmedParticular: Boolean(record.confirmedParticular),
      visitsAllowed: Boolean(record.visitsAllowed),
      proofCount: Math.max(0, Math.min(20, Math.floor(record.proofCount || 0))),
      proofIds: (record.proofIds || []).slice(0, 20),
      notes: (record.notes || '').slice(0, 1000),
      updatedAtServer: serverTimestamp(),
    };
    if (typeof record.whatsappContactable === 'boolean') {
      payload.whatsappContactable = record.whatsappContactable;
    }
    if (typeof record.ownerReplied === 'boolean') {
      payload.ownerReplied = record.ownerReplied;
    }
    if (typeof record.verifierObservations === 'string') {
      payload.verifierObservations = record.verifierObservations.trim().slice(0, 1000);
    }
    if (typeof record.adExists === 'boolean') payload.adExists = record.adExists;
    if (typeof record.hasPhotos === 'boolean') payload.hasPhotos = record.hasPhotos;
    if (typeof record.photosCount === 'number' && Number.isFinite(record.photosCount)) {
      payload.photosCount = Math.max(0, Math.min(50, Math.floor(record.photosCount)));
    }
    if (typeof record.phoneMatchesListing === 'boolean') {
      payload.phoneMatchesListing = record.phoneMatchesListing;
    }
    if (typeof record.advertiserNameMatchesListing === 'boolean') {
      payload.advertiserNameMatchesListing = record.advertiserNameMatchesListing;
    }
    if (typeof record.priceMatchesListing === 'boolean') {
      payload.priceMatchesListing = record.priceMatchesListing;
    }
    if (
      typeof record.listingPriceAtCheck === 'number' &&
      Number.isFinite(record.listingPriceAtCheck)
    ) {
      payload.listingPriceAtCheck = Math.max(0, Math.min(100000, record.listingPriceAtCheck));
    }
    if (typeof record.newPriceSeen === 'number' && Number.isFinite(record.newPriceSeen)) {
      payload.newPriceSeen = Math.max(0, Math.min(100000, record.newPriceSeen));
    }
    if (typeof record.templateSent === 'boolean') {
      payload.templateSent = record.templateSent;
    }
    if (typeof record.verificationStartedAt === 'string' && record.verificationStartedAt) {
      payload.verificationStartedAt = record.verificationStartedAt.slice(0, 40);
    }
    if (
      typeof record.verificationDurationMs === 'number' &&
      Number.isFinite(record.verificationDurationMs) &&
      record.verificationDurationMs >= 0
    ) {
      payload.verificationDurationMs = Math.min(
        86_400_000 * 7,
        Math.round(record.verificationDurationMs)
      );
    }
    await setDoc(doc(db, 'listingVerifications', cleanId), payload);
    return { ok: true };
  } catch (error) {
    return logFirestoreIssue(error, OperationType.WRITE, path);
  }
}

export async function fetchAllVerificationsFromFirestore(): Promise<
  Record<string, ListingVerificationRecord>
> {
  const path = 'listingVerifications';
  try {
    const snap = await getDocs(query(collection(db, path), limit(500)));
    const out: Record<string, ListingVerificationRecord> = {};
    for (const d of snap.docs) {
      const raw = d.data() as Record<string, unknown>;
      const listingId =
        typeof raw.listingId === 'string' && raw.listingId ? raw.listingId : d.id;
      out[listingId] = {
        id: typeof raw.id === 'string' ? raw.id : d.id,
        listingId,
        rastreaReference:
          typeof raw.rastreaReference === 'string' ? raw.rastreaReference : '',
        portal: typeof raw.portal === 'string' ? raw.portal : '',
        portalRef: typeof raw.portalRef === 'string' ? raw.portalRef : '',
        checkedUrl: typeof raw.checkedUrl === 'string' ? raw.checkedUrl : '',
        status: (raw.status as VerificationStatus) || 'publicado',
        verifierUid: typeof raw.verifierUid === 'string' ? raw.verifierUid : '',
        verifierName:
          typeof raw.verifierName === 'string' ? raw.verifierName : 'Verificador',
        sessionId: typeof raw.sessionId === 'string' ? raw.sessionId : '',
        sessionStartedAt:
          typeof raw.sessionStartedAt === 'string' ? raw.sessionStartedAt : '',
        clickedAdAt: typeof raw.clickedAdAt === 'string' ? raw.clickedAdAt : '',
        verificationStartedAt:
          typeof raw.verificationStartedAt === 'string'
            ? raw.verificationStartedAt
            : undefined,
        verificationDurationMs:
          typeof raw.verificationDurationMs === 'number' &&
          Number.isFinite(raw.verificationDurationMs)
            ? raw.verificationDurationMs
            : undefined,
        verifiedAt: typeof raw.verifiedAt === 'string' ? raw.verifiedAt : '',
        phoneConfirmed: Boolean(raw.phoneConfirmed),
        seenPhoneMasked:
          typeof raw.seenPhoneMasked === 'string' ? raw.seenPhoneMasked : '',
        advertiserNameConfirmed: Boolean(raw.advertiserNameConfirmed),
        seenAdvertiserName:
          typeof raw.seenAdvertiserName === 'string'
            ? raw.seenAdvertiserName
            : '',
        hasDateTimeVisible: Boolean(raw.hasDateTimeVisible),
        hasUrlVisible: Boolean(raw.hasUrlVisible),
        hasContactVisible: Boolean(raw.hasContactVisible),
        whatsappChecked: Boolean(raw.whatsappChecked),
        whatsappContactable:
          typeof raw.whatsappContactable === 'boolean'
            ? raw.whatsappContactable
            : undefined,
        ownerReplied:
          typeof raw.ownerReplied === 'boolean' ? raw.ownerReplied : undefined,
        confirmedParticular: Boolean(raw.confirmedParticular),
        visitsAllowed: Boolean(raw.visitsAllowed),
        adExists: typeof raw.adExists === 'boolean' ? raw.adExists : undefined,
        hasPhotos: typeof raw.hasPhotos === 'boolean' ? raw.hasPhotos : undefined,
        photosCount:
          typeof raw.photosCount === 'number' ? raw.photosCount : undefined,
        phoneMatchesListing:
          typeof raw.phoneMatchesListing === 'boolean'
            ? raw.phoneMatchesListing
            : undefined,
        advertiserNameMatchesListing:
          typeof raw.advertiserNameMatchesListing === 'boolean'
            ? raw.advertiserNameMatchesListing
            : undefined,
        priceMatchesListing:
          typeof raw.priceMatchesListing === 'boolean'
            ? raw.priceMatchesListing
            : undefined,
        listingPriceAtCheck:
          typeof raw.listingPriceAtCheck === 'number'
            ? raw.listingPriceAtCheck
            : undefined,
        newPriceSeen:
          typeof raw.newPriceSeen === 'number' ? raw.newPriceSeen : undefined,
        templateSent:
          typeof raw.templateSent === 'boolean' ? raw.templateSent : undefined,
        proofCount: typeof raw.proofCount === 'number' ? raw.proofCount : 0,
        proofIds: Array.isArray(raw.proofIds) ? (raw.proofIds as string[]) : [],
        notes: typeof raw.notes === 'string' ? raw.notes : '',
        verifierObservations:
          typeof raw.verifierObservations === 'string'
            ? raw.verifierObservations
            : undefined,
        source: 'cloud',
      };
    }
    return out;
  } catch (error) {
    logFirestoreIssue(error, OperationType.LIST, path);
    return {};
  }
}

export async function saveVerificationProofToFirestore(
  proof: VerificationProofImage
): Promise<CloudWriteResult> {
  const status = getCloudSyncStatus();
  if (!status.ok) return status;
  const isPdf = isPdfProofDataUrl(proof.dataUrl);
  const maxLen = isPdf ? MAX_PDF_DATA_URL_LEN : MAX_PROOF_DATA_URL_LEN;
  if (proof.dataUrl.length > maxLen) {
    return {
      ok: false,
      reason: 'error',
      message: isPdf
        ? 'El PDF supera los ~650 KB del límite en la nube (Firestore). Se conserva completo en este navegador.'
        : 'La captura supera el límite de tamaño para la nube. Se conserva en este navegador.',
    };
  }
  const cleanId = sanitizeDocId(proof.id, 'vp');
  const cleanListingId = sanitizeDocId(proof.listingId, 'lv');
  const path = `listingVerificationProofs/${cleanId}`;
  try {
    await setDoc(doc(db, 'listingVerificationProofs', cleanId), {
      id: cleanId,
      listingId: cleanListingId,
      verificationId: sanitizeDocId(proof.verificationId || cleanListingId, 'lv'),
      verifierUid: proof.verifierUid.slice(0, 128),
      kind: proof.kind,
      caption: (proof.caption || '').slice(0, 200),
      dataUrl: proof.dataUrl,
      seenPhone: (proof.seenPhone || '').slice(0, 40),
      width: Math.max(1, Math.min(10000, Math.round(proof.width || 1))),
      height: Math.max(1, Math.min(10000, Math.round(proof.height || 1))),
      sizeBytes: Math.max(0, Math.min(1_000_000, Math.round(proof.sizeBytes || 0))),
      uploadedAt: (proof.uploadedAt || new Date().toISOString()).slice(0, 40),
      createdAtServer: serverTimestamp(),
    });
    return { ok: true };
  } catch (error) {
    return logFirestoreIssue(error, OperationType.WRITE, path);
  }
}

export async function fetchProofsForListingFromFirestore(
  listingId: string
): Promise<VerificationProofImage[]> {
  if (!isVerifiedCloudSession()) return [];
  const cleanListingId = sanitizeDocId(listingId, 'lv');
  const path = 'listingVerificationProofs';
  try {
    const snap = await getDocs(
      query(
        collection(db, path),
        where('listingId', '==', cleanListingId),
        limit(20)
      )
    );
    return snap.docs
      .map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          id: typeof raw.id === 'string' ? raw.id : d.id,
          listingId:
            typeof raw.listingId === 'string' ? raw.listingId : cleanListingId,
          verificationId:
            typeof raw.verificationId === 'string'
              ? raw.verificationId
              : cleanListingId,
          verifierUid:
            typeof raw.verifierUid === 'string' ? raw.verifierUid : '',
          kind: (raw.kind as VerificationProofKind) || 'completa',
          caption: typeof raw.caption === 'string' ? raw.caption : '',
          dataUrl: typeof raw.dataUrl === 'string' ? raw.dataUrl : '',
          seenPhone:
            typeof raw.seenPhone === 'string' ? raw.seenPhone : undefined,
          width: typeof raw.width === 'number' ? raw.width : 0,
          height: typeof raw.height === 'number' ? raw.height : 0,
          sizeBytes: typeof raw.sizeBytes === 'number' ? raw.sizeBytes : 0,
          uploadedAt:
            typeof raw.uploadedAt === 'string'
              ? raw.uploadedAt
              : new Date().toISOString(),
        } as VerificationProofImage;
      })
      .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  } catch (error) {
    logFirestoreIssue(error, OperationType.LIST, path);
    return [];
  }
}

export async function deleteVerificationProofFromFirestore(
  proofId: string
): Promise<CloudWriteResult> {
  const status = getCloudSyncStatus();
  if (!status.ok) return status;
  const cleanId = sanitizeDocId(proofId, 'vp');
  const path = `listingVerificationProofs/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'listingVerificationProofs', cleanId));
    return { ok: true };
  } catch (error) {
    return logFirestoreIssue(error, OperationType.DELETE, path);
  }
}

export async function saveListingOverrideToFirestore(
  listingId: string,
  patch: ListingOverridePatch,
  verifierUid: string
): Promise<CloudWriteResult> {
  const status = getCloudSyncStatus();
  if (!status.ok) return status;
  const cleanId = sanitizeDocId(listingId, 'lv');
  const path = `listingOverrides/${cleanId}`;
  try {
    const payload: Record<string, unknown> = {
      id: cleanId,
      listingId: cleanId,
      verifierUid: verifierUid.slice(0, 128),
      updatedAt: (patch.updatedAt || new Date().toISOString()).slice(0, 40),
      updatedAtServer: serverTimestamp(),
    };
    if (typeof patch.phoneFull === 'string') {
      payload.phoneFull = patch.phoneFull.slice(0, 40);
    }
    if (typeof patch.phoneMasked === 'string') {
      payload.phoneMasked = patch.phoneMasked.slice(0, 40);
    }
    if (typeof patch.advertiserName === 'string') {
      payload.advertiserName = patch.advertiserName.slice(0, 120);
    }
    if (typeof patch.price === 'number' && Number.isFinite(patch.price)) {
      payload.price = Math.max(0, Math.min(1000000, patch.price));
    }
    if (typeof patch.previousPrice === 'number' && Number.isFinite(patch.previousPrice)) {
      payload.previousPrice = Math.max(0, Math.min(1000000, patch.previousPrice));
    }
    if (typeof patch.listingUrl === 'string') {
      payload.listingUrl = patch.listingUrl.slice(0, 500);
    }
    await setDoc(doc(db, 'listingOverrides', cleanId), payload);
    return { ok: true };
  } catch (error) {
    return logFirestoreIssue(error, OperationType.WRITE, path);
  }
}

export async function fetchListingOverridesFromFirestore(): Promise<
  Record<string, ListingOverridePatch>
> {
  if (!isVerifiedCloudSession()) return {};
  const path = 'listingOverrides';
  try {
    const snap = await getDocs(query(collection(db, path), limit(500)));
    const out: Record<string, ListingOverridePatch> = {};
    for (const d of snap.docs) {
      const raw = d.data() as Record<string, unknown>;
      const lid = typeof raw.listingId === 'string' && raw.listingId ? raw.listingId : d.id;
      const patch: ListingOverridePatch = {};
      if (typeof raw.phoneFull === 'string' && raw.phoneFull) patch.phoneFull = raw.phoneFull;
      if (typeof raw.phoneMasked === 'string' && raw.phoneMasked) {
        patch.phoneMasked = raw.phoneMasked;
      }
      if (typeof raw.advertiserName === 'string' && raw.advertiserName) {
        patch.advertiserName = raw.advertiserName;
      }
      if (typeof raw.price === 'number' && Number.isFinite(raw.price)) patch.price = raw.price;
      if (typeof raw.previousPrice === 'number' && Number.isFinite(raw.previousPrice)) {
        patch.previousPrice = raw.previousPrice;
      }
      if (typeof raw.listingUrl === 'string' && raw.listingUrl) patch.listingUrl = raw.listingUrl;
      if (typeof raw.updatedAt === 'string' && raw.updatedAt) patch.updatedAt = raw.updatedAt;
      if (Object.keys(patch).length > 0) out[lid] = patch;
    }
    return out;
  } catch (error) {
    logFirestoreIssue(error, OperationType.LIST, path);
    return {};
  }
}

export interface VerifierSummaryStats {
  sessionsCount: number;
  activeSession: VerifierSession | null;
  totalDurationMs: number;
  totalAdsOpened: number;
  totalVerified: number;
  publishedCount: number;
  unavailableCount: number;
  noContactCount: number;
  doubtfulCount: number;
  totalProofs: number;
  lastVerifiedAt: string;
}

export function computeVerifierStats(
  verifierUid: string,
  sessions: VerifierSession[],
  verifications: ListingVerificationRecord[]
): VerifierSummaryStats {
  const mySessions = sessions.filter((s) => s.verifierUid === verifierUid);
  const myVerifs = verifications.filter((v) => v.verifierUid === verifierUid);
  const activeSession = mySessions.find((s) => s.status === 'activa') || null;
  const totalDurationMs = mySessions.reduce(
    (acc, s) => acc + getSessionDurationMs(s),
    0
  );
  const totalAdsOpened = mySessions.reduce((acc, s) => acc + s.adsOpenedCount, 0);
  let publishedCount = 0;
  let unavailableCount = 0;
  let noContactCount = 0;
  let doubtfulCount = 0;
  let totalProofs = 0;
  let lastVerifiedAt = '';

  for (const v of myVerifs) {
    if (v.status === 'publicado') publishedCount += 1;
    else if (v.status === 'no_disponible') unavailableCount += 1;
    else if (v.status === 'sin_contacto') noContactCount += 1;
    else doubtfulCount += 1;
    totalProofs += v.proofCount || 0;
    if (v.verifiedAt && v.verifiedAt > lastVerifiedAt) {
      lastVerifiedAt = v.verifiedAt;
    }
  }

  return {
    sessionsCount: mySessions.length,
    activeSession,
    totalDurationMs,
    totalAdsOpened,
    totalVerified: myVerifs.length,
    publishedCount,
    unavailableCount,
    noContactCount,
    doubtfulCount,
    totalProofs,
    lastVerifiedAt,
  };
}
