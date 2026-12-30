import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  BillingInvoice,
  CommissionConditions,
  CrmActivityEvent,
  CrmActivityType,
  CrmAppointmentStatus,
  CrmBillingMode,
  CrmNote,
  CrmPayoutRecord,
  CrmUserRecord,
  CrmUserStatus,
  CrmVisitAppointment,
  UserAccountData,
  UserRole,
} from '../types';
import { auth, db } from './firebase';

const CRM_GLOBAL_CONDITIONS_KEY = 'rastreapisos_crm_global_conditions_v1';
const CRM_DIRECTORY_KEY = 'rastreapisos_crm_directory_v1';
const CRM_ACTIVITY_KEY = 'rastreapisos_crm_activity_v1';
const CRM_PAYOUTS_KEY = 'rastreapisos_crm_payouts_v1';
const CRM_REFERRAL_CAPTURE_KEY = 'rastreapisos_captured_ref_v1';

const ADMIN_EMAILS = new Set([
  'telealquiler@gmail.com',
  'asociacioninmobiliaria2012@gmail.com',
  'mapasprograma10@gmail.com',
  'mapaprograma10@gmail.com',
  'inversimedia@gmail.com',
]);

export const BILLING_MODE_LABELS: Record<CrmBillingMode, string> = {
  pago_unico: 'Pago único',
  mensual: 'Mensual',
  anual: 'Anual',
};

export const CRM_STATUS_LABELS: Record<CrmUserStatus, string> = {
  activo: 'Activo',
  inactivo: 'Inactivo',
  suspendido: 'Suspendido',
};

export const CRM_ACTIVITY_LABELS: Record<CrmActivityType, string> = {
  login: 'Acceso',
  register: 'Registro',
  filter: 'Filtros',
  listing: 'Anuncios',
  purchase: 'Compra',
  invoice: 'Factura',
  profile: 'Perfil',
  crm_note: 'Nota CRM',
  hierarchy: 'Jerarquía',
  conditions: 'Condiciones',
  payout: 'Liquidación',
  verification: 'Verificación',
};

export const DEFAULT_GLOBAL_CONDITIONS: CommissionConditions = {
  servicePrice: 100,
  billingMode: 'pago_unico',
  distributorPct: 10,
  houseHunterPct: 0,
  affiliatePct: 40,
  payoutDelayDays: 7,
  minPayoutEur: 20,
  notes: 'Condiciones estándar de la red RastreaPisos.',
  updatedAt: new Date().toISOString(),
  updatedBy: 'Sistema',
};

export const ROLE_RANK: Record<UserRole, number> = {
  central: 0,
  distribuidor: 1,
  afiliado: 2,
  verificador: 3,
  captador: 3,
  cliente: 4,
};

export function clampPct(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(100, Number(raw.toFixed(2))));
}

export function sanitizeConditions(
  raw: Partial<CommissionConditions> | null | undefined,
  fallback: CommissionConditions = DEFAULT_GLOBAL_CONDITIONS
): CommissionConditions {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const servicePrice =
    typeof raw.servicePrice === 'number' && Number.isFinite(raw.servicePrice)
      ? Math.max(0, Math.min(100000, Number(raw.servicePrice.toFixed(2))))
      : fallback.servicePrice;
  const billingMode: CrmBillingMode =
    raw.billingMode === 'mensual' ||
    raw.billingMode === 'anual' ||
    raw.billingMode === 'pago_unico'
      ? raw.billingMode
      : fallback.billingMode;
  const distributorPct = clampPct(
    typeof raw.distributorPct === 'number'
      ? raw.distributorPct
      : fallback.distributorPct
  );
  const houseHunterPct = clampPct(
    typeof raw.houseHunterPct === 'number'
      ? raw.houseHunterPct
      : fallback.houseHunterPct
  );
  const affiliatePct = clampPct(
    typeof raw.affiliatePct === 'number'
      ? raw.affiliatePct
      : fallback.affiliatePct
  );
  const payoutDelayDays =
    typeof raw.payoutDelayDays === 'number' && Number.isFinite(raw.payoutDelayDays)
      ? Math.max(0, Math.min(365, Math.round(raw.payoutDelayDays)))
      : fallback.payoutDelayDays;
  const minPayoutEur =
    typeof raw.minPayoutEur === 'number' && Number.isFinite(raw.minPayoutEur)
      ? Math.max(0, Math.min(10000, Number(raw.minPayoutEur.toFixed(2))))
      : fallback.minPayoutEur;
  return {
    servicePrice,
    billingMode,
    distributorPct,
    houseHunterPct,
    affiliatePct,
    payoutDelayDays,
    minPayoutEur,
    notes: typeof raw.notes === 'string' ? raw.notes.slice(0, 500) : fallback.notes,
    updatedAt:
      typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    updatedBy:
      typeof raw.updatedBy === 'string' ? raw.updatedBy : fallback.updatedBy,
  };
}

export function getAdminPct(c: {
  distributorPct: number;
  houseHunterPct: number;
  affiliatePct: number;
}): number {
  const sum =
    clampPct(c.distributorPct) +
    clampPct(c.houseHunterPct) +
    clampPct(c.affiliatePct);
  return Number(Math.max(0, 100 - sum).toFixed(2));
}

export function isValidConditionsSplit(c: {
  distributorPct: number;
  houseHunterPct: number;
  affiliatePct: number;
}): boolean {
  const sum =
    clampPct(c.distributorPct) +
    clampPct(c.houseHunterPct) +
    clampPct(c.affiliatePct);
  return sum <= 100.001;
}

export function generateReferralCode(nameOrEmail: string, seed = ''): string {
  const base = (nameOrEmail || 'RP')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6)
    .padEnd(2, 'X');
  const suffixSource = (seed || nameOrEmail || String(Date.now()))
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  let hash = 0;
  for (let i = 0; i < suffixSource.length; i += 1) {
    hash = (hash * 31 + suffixSource.charCodeAt(i)) % 9000;
  }
  return `${base}${String(1000 + hash).slice(-4)}`;
}

export function buildReferralUrl(referralCode: string): string {
  if (typeof window === 'undefined') return `?ref=${encodeURIComponent(referralCode)}`;
  return `${window.location.origin}/?ref=${encodeURIComponent(referralCode)}`;
}

export function captureReferralFromUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    const ref = (params.get('ref') || '').trim().toUpperCase().slice(0, 40);
    if (ref && /^[A-Z0-9_-]+$/.test(ref)) {
      window.localStorage.setItem(CRM_REFERRAL_CAPTURE_KEY, ref);
      return ref;
    }
    return window.localStorage.getItem(CRM_REFERRAL_CAPTURE_KEY) || '';
  } catch {
    return '';
  }
}

export function getCapturedReferralCode(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(CRM_REFERRAL_CAPTURE_KEY) || '';
  } catch {
    return '';
  }
}

export function clearCapturedReferralCode(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CRM_REFERRAL_CAPTURE_KEY);
  } catch {
    // ignore
  }
}

export function formatDateTimeEs(iso?: string): string {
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

export function formatDateEs(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatEurCrm(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${safe.toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`;
}

export function getEffectiveConditions(
  user: CrmUserRecord | null | undefined,
  globalConditions: CommissionConditions
): { conditions: CommissionConditions; isCustom: boolean } {
  if (user?.customConditions) {
    return {
      conditions: sanitizeConditions(user.customConditions, globalConditions),
      isCustom: true,
    };
  }
  return { conditions: sanitizeConditions(globalConditions), isCustom: false };
}

export function getAllowedChildRoles(parentRole: UserRole): UserRole[] {
  switch (parentRole) {
    case 'central':
      return ['central', 'distribuidor', 'verificador', 'captador', 'afiliado', 'cliente'];
    case 'distribuidor':
      return ['verificador', 'captador', 'afiliado', 'cliente'];
    case 'verificador':
    case 'captador':
      return ['afiliado', 'cliente'];
    case 'afiliado':
      return ['afiliado', 'cliente'];
    default:
      return [];
  }
}

/**
 * Resolves the ancestor chain (affiliate, houseHunter, distributor, admin) for any user.
 */
export function resolveUplineChain(
  user: CrmUserRecord,
  allUsersById: Map<string, CrmUserRecord>
): {
  affiliate: CrmUserRecord | null;
  houseHunter: CrmUserRecord | null;
  distributor: CrmUserRecord | null;
  admin: CrmUserRecord | null;
} {
  let affiliate: CrmUserRecord | null = null;
  let houseHunter: CrmUserRecord | null = null;
  let distributor: CrmUserRecord | null = null;
  let admin: CrmUserRecord | null = null;

  const visited = new Set<string>([user.uid]);
  let cursorId = user.parentId;
  while (cursorId && !visited.has(cursorId) && visited.size < 10) {
    visited.add(cursorId);
    const parent = allUsersById.get(cursorId);
    if (!parent) break;
    if (parent.role === 'afiliado' && !affiliate) affiliate = parent;
    else if (parent.role === 'distribuidor' && !distributor) distributor = parent;
    else if (parent.role === 'central' && !admin) admin = parent;
    cursorId = parent.parentId;
  }

  // Fallback to denormalized distributorId if chain was partial
  if (!distributor && user.distributorId) {
    const dist = allUsersById.get(user.distributorId);
    if (dist && dist.role === 'distribuidor') {
      distributor = dist;
    }
  }

  if (!admin) {
    for (const candidate of allUsersById.values()) {
      if (candidate.role === 'central') {
        admin = candidate;
        break;
      }
    }
  }

  return { affiliate, houseHunter, distributor, admin };
}

export interface CommissionSplit {
  grossAmount: number;
  distributorUser: CrmUserRecord | null;
  distributorPct: number;
  distributorEur: number;
  houseHunterUser: CrmUserRecord | null;
  houseHunterPct: number;
  houseHunterEur: number;
  affiliateUser: CrmUserRecord | null;
  affiliatePct: number;
  affiliateEur: number;
  adminUser: CrmUserRecord | null;
  adminPct: number;
  adminEur: number;
  usesCustomSource: string[];
}

/**
 * Computes exact EUR split for a paying client amount using the effective
 * custom or global conditions of each participant in that client's branch.
 * Admin (Central) always receives the exact remainder.
 */
export function calculateCommissionSplit(
  grossAmount: number,
  client: CrmUserRecord,
  allUsersById: Map<string, CrmUserRecord>,
  globalConditions: CommissionConditions
): CommissionSplit {
  const safeGross = Number.isFinite(grossAmount) ? Math.max(0, grossAmount) : 0;
  const upline = resolveUplineChain(client, allUsersById);
  const usesCustomSource: string[] = [];

  if (client.customConditions) {
    usesCustomSource.push(`Cliente (${client.displayName})`);
  }

  let distributorPct = 0;
  if (upline.distributor) {
    const eff = getEffectiveConditions(upline.distributor, globalConditions);
    distributorPct = eff.conditions.distributorPct;
    if (eff.isCustom) {
      usesCustomSource.push(`Distribuidor (${upline.distributor.displayName})`);
    }
  }

  let houseHunterPct = 0;
  if (upline.houseHunter) {
    const eff = getEffectiveConditions(upline.houseHunter, globalConditions);
    houseHunterPct = eff.conditions.houseHunterPct;
    if (eff.isCustom) {
      usesCustomSource.push(`House Hunter (${upline.houseHunter.displayName})`);
    }
  }

  let affiliatePct = 0;
  if (upline.affiliate) {
    const eff = getEffectiveConditions(upline.affiliate, globalConditions);
    affiliatePct = eff.conditions.affiliatePct;
    if (eff.isCustom) {
      usesCustomSource.push(`Afiliado (${upline.affiliate.displayName})`);
    }
  }

  // Cap combined partner percentages at 100% safely
  const totalPartnerPct = distributorPct + houseHunterPct + affiliatePct;
  if (totalPartnerPct > 100) {
    const scale = 100 / totalPartnerPct;
    distributorPct = Number((distributorPct * scale).toFixed(2));
    houseHunterPct = Number((houseHunterPct * scale).toFixed(2));
    affiliatePct = Number((affiliatePct * scale).toFixed(2));
  }

  const distributorEur = Number(((safeGross * distributorPct) / 100).toFixed(2));
  const houseHunterEur = Number(((safeGross * houseHunterPct) / 100).toFixed(2));
  const affiliateEur = Number(((safeGross * affiliatePct) / 100).toFixed(2));
  const adminEur = Number(
    Math.max(0, safeGross - distributorEur - houseHunterEur - affiliateEur).toFixed(2)
  );
  const adminPct = Number(
    Math.max(0, 100 - distributorPct - houseHunterPct - affiliatePct).toFixed(2)
  );

  return {
    grossAmount: Number(safeGross.toFixed(2)),
    distributorUser: upline.distributor,
    distributorPct,
    distributorEur,
    houseHunterUser: upline.houseHunter,
    houseHunterPct,
    houseHunterEur,
    affiliateUser: upline.affiliate,
    affiliatePct,
    affiliateEur,
    adminUser: upline.admin,
    adminPct,
    adminEur,
    usesCustomSource,
  };
}

/**
 * Returns every user inside the viewer's allowed hierarchy subtree.
 * - central (Admin): sees EVERYONE
 * - distribuidor / house-hunter / afiliado: sees themselves + all descendants
 * - cliente: sees only themselves
 */
export function getVisibleCrmUsers(
  allUsers: CrmUserRecord[],
  viewerUid: string,
  viewerRole: UserRole
): CrmUserRecord[] {
  const viewerRecord = allUsers.find((u) => u.uid === viewerUid);
  const isMainAdmin =
    viewerRole === 'central' &&
    (!viewerRecord ||
      ADMIN_EMAILS.has((viewerRecord.email || '').trim().toLowerCase()) ||
      !viewerRecord.parentId);
  if (isMainAdmin) {
    return allUsers;
  }
  const childrenMap = new Map<string, string[]>();
  for (const u of allUsers) {
    if (!u.parentId) continue;
    const list = childrenMap.get(u.parentId) || [];
    list.push(u.uid);
    childrenMap.set(u.parentId, list);
  }
  const allowedIds = new Set<string>([viewerUid]);
  const queue = [viewerUid];
  while (queue.length > 0) {
    const current = queue.shift()!;
    const kids = childrenMap.get(current) || [];
    for (const kidId of kids) {
      if (!allowedIds.has(kidId)) {
        allowedIds.add(kidId);
        queue.push(kidId);
      }
    }
  }
  // Also include users explicitly linked via distributorId
  if (viewerRole === 'distribuidor') {
    for (const u of allUsers) {
      if (u.distributorId === viewerUid && !allowedIds.has(u.uid)) {
        allowedIds.add(u.uid);
      }
    }
  }
  return allUsers.filter((u) => allowedIds.has(u.uid));
}

export interface CommissionLedgerRow {
  invoiceKey: string;
  invoiceId: string;
  invoiceNumber: string;
  date: string;
  concept: string;
  client: CrmUserRecord;
  split: CommissionSplit;
  payouts: {
    distributor?: CrmPayoutRecord;
    houseHunter?: CrmPayoutRecord;
    affiliate?: CrmPayoutRecord;
  };
}

export function buildCommissionLedger(
  visibleUsers: CrmUserRecord[],
  allUsersById: Map<string, CrmUserRecord>,
  globalConditions: CommissionConditions,
  payoutRecords: Record<string, CrmPayoutRecord>
): CommissionLedgerRow[] {
  const rows: CommissionLedgerRow[] = [];
  for (const user of visibleUsers) {
    if (user.role === 'central') continue;
    const paidInvoices = (user.invoices || []).filter(
      (inv: BillingInvoice) => inv.status === 'Pagada' && inv.amount > 0
    );
    for (const inv of paidInvoices) {
      const split = calculateCommissionSplit(
        inv.amount,
        user,
        allUsersById,
        globalConditions
      );
      const invoiceKey = `${user.uid}:${inv.id}`;
      const makePayout = (
        role: 'distribuidor' | 'house-hunter' | 'afiliado',
        recipient: CrmUserRecord | null,
        amount: number
      ): CrmPayoutRecord | undefined => {
        if (!recipient || amount <= 0) return undefined;
        const pid = `${invoiceKey}:${role}`;
        return (
          payoutRecords[pid] || {
            id: pid,
            invoiceId: inv.id,
            clientId: user.uid,
            recipientId: recipient.uid,
            recipientRole: role,
            amount,
            status: 'pendiente',
          }
        );
      };
      rows.push({
        invoiceKey,
        invoiceId: inv.id,
        invoiceNumber: inv.number,
        date: inv.paidAt || inv.date,
        concept: inv.concept,
        client: user,
        split,
        payouts: {
          distributor: makePayout(
            'distribuidor',
            split.distributorUser,
            split.distributorEur
          ),
          houseHunter: makePayout(
            'house-hunter',
            split.houseHunterUser,
            split.houseHunterEur
          ),
          affiliate: makePayout(
            'afiliado',
            split.affiliateUser,
            split.affiliateEur
          ),
        },
      });
    }
  }
  return rows.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

// ─── LocalStorage helpers ─────────────────────────────────────────────────

export function loadCrmGlobalConditions(): CommissionConditions {
  if (typeof window === 'undefined') return { ...DEFAULT_GLOBAL_CONDITIONS };
  try {
    const raw = window.localStorage.getItem(CRM_GLOBAL_CONDITIONS_KEY);
    if (!raw) return { ...DEFAULT_GLOBAL_CONDITIONS };
    return sanitizeConditions(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_GLOBAL_CONDITIONS };
  }
}

export function saveCrmGlobalConditions(conditions: CommissionConditions): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      CRM_GLOBAL_CONDITIONS_KEY,
      JSON.stringify(sanitizeConditions(conditions))
    );
  } catch {
    // ignore storage errors
  }
}

export function loadCrmDirectory(): CrmUserRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CRM_DIRECTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCrmDirectory(records: CrmUserRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CRM_DIRECTORY_KEY, JSON.stringify(records));
  } catch {
    // ignore storage errors
  }
}

export function loadCrmActivity(): CrmActivityEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CRM_ACTIVITY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 500) : [];
  } catch {
    return [];
  }
}

export function appendCrmActivity(
  event: Omit<CrmActivityEvent, 'id' | 'createdAt'> & { createdAt?: string }
): CrmActivityEvent[] {
  const entry: CrmActivityEvent = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: event.createdAt || new Date().toISOString(),
    ...event,
  };
  const prev = loadCrmActivity();
  const next = [entry, ...prev].slice(0, 500);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CRM_ACTIVITY_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}

export function loadCrmPayouts(): Record<string, CrmPayoutRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CRM_PAYOUTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCrmPayouts(map: Record<string, CrmPayoutRecord>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CRM_PAYOUTS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function buildCrmUserFromAccountData(
  data: UserAccountData,
  existing?: Partial<CrmUserRecord>
): CrmUserRecord {
  const nowIso = new Date().toISOString();
  const paidInvoices = data.invoices.filter((inv) => inv.status === 'Pagada');
  const pendingInvoices = data.invoices.filter((inv) => inv.status === 'Pendiente');
  const totalPaid = Number(
    paidInvoices.reduce((acc, inv) => acc + (inv.amount || 0), 0).toFixed(2)
  );
  const isAdmin = ADMIN_EMAILS.has((data.ownerEmail || data.profile.email || '').toLowerCase());
  const role: UserRole = isAdmin ? 'central' : data.profile.role;

  return {
    uid: data.ownerId,
    displayName: data.profile.displayName || data.ownerEmail.split('@')[0] || 'Usuario',
    email: data.profile.email || data.ownerEmail,
    phone: data.profile.phone || '',
    preferredProvince: data.profile.preferredProvince || 'Valencia',
    taxId: data.profile.taxId || '',
    billingAddress: data.profile.billingAddress || '',
    role,
    plan: isAdmin ? 'premium' : data.profile.plan,
    status: existing?.status || data.profile.accountStatus || 'activo',
    parentId: existing?.parentId ?? data.profile.parentId ?? '',
    distributorId: existing?.distributorId ?? data.profile.distributorId ?? '',
    referralCode:
      existing?.referralCode ||
      data.profile.referralCode ||
      generateReferralCode(data.profile.displayName || data.ownerEmail, data.ownerId),
    invitedBy: existing?.invitedBy ?? data.profile.invitedBy ?? '',
    createdAt: existing?.createdAt || data.updatedAt || nowIso,
    lastLoginAt: existing?.lastLoginAt || nowIso,
    loginCount: existing?.loginCount || 1,
    loginHistory: existing?.loginHistory?.length ? existing.loginHistory : [nowIso],
    totalPaid,
    invoicesCount: data.invoices.length,
    pendingInvoicesCount: pendingInvoices.length,
    unlockedCount: (data.unlockedListings || []).length,
    unlockCredits: data.unlockCredits || 0,
    favoritesCount: (data.favorites || []).length,
    contactedCount: (data.contacted || []).length,
    noAnswerCount: (data.noAnswer || []).length,
    discardedCount: (data.discarded || []).length,
    unavailableCount: (data.unavailable || []).length,
    rejectedCount: (data.rejected || []).length,
    rentedCount: (data.rented || []).length,
    invoices: data.invoices,
    customConditions: existing?.customConditions || null,
    crmNotes: existing?.crmNotes || [],
    visitAppointments: existing?.visitAppointments || [],
    isPendingInvite: false,
    source: existing?.source || 'local',
  };
}

// ─── CSV Export (safe against formula injection) ──────────────────────────

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const trimmed = str.replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function exportCrmUsersCsv(
  users: CrmUserRecord[],
  usersById: Map<string, CrmUserRecord>,
  globalConditions: CommissionConditions
): void {
  const headers = [
    'Nombre',
    'Email',
    'Teléfono',
    'Provincia',
    'Rol',
    'Plan',
    'Estado',
    'Superior',
    'Código Referido',
    'Fecha Registro',
    'Último Acceso',
    'Nº Accesos',
    'Total Pagado (€)',
    'Facturas',
    'Desbloqueos',
    'Créditos',
    'Favoritos',
    'Contactados',
    'No Contesta',
    'Me Rechaza',
    'Descartados',
    'Precio Acuerdo (€)',
    'Modalidad',
    '% Distribuidor',
    '% Afiliado',
    '% Central',
    'Condición Personalizada',
  ];

  const rows = users.map((u) => {
    const parent = u.parentId ? usersById.get(u.parentId) : undefined;
    const eff = getEffectiveConditions(u, globalConditions);
    const adminPct = getAdminPct(eff.conditions);
    return [
      u.displayName,
      u.email,
      u.phone,
      u.preferredProvince,
      u.role,
      u.plan,
      u.status,
      parent ? `${parent.displayName} (${parent.role})` : 'Central',
      u.referralCode,
      formatDateTimeEs(u.createdAt),
      formatDateTimeEs(u.lastLoginAt),
      u.loginCount,
      u.totalPaid.toFixed(2).replace('.', ','),
      u.invoicesCount,
      u.unlockedCount,
      u.unlockCredits,
      u.favoritesCount,
      u.contactedCount,
      u.noAnswerCount,
      u.rejectedCount,
      u.discardedCount,
      eff.conditions.servicePrice.toFixed(2).replace('.', ','),
      BILLING_MODE_LABELS[eff.conditions.billingMode],
      eff.conditions.distributorPct,
      eff.conditions.affiliatePct,
      adminPct,
      eff.isCustom ? 'Sí' : 'Global',
    ]
      .map(escapeCsvCell)
      .join(';');
  });

  const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(';'), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `rastreapisos-crm-usuarios-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── Best-effort Firestore CRM Sync (requires updated firestore.rules) ───

function isVerifiedCloudSession(): boolean {
  const current = auth.currentUser;
  return Boolean(current && current.emailVerified);
}

export async function fetchGlobalConditionsFromFirestore(): Promise<CommissionConditions | null> {
  if (!isVerifiedCloudSession()) return null;
  try {
    const snap = await getDoc(doc(db, 'crmSettings', 'global'));
    if (!snap.exists()) return null;
    return sanitizeConditions(snap.data() as Partial<CommissionConditions>);
  } catch {
    return null;
  }
}

export async function saveGlobalConditionsToFirestore(
  conditions: CommissionConditions
): Promise<boolean> {
  if (!isVerifiedCloudSession()) return false;
  try {
    await setDoc(doc(db, 'crmSettings', 'global'), {
      ...sanitizeConditions(conditions),
      updatedAtServer: serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function upsertCrmDirectoryEntryInFirestore(
  record: CrmUserRecord
): Promise<boolean> {
  if (!isVerifiedCloudSession()) return false;
  const cleanId = record.uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!cleanId) return false;
  try {
    await setDoc(
      doc(db, 'crmDirectory', cleanId),
      {
        uid: cleanId,
        displayName: record.displayName.slice(0, 120),
        email: record.email.slice(0, 200),
        phone: record.phone.slice(0, 40),
        preferredProvince: record.preferredProvince.slice(0, 80),
        taxId: record.taxId.slice(0, 40),
        billingAddress: record.billingAddress.slice(0, 250),
        role: record.role,
        plan: record.plan,
        status: record.status,
        parentId: record.parentId.slice(0, 128),
        distributorId: record.distributorId.slice(0, 128),
        referralCode: record.referralCode.slice(0, 40),
        invitedBy: record.invitedBy.slice(0, 120),
        createdAt: record.createdAt,
        lastLoginAt: record.lastLoginAt,
        loginCount: Math.max(0, Math.floor(record.loginCount || 0)),
        loginHistory: (record.loginHistory || []).slice(0, 60),
        customConditions: record.customConditions
          ? sanitizeConditions(record.customConditions)
          : null,
        crmNotes: (record.crmNotes || []).slice(0, 100).map((n: CrmNote) => ({
          id: n.id,
          authorEmail: n.authorEmail,
          authorName: n.authorName,
          text: n.text.slice(0, 1000),
          followUpDate: n.followUpDate || '',
          createdAt: n.createdAt,
        })),
        visitAppointments: sanitizeVisitAppointments(record.visitAppointments),
        isPendingInvite: Boolean(record.isPendingInvite),
        updatedAtServer: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch {
    return false;
  }
}

export async function fetchCrmDirectoryFromFirestore(
  viewerUid: string,
  viewerRole: UserRole
): Promise<CrmUserRecord[]> {
  if (!isVerifiedCloudSession()) return [];
  const results = new Map<string, CrmUserRecord>();
  try {
    const colRef = collection(db, 'crmDirectory');
    const dirSnap =
      viewerRole === 'central'
        ? await getDocs(query(colRef, limit(500)))
        : viewerRole === 'distribuidor'
        ? await getDocs(
            query(colRef, where('distributorId', '==', viewerUid), limit(300))
          )
        : await getDocs(
            query(colRef, where('parentId', '==', viewerUid), limit(300))
          );

    for (const d of dirSnap.docs) {
      const raw = d.data() as Record<string, unknown>;
      results.set(d.id, {
        uid: typeof raw.uid === 'string' ? raw.uid : d.id,
        displayName:
          typeof raw.displayName === 'string' ? raw.displayName : 'Usuario',
        email: typeof raw.email === 'string' ? raw.email : '',
        phone: typeof raw.phone === 'string' ? raw.phone : '',
        preferredProvince:
          typeof raw.preferredProvince === 'string'
            ? raw.preferredProvince
            : 'Valencia',
        taxId: typeof raw.taxId === 'string' ? raw.taxId : '',
        billingAddress:
          typeof raw.billingAddress === 'string' ? raw.billingAddress : '',
        role: (raw.role as UserRole) || 'cliente',
        plan: raw.plan === 'premium' ? 'premium' : 'freemium',
        status: (raw.status as CrmUserStatus) || 'activo',
        parentId: typeof raw.parentId === 'string' ? raw.parentId : '',
        distributorId:
          typeof raw.distributorId === 'string' ? raw.distributorId : '',
        referralCode:
          typeof raw.referralCode === 'string' ? raw.referralCode : '',
        invitedBy: typeof raw.invitedBy === 'string' ? raw.invitedBy : '',
        createdAt:
          typeof raw.createdAt === 'string'
            ? raw.createdAt
            : new Date().toISOString(),
        lastLoginAt:
          typeof raw.lastLoginAt === 'string'
            ? raw.lastLoginAt
            : new Date().toISOString(),
        loginCount: typeof raw.loginCount === 'number' ? raw.loginCount : 0,
        loginHistory: Array.isArray(raw.loginHistory)
          ? (raw.loginHistory as string[])
          : [],
        totalPaid: 0,
        invoicesCount: 0,
        pendingInvoicesCount: 0,
        unlockedCount: 0,
        unlockCredits: 0,
        favoritesCount: 0,
        contactedCount: 0,
        noAnswerCount: 0,
        discardedCount: 0,
        unavailableCount: 0,
        rejectedCount: 0,
        rentedCount: 0,
        invoices: [],
        customConditions: raw.customConditions
          ? sanitizeConditions(raw.customConditions as Partial<CommissionConditions>)
          : null,
        crmNotes: Array.isArray(raw.crmNotes) ? (raw.crmNotes as CrmNote[]) : [],
        visitAppointments: sanitizeVisitAppointments(raw.visitAppointments),
        isPendingInvite: Boolean(raw.isPendingInvite),
        source: 'directory',
      });
    }
  } catch {
    // Rules not yet published or insufficient permissions — caller falls back cleanly
  }

  // Also pull real registered users from `users` collection for Admin
  if (viewerRole === 'central') {
    try {
      const usersSnap = await getDocs(query(collection(db, 'users'), limit(300)));
      for (const uDoc of usersSnap.docs) {
        const uRaw = uDoc.data() as Record<string, unknown>;
        const existing = results.get(uDoc.id);
        const createdAtTs = uRaw.createdAt as { toDate?: () => Date } | undefined;
        const updatedAtTs = uRaw.updatedAt as { toDate?: () => Date } | undefined;
        const createdIso = createdAtTs?.toDate
          ? createdAtTs.toDate().toISOString()
          : existing?.createdAt || new Date().toISOString();
        const updatedIso = updatedAtTs?.toDate
          ? updatedAtTs.toDate().toISOString()
          : existing?.lastLoginAt || createdIso;

        let invoices: BillingInvoice[] = existing?.invoices || [];
        let stateCounts = {
          favoritesCount: existing?.favoritesCount || 0,
          contactedCount: existing?.contactedCount || 0,
          noAnswerCount: existing?.noAnswerCount || 0,
          discardedCount: existing?.discardedCount || 0,
          unavailableCount: existing?.unavailableCount || 0,
          rejectedCount: existing?.rejectedCount || 0,
          rentedCount: existing?.rentedCount || 0,
          unlockedCount: existing?.unlockedCount || 0,
          unlockCredits: existing?.unlockCredits || 0,
        };

        try {
          const [invSnap, stateSnap] = await Promise.all([
            getDocs(
              query(collection(db, 'users', uDoc.id, 'invoices'), limit(100))
            ),
            getDoc(doc(db, 'users', uDoc.id, 'state', 'listings')),
          ]);
          invoices = invSnap.docs.map((invD) => {
            const rawInv = invD.data() as Record<string, unknown>;
            return {
              id: typeof rawInv.id === 'string' ? rawInv.id : invD.id,
              number: typeof rawInv.number === 'string' ? rawInv.number : invD.id,
              date: typeof rawInv.date === 'string' ? rawInv.date : '',
              concept: typeof rawInv.concept === 'string' ? rawInv.concept : '',
              amount: typeof rawInv.amount === 'number' ? rawInv.amount : 0,
              status: rawInv.status === 'Pagada' ? 'Pagada' : 'Pendiente',
              paidAt: typeof rawInv.paidAt === 'string' ? rawInv.paidAt : undefined,
              paymentMethod:
                typeof rawInv.paymentMethod === 'string'
                  ? rawInv.paymentMethod
                  : undefined,
            };
          });
          if (stateSnap.exists()) {
            const s = stateSnap.data() as Record<string, unknown>;
            stateCounts = {
              favoritesCount: Array.isArray(s.favorites) ? s.favorites.length : 0,
              contactedCount: Array.isArray(s.contacted) ? s.contacted.length : 0,
              noAnswerCount: Array.isArray(s.noAnswer) ? s.noAnswer.length : 0,
              discardedCount: Array.isArray(s.discarded) ? s.discarded.length : 0,
              unavailableCount: Array.isArray(s.unavailable)
                ? s.unavailable.length
                : 0,
              rejectedCount: Array.isArray(s.rejected) ? s.rejected.length : 0,
              rentedCount: Array.isArray(s.rented) ? s.rented.length : 0,
              unlockedCount: Array.isArray(s.unlockedListings)
                ? s.unlockedListings.length
                : 0,
              unlockCredits:
                typeof s.unlockCredits === 'number' ? s.unlockCredits : 0,
            };
          }
        } catch {
          // ignore subcollection read errors for individual rows
        }

        const totalPaid = Number(
          invoices
            .filter((i) => i.status === 'Pagada')
            .reduce((acc, i) => acc + i.amount, 0)
            .toFixed(2)
        );
        const pendingInvoicesCount = invoices.filter(
          (i) => i.status === 'Pendiente'
        ).length;
        const email =
          typeof uRaw.email === 'string'
            ? uRaw.email
            : typeof uRaw.ownerEmail === 'string'
            ? uRaw.ownerEmail
            : existing?.email || '';
        const isAdmin = ADMIN_EMAILS.has(email.toLowerCase());

        results.set(uDoc.id, {
          uid: uDoc.id,
          displayName:
            typeof uRaw.displayName === 'string'
              ? uRaw.displayName
              : existing?.displayName || 'Usuario',
          email,
          phone: typeof uRaw.phone === 'string' ? uRaw.phone : existing?.phone || '',
          preferredProvince:
            typeof uRaw.preferredProvince === 'string'
              ? uRaw.preferredProvince
              : existing?.preferredProvince || 'Valencia',
          taxId: typeof uRaw.taxId === 'string' ? uRaw.taxId : existing?.taxId || '',
          billingAddress:
            typeof uRaw.billingAddress === 'string'
              ? uRaw.billingAddress
              : existing?.billingAddress || '',
          role: isAdmin
            ? 'central'
            : ((uRaw.role as UserRole) || existing?.role || 'cliente'),
          plan: isAdmin
            ? 'premium'
            : uRaw.plan === 'premium'
            ? 'premium'
            : existing?.plan || 'freemium',
          status: existing?.status || 'activo',
          parentId: existing?.parentId || '',
          distributorId: existing?.distributorId || '',
          referralCode:
            existing?.referralCode ||
            generateReferralCode(
              typeof uRaw.displayName === 'string' ? uRaw.displayName : email,
              uDoc.id
            ),
          invitedBy:
            typeof uRaw.invitedBy === 'string'
              ? uRaw.invitedBy
              : existing?.invitedBy || '',
          createdAt: existing?.createdAt || createdIso,
          lastLoginAt: existing?.lastLoginAt || updatedIso,
          loginCount: existing?.loginCount || 1,
          loginHistory: existing?.loginHistory?.length
            ? existing.loginHistory
            : [updatedIso],
          totalPaid,
          invoicesCount: invoices.length,
          pendingInvoicesCount,
          ...stateCounts,
          invoices,
          customConditions: existing?.customConditions || null,
          crmNotes: existing?.crmNotes || [],
          visitAppointments: existing?.visitAppointments || [],
          isPendingInvite: false,
          source: 'cloud',
        });
      }
    } catch {
      // ignore if user isn't admin in cloud rules
    }
  }

  return Array.from(results.values());
}

export async function logCrmActivityToFirestore(
  event: CrmActivityEvent
): Promise<void> {
  if (!isVerifiedCloudSession()) return;
  const cleanId = event.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!cleanId) return;
  try {
    await setDoc(doc(db, 'crmActivity', cleanId), {
      id: cleanId,
      userId: event.userId.slice(0, 128),
      userEmail: event.userEmail.slice(0, 200),
      userName: event.userName.slice(0, 120),
      type: event.type,
      title: event.title.slice(0, 200),
      details: (event.details || '').slice(0, 1000),
      amount: typeof event.amount === 'number' ? event.amount : 0,
      createdAt: event.createdAt,
      actorEmail: (event.actorEmail || '').slice(0, 200),
      createdAtServer: serverTimestamp(),
    });
  } catch {
    // ignore if rules not published yet
  }
}

export async function fetchCrmActivityFromFirestore(
  viewerRole: UserRole
): Promise<CrmActivityEvent[]> {
  if (!isVerifiedCloudSession() || viewerRole !== 'central') return [];
  try {
    const snap = await getDocs(
      query(collection(db, 'crmActivity'), limit(200))
    );
    return snap.docs
      .map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          id: typeof raw.id === 'string' ? raw.id : d.id,
          userId: typeof raw.userId === 'string' ? raw.userId : '',
          userEmail: typeof raw.userEmail === 'string' ? raw.userEmail : '',
          userName: typeof raw.userName === 'string' ? raw.userName : '',
          type: (raw.type as CrmActivityType) || 'login',
          title: typeof raw.title === 'string' ? raw.title : '',
          details: typeof raw.details === 'string' ? raw.details : '',
          amount: typeof raw.amount === 'number' ? raw.amount : undefined,
          createdAt:
            typeof raw.createdAt === 'string'
              ? raw.createdAt
              : new Date().toISOString(),
          actorEmail:
            typeof raw.actorEmail === 'string' ? raw.actorEmail : undefined,
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export async function saveCrmPayoutToFirestore(
  record: CrmPayoutRecord
): Promise<void> {
  if (!isVerifiedCloudSession()) return;
  const cleanId = record.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  try {
    await setDoc(doc(db, 'crmPayouts', cleanId), {
      ...record,
      updatedAtServer: serverTimestamp(),
    });
  } catch {
    // ignore if rules not published yet
  }
}

export async function fetchCrmPayoutsFromFirestore(): Promise<
  Record<string, CrmPayoutRecord>
> {
  if (!isVerifiedCloudSession()) return {};
  try {
    const snap = await getDocs(query(collection(db, 'crmPayouts'), limit(500)));
    const out: Record<string, CrmPayoutRecord> = {};
    for (const d of snap.docs) {
      const raw = d.data() as CrmPayoutRecord;
      if (raw && raw.id) {
        out[raw.id] = raw;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export interface CrmVisitServiceSummary {
  hasVipVisits: boolean;
  hasPerAppointment: boolean;
  appointmentCount: number;
}

export function detectVisitServiceOrders(
  invoices: ReadonlyArray<Pick<BillingInvoice, 'concept' | 'status'>>
): CrmVisitServiceSummary {
  let hasVipVisits = false;
  let hasPerAppointment = false;
  let appointmentCount = 0;

  for (const inv of invoices || []) {
    if (inv.status !== 'Pagada') continue;
    const text = (inv.concept || '').toLowerCase();
    if (
      text.includes('contactamos con el propietario') ||
      text.includes('contactamos por ti') ||
      text.includes('te ponemos visitas') ||
      text.includes('gestión de visitas') ||
      text.includes('gestion de visitas')
    ) {
      hasVipVisits = true;
    }
    if (text.includes('cita concertada') || text.includes('citas concertadas')) {
      hasPerAppointment = true;
      const multMatch = text.match(
        /×\s*(\d+)|\bx\s*(\d+)|(\d+)\s*citas?\s+concertadas?/
      );
      const qty = multMatch
        ? Number(multMatch[1] || multMatch[2] || multMatch[3] || 1)
        : 1;
      appointmentCount += Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 1;
    }
  }

  return { hasVipVisits, hasPerAppointment, appointmentCount };
}

export function sanitizeVisitAppointments(
  raw: unknown
): CrmVisitAppointment[] {
  if (!Array.isArray(raw)) return [];
  const out: CrmVisitAppointment[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const status: CrmAppointmentStatus =
      obj.status === 'confirmada' || obj.status === 'realizada'
        ? obj.status
        : 'pendiente';
    const ownerName =
      typeof obj.ownerName === 'string' ? obj.ownerName.trim().slice(0, 120) : '';
    const id =
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim().slice(0, 128)
        : `appt-${Date.now()}-${out.length}`;
    if (!ownerName) continue;
    out.push({
      id,
      status,
      visitDate:
        typeof obj.visitDate === 'string' ? obj.visitDate.trim().slice(0, 20) : '',
      visitTime:
        typeof obj.visitTime === 'string' ? obj.visitTime.trim().slice(0, 10) : '',
      ownerName,
      ownerPhone:
        typeof obj.ownerPhone === 'string' ? obj.ownerPhone.trim().slice(0, 40) : '',
      listingRef:
        typeof obj.listingRef === 'string' ? obj.listingRef.trim().slice(0, 60) : '',
      notes: typeof obj.notes === 'string' ? obj.notes.trim().slice(0, 500) : '',
      createdAt:
        typeof obj.createdAt === 'string' && obj.createdAt
          ? obj.createdAt.slice(0, 40)
          : new Date().toISOString(),
      updatedAt:
        typeof obj.updatedAt === 'string' && obj.updatedAt
          ? obj.updatedAt.slice(0, 40)
          : new Date().toISOString(),
      updatedBy:
        typeof obj.updatedBy === 'string' ? obj.updatedBy.trim().slice(0, 120) : '',
    });
    if (out.length >= 50) break;
  }
  return out;
}

export interface CrmAppointmentStatusSummary {
  total: number;
  pendiente: number;
  confirmada: number;
  realizada: number;
}

export function summarizeVisitAppointments(
  appointments?: ReadonlyArray<Pick<CrmVisitAppointment, 'status'>>
): CrmAppointmentStatusSummary {
  let pendiente = 0;
  let confirmada = 0;
  let realizada = 0;
  for (const a of appointments || []) {
    if (a.status === 'confirmada') confirmada += 1;
    else if (a.status === 'realizada') realizada += 1;
    else pendiente += 1;
  }
  return {
    total: pendiente + confirmada + realizada,
    pendiente,
    confirmada,
    realizada,
  };
}

