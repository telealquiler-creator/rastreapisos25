import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Coins,
  Copy,
  Download,
  ExternalLink,
  Eye,
  GitFork,
  History,
  Link2,
  MessageCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import {
  CommissionConditions,
  CrmActivityEvent,
  CrmActivityType,
  CrmPayoutRecord,
  CrmUserRecord,
  CrmUserStatus,
  CrmVisitAppointment,
  ListingVerificationRecord,
  PropertyListing,
  USER_PLAN_LABELS,
  USER_ROLE_LABELS,
  UserPlan,
  UserRole,
  VERIFICATION_STATUS_LABELS,
  VerificationStatus,
  VerifiedPack,
  VerifierSession,
} from '../types';
import { VerifiedPacksManager } from './VerifiedPacksManager';
import { CrmLeadsTab } from './CrmLeadsTab';
import { SectionHelpButton } from './SectionHelpButton';
import {
  computeVerifierStats,
  formatDurationMs,
  formatExactTimestampEs,
  formatStopwatchMs,
  getSessionDurationMs,
} from '../lib/verifications';
import {
  BILLING_MODE_LABELS,
  CRM_ACTIVITY_LABELS,
  CRM_STATUS_LABELS,
  ROLE_RANK,
  buildCommissionLedger,
  buildReferralUrl,
  detectVisitServiceOrders,
  exportCrmUsersCsv,
  formatDateTimeEs,
  formatEurCrm,
  getAdminPct,
  getAllowedChildRoles,
  getEffectiveConditions,
  getVisibleCrmUsers,
  summarizeVisitAppointments,
} from '../lib/crm';
import { CrmConditionsModal } from './CrmConditionsModal';
import { CrmCreateUserModal } from './CrmCreateUserModal';
import { CrmUserDrawer } from './CrmUserDrawer';

type CrmTab = 'arbol' | 'listado' | 'comisiones' | 'verificadores' | 'potenciales' | 'historico' | 'referidos';
type SortField = 'lastLoginAt' | 'createdAt' | 'totalPaid' | 'loginCount' | 'displayName';

interface CrmPanelProps {
  currentUserUid: string;
  currentUserEmail: string;
  currentUserRole: UserRole;
  allUsers: CrmUserRecord[];
  activityEvents: CrmActivityEvent[];
  globalConditions: CommissionConditions;
  payoutRecords: Record<string, CrmPayoutRecord>;
  verifierSessions?: VerifierSession[];
  verifications?: Record<string, ListingVerificationRecord>;
  allListings?: PropertyListing[];
  verifiedPacks?: VerifiedPack[];
  adClickTimestamps?: Record<string, string>;
  onRecordAdClick?: (listing: PropertyListing) => string;
  isSyncingCloud?: boolean;
  onRefreshCloud?: () => void;
  onBackToSearch: () => void;
  onOpenVerifierPanel?: () => void;
  onOpenVerificationProof?: (verification: ListingVerificationRecord) => void;
  onSaveVerifiedPack?: (pack: VerifiedPack) => void;
  onDeleteVerifiedPack?: (packId: string) => void;
  onToggleVerifiedPackActive?: (packId: string) => void;
  onSaveGlobalConditions: (
    next: CommissionConditions,
    resetAllOverrides: boolean
  ) => void;
  onSaveUserConditions: (
    userId: string,
    next: CommissionConditions | null
  ) => void;
  onCreateUser: (record: CrmUserRecord) => void;
  onUpdateUser: (
    userId: string,
    patch: Partial<
      Pick<CrmUserRecord, 'role' | 'plan' | 'status' | 'parentId' | 'distributorId'>
    >
  ) => void;
  onDeleteUser: (userId: string) => void;
  onAddNote: (userId: string, text: string, followUpDate?: string) => void;
  onSaveVisitAppointments?: (
    userId: string,
    appointments: CrmVisitAppointment[]
  ) => void;
  onMarkPayoutSettled: (payout: CrmPayoutRecord) => void;
  creditsEnabled?: boolean;
  onToggleCreditsEnabled?: (enabled: boolean) => void;
  onOpenHelp?: () => void;
}

export function CrmPanel({
  currentUserUid,
  currentUserEmail,
  currentUserRole,
  allUsers,
  activityEvents,
  globalConditions,
  payoutRecords,
  verifierSessions = [],
  verifications = {},
  allListings = [],
  verifiedPacks = [],
  adClickTimestamps = {},
  onRecordAdClick,
  isSyncingCloud = false,
  onRefreshCloud,
  onBackToSearch,
  onOpenVerifierPanel,
  onOpenVerificationProof,
  onSaveVerifiedPack,
  onDeleteVerifiedPack,
  onToggleVerifiedPackActive,
  onSaveGlobalConditions,
  onSaveUserConditions,
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
  onAddNote,
  onSaveVisitAppointments,
  onMarkPayoutSettled,
  creditsEnabled = false,
  onToggleCreditsEnabled,
  onOpenHelp,
}: CrmPanelProps) {
  const isRealAdmin = currentUserRole === 'central';

  // Admin can simulate viewing the CRM as any distributor / house-hunter / affiliate
  const [simulatedViewerId, setSimulatedViewerId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<CrmTab>('listado');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [planFilter, setPlanFilter] = useState<'all' | UserPlan>('all');
  const [serviceFilter, setServiceFilter] = useState<'all' | 'any_visit' | 'vip' | 'per_appointment'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | CrmUserStatus>('all');
  const [superiorFilter, setSuperiorFilter] = useState<string>('all');
  const [customFilter, setCustomFilter] = useState<'all' | 'custom' | 'global'>('all');
  const [sortBy, setSortBy] = useState<SortField>('lastLoginAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [historyTypeFilter, setHistoryTypeFilter] = useState<'all' | CrmActivityType>('all');
  const [historySearch, setHistorySearch] = useState('');
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(() => new Set([currentUserUid]));
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [conditionsModalState, setConditionsModalState] = useState<{
    open: boolean;
    mode: 'global' | 'user';
    targetUser: CrmUserRecord | null;
  }>({ open: false, mode: 'global', targetUser: null });
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createDefaultParentId, setCreateDefaultParentId] = useState<string | undefined>(undefined);
  const [copiedCode, setCopiedCode] = useState<string>('');
  const [verifierFilterUid, setVerifierFilterUid] = useState<string>('all');
  const [verifStatusFilter, setVerifStatusFilter] = useState<'all' | VerificationStatus>('all');
  const [verifDateFrom, setVerifDateFrom] = useState<string>('');
  const [verifDateTo, setVerifDateTo] = useState<string>('');
  const [refChecklistFilter, setRefChecklistFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [refChecklistQuery, setRefChecklistQuery] = useState<string>('');

  const allUsersById = useMemo(() => {
    const map = new Map<string, CrmUserRecord>();
    for (const u of allUsers) map.set(u.uid, u);
    return map;
  }, [allUsers]);

  const effectiveViewer = useMemo(() => {
    if (isRealAdmin && simulatedViewerId) {
      const target = allUsersById.get(simulatedViewerId);
      if (target) return { uid: target.uid, role: target.role, user: target };
    }
    return {
      uid: currentUserUid,
      role: currentUserRole,
      user: allUsersById.get(currentUserUid) || null,
    };
  }, [isRealAdmin, simulatedViewerId, allUsersById, currentUserUid, currentUserRole]);

  const canManageAll = isRealAdmin && !simulatedViewerId;
  const isVerifierViewer =
    effectiveViewer.role === 'verificador' ||
    effectiveViewer.role === 'captador';
  const effectiveTab: CrmTab = isVerifierViewer ? 'verificadores' : activeTab;
  const allowedChildRoles = getAllowedChildRoles(effectiveViewer.role);

  const visibleUsers = useMemo(
    () => getVisibleCrmUsers(allUsers, effectiveViewer.uid, effectiveViewer.role),
    [allUsers, effectiveViewer.uid, effectiveViewer.role]
  );

  const visibleUserIds = useMemo(
    () => new Set(visibleUsers.map((u) => u.uid)),
    [visibleUsers]
  );

  const selectedUser = useMemo(
    () => (selectedUserId ? allUsersById.get(selectedUserId) || null : null),
    [selectedUserId, allUsersById]
  );

  const ledgerRows = useMemo(
    () =>
      buildCommissionLedger(
        visibleUsers,
        allUsersById,
        globalConditions,
        payoutRecords
      ),
    [visibleUsers, allUsersById, globalConditions, payoutRecords]
  );

  // KPI calculations strictly over visible subtree
  const kpis = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const activeRecent = visibleUsers.filter(
      (u) => u.loginCount > 0 && new Date(u.lastLoginAt).getTime() >= sevenDaysAgo
    ).length;
    const clients = visibleUsers.filter((u) => u.role === 'cliente');
    const premiumClients = clients.filter((u) => u.plan === 'premium').length;
    const freemiumClients = clients.filter((u) => u.plan === 'freemium').length;
    const conversionPct =
      clients.length > 0 ? Math.round((premiumClients / clients.length) * 100) : 0;
    const totalRevenue = Number(
      ledgerRows.reduce((acc, r) => acc + r.split.grossAmount, 0).toFixed(2)
    );
    let pendingCommissions = 0;
    let settledCommissions = 0;
    let adminNet = 0;
    let viewerCommission = 0;

    for (const row of ledgerRows) {
      adminNet += row.split.adminEur;
      const allP = [
        row.payouts.distributor,
        row.payouts.houseHunter,
        row.payouts.affiliate,
      ].filter(Boolean) as CrmPayoutRecord[];
      for (const p of allP) {
        if (p.status === 'liquidada') settledCommissions += p.amount;
        else pendingCommissions += p.amount;
        if (p.recipientId === effectiveViewer.uid) {
          viewerCommission += p.amount;
        }
      }
    }

    const totalLogins = visibleUsers.reduce((acc, u) => acc + u.loginCount, 0);
    const totalContacts = visibleUsers.reduce((acc, u) => acc + u.contactedCount, 0);

    return {
      totalUsers: visibleUsers.length,
      activeRecent,
      premiumClients,
      freemiumClients,
      conversionPct,
      totalRevenue,
      pendingCommissions: Number(pendingCommissions.toFixed(2)),
      settledCommissions: Number(settledCommissions.toFixed(2)),
      adminNet: Number(adminNet.toFixed(2)),
      viewerCommission: Number(viewerCommission.toFixed(2)),
      totalLogins,
      totalContacts,
      distributorsCount: visibleUsers.filter((u) => u.role === 'distribuidor').length,
      affiliatesCount: visibleUsers.filter((u) => u.role === 'afiliado').length,
    };
  }, [visibleUsers, ledgerRows, effectiveViewer.uid]);

  const effectiveRoleFilter: 'all' | UserRole =
    roleFilter === 'all' || allowedChildRoles.includes(roleFilter)
      ? roleFilter
      : 'all';

  const visitServiceStats = useMemo(() => {
    let anyCount = 0;
    let vipCount = 0;
    let apptUsersCount = 0;
    const byUid = new Map<string, ReturnType<typeof detectVisitServiceOrders>>();
    for (const u of visibleUsers) {
      const summary = detectVisitServiceOrders(u.invoices || []);
      byUid.set(u.uid, summary);
      if (summary.hasVipVisits) vipCount += 1;
      if (summary.hasPerAppointment) apptUsersCount += 1;
      if (summary.hasVipVisits || summary.hasPerAppointment) anyCount += 1;
    }
    return { anyCount, vipCount, apptUsersCount, byUid };
  }, [visibleUsers]);

  // Filtered & sorted list for "Listado de usuarios"
  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = visibleUsers.filter((u) => {
      if (effectiveRoleFilter !== 'all' && u.role !== effectiveRoleFilter) return false;
      if (planFilter !== 'all' && u.plan !== planFilter) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (superiorFilter !== 'all' && u.parentId !== superiorFilter) return false;
      if (customFilter === 'custom' && !u.customConditions) return false;
      if (customFilter === 'global' && u.customConditions) return false;
      if (serviceFilter !== 'all') {
        const vs = visitServiceStats.byUid.get(u.uid);
        if (serviceFilter === 'vip' && !vs?.hasVipVisits) return false;
        if (serviceFilter === 'per_appointment' && !vs?.hasPerAppointment) return false;
        if (serviceFilter === 'any_visit' && !vs?.hasVipVisits && !vs?.hasPerAppointment) return false;
      }
      if (q) {
        const hay = `${u.displayName} ${u.email} ${u.phone} ${u.preferredProvince} ${u.referralCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'displayName') {
        cmp = a.displayName.localeCompare(b.displayName, 'es');
      } else if (sortBy === 'totalPaid') {
        cmp = a.totalPaid - b.totalPaid;
      } else if (sortBy === 'loginCount') {
        cmp = a.loginCount - b.loginCount;
      } else if (sortBy === 'createdAt') {
        cmp = (a.createdAt || '').localeCompare(b.createdAt || '');
      } else {
        cmp = (a.lastLoginAt || '').localeCompare(b.lastLoginAt || '');
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [
    visibleUsers,
    searchQuery,
    effectiveRoleFilter,
    planFilter,
    serviceFilter,
    visitServiceStats,
    statusFilter,
    superiorFilter,
    customFilter,
    sortBy,
    sortDir,
  ]);

  const visibleActivity = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return activityEvents.filter((ev) => {
      if (!visibleUserIds.has(ev.userId)) return false;
      if (historyTypeFilter !== 'all' && ev.type !== historyTypeFilter) return false;
      if (q) {
        const hay = `${ev.userName} ${ev.userEmail} ${ev.title} ${ev.details || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activityEvents, visibleUserIds, historyTypeFilter, historySearch]);

  const childrenMap = useMemo(() => {
    const map = new Map<string, CrmUserRecord[]>();
    for (const u of visibleUsers) {
      const parentKey =
        u.parentId && visibleUserIds.has(u.parentId) ? u.parentId : '__root__';
      const arr = map.get(parentKey) || [];
      arr.push(u);
      map.set(parentKey, arr);
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => {
        const rankDiff = ROLE_RANK[a.role] - ROLE_RANK[b.role];
        if (rankDiff !== 0) return rankDiff;
        return a.displayName.localeCompare(b.displayName, 'es');
      });
    }
    return map;
  }, [visibleUsers, visibleUserIds]);

  const subtreeStatsMap = useMemo(() => {
    const cache = new Map<string, { descendants: number; revenue: number; premium: number }>();
    const calc = (uid: string, visited: Set<string>) => {
      if (cache.has(uid)) return cache.get(uid)!;
      visited.add(uid);
      const kids = childrenMap.get(uid) || [];
      let descendants = 0;
      let revenue = 0;
      let premium = 0;
      for (const kid of kids) {
        if (visited.has(kid.uid)) continue;
        const kidStats = calc(kid.uid, visited);
        descendants += 1 + kidStats.descendants;
        revenue += kid.totalPaid + kidStats.revenue;
        premium += (kid.role === 'cliente' && kid.plan === 'premium' ? 1 : 0) + kidStats.premium;
      }
      const res = { descendants, revenue: Number(revenue.toFixed(2)), premium };
      cache.set(uid, res);
      return res;
    };
    for (const u of visibleUsers) {
      calc(u.uid, new Set());
    }
    return cache;
  }, [childrenMap, visibleUsers]);

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  const toggleExpand = (uid: string) => {
    setExpandedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedNodes(new Set(visibleUsers.map((u) => u.uid)));
  };

  const collapseAll = () => {
    setExpandedNodes(new Set([effectiveViewer.uid]));
  };

  const handleCopyReferral = (code: string) => {
    const url = buildReferralUrl(code);
    void navigator.clipboard?.writeText(url).then(() => {
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(''), 2000);
    });
  };

  const openAddChildModal = (parentUid?: string) => {
    setCreateDefaultParentId(parentUid || effectiveViewer.uid);
    setCreateModalOpen(true);
  };

  const renderTreeNode = (node: CrmUserRecord, depth: number) => {
    const kids = childrenMap.get(node.uid) || [];
    const isExpanded = expandedNodes.has(node.uid) || kids.length === 0 || depth === 0;
    const stats = subtreeStatsMap.get(node.uid) || {
      descendants: 0,
      revenue: 0,
      premium: 0,
    };
    const eff = getEffectiveConditions(node, globalConditions);
    const adminPct = getAdminPct(eff.conditions);
    const pctSummary =
      node.role === 'distribuidor'
        ? `Dist. ${eff.conditions.distributorPct}%`
        : node.role === 'afiliado'
        ? `Afil. ${eff.conditions.affiliatePct}%`
        : node.role === 'central'
        ? `Resto ${adminPct}%`
        : formatEurCrm(eff.conditions.servicePrice);

    const roleAccent =
      node.role === 'central'
        ? 'text-[#06143d]'
        : node.role === 'distribuidor'
        ? 'text-[#1d4ed8]'
        : node.role === 'afiliado'
        ? 'text-[#0b7a4b]'
        : 'text-[#475569]';

    return (
      <div key={node.uid} className={depth > 0 ? 'ml-5 border-l border-[#e2e8f0] pl-3 sm:ml-7 sm:pl-4' : ''}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1f5f9] py-2.5 transition-colors hover:bg-[#f8fafc] sm:flex-nowrap sm:px-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {kids.length > 0 ? (
              <button
                type="button"
                onClick={() => toggleExpand(node.uid)}
                aria-label={isExpanded ? 'Contraer rama' : 'Expandir rama'}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-[#64748b] hover:bg-[#e2e8f0] hover:text-[#06143d]"
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>
            ) : (
              <span className="h-6 w-6 shrink-0" aria-hidden="true" />
            )}

            <button
              type="button"
              onClick={() => setSelectedUserId(node.uid)}
              className="min-w-0 flex-1 text-left"
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="truncate text-sm font-bold text-[#06143d]">
                  {node.displayName}
                </span>
                <span className={`text-xs font-bold ${roleAccent}`}>
                  {USER_ROLE_LABELS[node.role]}
                </span>
                {node.role === 'cliente' && (
                  <>
                    <span className="text-[#cbd5e1]" aria-hidden="true">
                      ·
                    </span>
                    <span
                      className={`text-xs font-bold ${
                        node.plan === 'premium'
                          ? 'text-[#0b7a4b]'
                          : 'text-[#64748b]'
                      }`}
                    >
                      {node.plan === 'premium' ? 'Premium' : 'Freemium'}
                    </span>
                  </>
                )}
                {node.isPendingInvite && (
                  <>
                    <span className="text-[#cbd5e1]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs font-semibold text-[#b45309]">
                      Alta pendiente de acceso
                    </span>
                  </>
                )}
              </div>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#64748b] tabular-nums">
                <span className="truncate">{node.email}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {node.loginCount > 0
                    ? `Últ. acceso ${formatDateTimeEs(node.lastLoginAt)}`
                    : 'Sin accesos aún'}
                </span>
                {stats.descendants > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#334155]">
                      {stats.descendants} debajo
                    </span>
                  </>
                )}
              </p>
            </button>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 pl-8 sm:pl-0">
            <span className="text-right text-xs tabular-nums">
              <strong className="block font-bold text-[#06143d]">
                {formatEurCrm(node.totalPaid + stats.revenue)}
              </strong>
              <span className="text-[11px] text-[#64748b]">
                {pctSummary}
                {eff.isCustom ? ' · pers.' : ''}
              </span>
            </span>

            <button
              type="button"
              onClick={() => setSelectedUserId(node.uid)}
              className="h-8 rounded-lg border border-[#d6dee8] bg-white px-2.5 text-xs font-bold text-[#06143d] hover:bg-[#f4f6f9]"
            >
              Ficha
            </button>

            {canManageAll && (
              <button
                type="button"
                onClick={() =>
                  setConditionsModalState({
                    open: true,
                    mode: 'user',
                    targetUser: node,
                  })
                }
                className="h-8 rounded-lg border border-[#ffd1ca] bg-[#fff5f3] px-2.5 text-xs font-bold text-[#c2410c] hover:bg-[#ffe8e4]"
              >
                Condiciones
              </button>
            )}

            {node.role !== 'cliente' && allowedChildRoles.length > 0 && (
              <button
                type="button"
                onClick={() => openAddChildModal(node.uid)}
                title={`Añadir usuario debajo de ${node.displayName}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d6dee8] bg-white text-[#06143d] hover:bg-[#f4f6f9]"
              >
                <UserPlus className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {isExpanded && kids.length > 0 && (
          <div>{kids.map((child) => renderTreeNode(child, depth + 1))}</div>
        )}
      </div>
    );
  };

  const rootNodes = childrenMap.get('__root__') || [];
  const simulatableUsers = allUsers.filter((u) => u.role !== 'cliente');
  const superiorOptions = visibleUsers.filter((u) => u.role !== 'cliente');

  return (
    <div className="mx-auto max-w-6xl px-3 py-5 sm:px-5">
      {/* ── Cabecera limpia ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e8f0] pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-extrabold tracking-tight text-[#06143d] sm:text-2xl">
              {effectiveViewer.role === "central"
                ? "CRM Admin"
                : effectiveViewer.role === "distribuidor"
                ? "CRM Distribuidor"
                : effectiveViewer.role === "afiliado"
                ? "CRM Afiliado"
                : effectiveViewer.role === "verificador"
                ? "CRM Verificador"
                : effectiveViewer.role === "captador"
                ? "CRM Captador"
                : "CRM"}
            </h1>
            {onOpenHelp && (
              <SectionHelpButton
                tourId="crm"
                onClick={onOpenHelp}
                label="Ver recorrido de ayuda para CRM"
                compact
              />
            )}
          </div>
          <p className="mt-0.5 text-xs text-[#64748b]">
            {effectiveViewer.role === "afiliado"
              ? "1º añade afiliados o clientes y 2º consulta tu red en Listado o Árbol."
              : effectiveViewer.role === "verificador" ||
                effectiveViewer.role === "captador"
              ? "1º añade afiliados o clientes y 2º consulta tu red en Listado o Árbol."
              : effectiveViewer.role === "distribuidor"
              ? "1º añade verificadores/captadores (izq.), afiliados (der.) o clientes y 2º consulta tu red en Listado o Árbol."
              : "1º añade cualquier rol (incluido Coadministrador) y 2º consulta toda la red en Listado o Árbol."}
          </p>
        </div>

        {/* Acciones principales */}
        <div className="flex flex-wrap items-center gap-2">
          {canManageAll && onToggleCreditsEnabled && (
            <button
              type="button"
              onClick={() => onToggleCreditsEnabled(!creditsEnabled)}
              aria-pressed={creditsEnabled}
              title="Mostrar u ocultar el sistema de créditos para todos los usuarios"
              className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border px-3.5 text-xs font-extrabold transition-colors sm:text-sm ${
                creditsEnabled
                  ? 'border-[#d97706] bg-[#fffbeb] text-[#92400e] hover:bg-[#fef3c7]'
                  : 'border-[#d6dee8] bg-white text-[#475569] hover:bg-slate-50 hover:text-[#0f2342]'
              }`}
            >
              <Coins
                className={`h-4 w-4 ${creditsEnabled ? 'text-[#d97706]' : 'text-[#94a3b8]'}`}
                aria-hidden="true"
              />
              <span>
                {creditsEnabled ? 'Créditos: Activos' : 'Créditos: Ocultos'}
              </span>
            </button>
          )}
          {onOpenVerifierPanel && (
            <button
              type="button"
              onClick={onOpenVerifierPanel}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-[#0b7a4b] px-4 text-sm font-extrabold text-white transition-colors hover:bg-[#09623d]"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Panel de verificaciones</span>
            </button>
          )}
          {allowedChildRoles.length > 0 && (
            <button
              type="button"
              onClick={() => openAddChildModal(effectiveViewer.uid)}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-[#ff4d36] px-5 text-sm font-extrabold text-white transition-colors hover:bg-[#e63e28]"
            >
              <UserPlus className="h-4 w-4" />
              <span>Añadir usuario</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Acceso directo al Panel de Verificaciones (Verificador y Admin) ── */}
      {onOpenVerifierPanel && (isVerifierViewer || canManageAll) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#86efac] bg-[#f0fdf4] px-4 py-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-extrabold text-[#065f46]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#0b7a4b]" />
              Gestión de verificaciones de anuncios
            </p>
            <p className="mt-0.5 text-xs text-[#166534] tabular-nums">
              {Object.keys(verifications).length} anuncios verificados ·{' '}
              {verifierSessions.length} jornada{verifierSessions.length === 1 ? '' : 's'} registrada
              {verifierSessions.length === 1 ? '' : 's'} · Sube capturas y PDF de página completa.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenVerifierPanel}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#0b7a4b] px-4 text-xs font-extrabold text-white transition-colors hover:bg-[#09623d]"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Abrir Panel de Verificaciones</span>
          </button>
        </div>
      )}

      {/* ── 2º Filtro: Ver usuarios de tu red ── */}
      {(() => {
        const computedRows = filteredUsers.map((u) => {
          const paidInvoices = (u.invoices || []).filter(
            (inv) => inv.status === "Pagada"
          );
          const paidSum =
            paidInvoices.length > 0
              ? paidInvoices.reduce((s, inv) => s + (inv.amount || 0), 0)
              : u.totalPaid || 0;
          const paidCount =
            paidInvoices.length > 0
              ? paidInvoices.length
              : paidSum > 0
              ? 1
              : 0;
          const paidTax =
            paidInvoices.length > 0
              ? paidInvoices.reduce((s, inv) => {
                  if (typeof inv.taxAmount === "number" && inv.taxAmount >= 0) {
                    return s + inv.taxAmount;
                  }
                  const amt = inv.amount || 0;
                  return s + (amt - amt / 1.21);
                }, 0)
              : paidSum > 0
              ? paidSum - paidSum / 1.21
              : 0;
          const paidBreakdown =
            paidInvoices.length > 1
              ? paidInvoices.map((i) => formatEurCrm(i.amount)).join(" + ")
              : "";

          const eff = getEffectiveConditions(u, globalConditions);
          let commissionAmount = 0;
          let commissionCaption = "";

          if (u.role === "distribuidor" || u.role === "afiliado") {
            for (const row of ledgerRows) {
              if (row.payouts.distributor?.recipientId === u.uid) {
                commissionAmount += row.payouts.distributor.amount;
              }
              if (row.payouts.affiliate?.recipientId === u.uid) {
                commissionAmount += row.payouts.affiliate.amount;
              }
              if (row.payouts.houseHunter?.recipientId === u.uid) {
                commissionAmount += row.payouts.houseHunter.amount;
              }
            }
            const pct =
              u.role === "distribuidor"
                ? eff.conditions.distributorPct
                : eff.conditions.affiliatePct;
            commissionCaption = `${pct}% según acuerdo`;
          } else if (u.role === "cliente") {
            for (const row of ledgerRows) {
              if (row.client.uid !== u.uid) continue;
              if (effectiveViewer.role === "central") {
                commissionAmount += row.split.adminEur;
              } else {
                if (row.payouts.distributor?.recipientId === effectiveViewer.uid) {
                  commissionAmount += row.payouts.distributor.amount;
                }
                if (row.payouts.affiliate?.recipientId === effectiveViewer.uid) {
                  commissionAmount += row.payouts.affiliate.amount;
                }
              }
            }
            commissionCaption =
              effectiveViewer.role === "central"
                ? "Neto Central"
                : "Tu comisión";
          } else if (u.role === "central") {
            for (const row of ledgerRows) {
              commissionAmount += row.split.adminEur;
            }
            commissionCaption = "Neto Central";
          } else {
            commissionAmount = 0;
            commissionCaption = "Sin comisión";
          }

          return {
            user: u,
            paidSum,
            paidCount,
            paidTax,
            paidBreakdown,
            commissionAmount,
            commissionCaption,
          };
        });

        const totalFacturado = Number(
          computedRows.reduce((s, r) => s + r.paidSum, 0).toFixed(2)
        );
        const totalImpuestos = Number(
          computedRows.reduce((s, r) => s + r.paidTax, 0).toFixed(2)
        );
        const totalComisiones = Number(
          computedRows
            .reduce((s, r) => {
              if (effectiveViewer.role === "central") {
                return r.user.role === "distribuidor" || r.user.role === "afiliado"
                  ? s + r.commissionAmount
                  : s;
              }
              return r.user.role === "cliente" ? s + r.commissionAmount : s;
            }, 0)
            .toFixed(2)
        );

        return (
          <>
            <section className="mt-5 overflow-hidden rounded-xl border border-[#e2e8f0] bg-white">
              <div className="border-b border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 sm:px-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-[#06143d]">
                    Usuarios de tu red ({computedRows.length})
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <div
                      className="inline-flex rounded-lg border border-[#d6dee8] bg-white p-0.5 text-xs font-bold"
                      role="tablist"
                      aria-label="Modo de visualización de la red"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === "listado"}
                        onClick={() => setActiveTab("listado")}
                        className={`inline-flex h-7 items-center gap-1.5 rounded-md px-3 transition-colors ${
                          activeTab === "listado"
                            ? "bg-[#06143d] text-white"
                            : "text-[#4f6278] hover:text-[#06143d]"
                        }`}
                      >
                        <Users className="h-3.5 w-3.5" />
                        <span>Listado</span>
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === "arbol"}
                        onClick={() => setActiveTab("arbol")}
                        className={`inline-flex h-7 items-center gap-1.5 rounded-md px-3 transition-colors ${
                          activeTab === "arbol"
                            ? "bg-[#06143d] text-white"
                            : "text-[#4f6278] hover:text-[#06143d]"
                        }`}
                      >
                        <GitFork className="h-3.5 w-3.5" />
                        <span>Árbol</span>
                      </button>
                    </div>
                    {onRefreshCloud && (
                      <button
                        type="button"
                        onClick={onRefreshCloud}
                        disabled={isSyncingCloud}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#d6dee8] bg-white px-2.5 text-xs font-bold text-[#06143d] hover:bg-slate-50 disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${isSyncingCloud ? "animate-spin" : ""}`}
                        />
                        <span>Actualizar</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="relative lg:col-span-2">
                    <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#94a3b8]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar por nombre o correo..."
                      className="h-9 w-full rounded-lg border border-[#d6dee8] bg-white pr-3 pl-9 text-xs text-[#06143d] focus:border-[#06143d] focus:outline-none"
                    />
                  </div>

                  <select
                    aria-label="Filtrar por rol"
                    value={effectiveRoleFilter}
                    onChange={(e) => setRoleFilter(e.target.value as "all" | UserRole)}
                    className="h-9 rounded-lg border border-[#d6dee8] bg-white px-2.5 text-xs font-semibold text-[#06143d]"
                  >
                    <option value="all">Todos los roles</option>
                    {allowedChildRoles.map((r) => (
                      <option key={r} value={r}>
                        {r === "central"
                          ? "Central (Admin)"
                          : USER_ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filtrar por plan"
                    value={planFilter}
                    onChange={(e) => setPlanFilter(e.target.value as "all" | UserPlan)}
                    className="h-9 rounded-lg border border-[#d6dee8] bg-white px-2.5 text-xs font-semibold text-[#06143d]"
                  >
                    <option value="all">Todos los planes</option>
                    <option value="freemium">Freemium</option>
                    <option value="premium">Premium</option>
                  </select>

                  <select
                    aria-label="Filtrar por servicio de visitas"
                    value={serviceFilter}
                    onChange={(e) =>
                      setServiceFilter(
                        e.target.value as 'all' | 'any_visit' | 'vip' | 'per_appointment'
                      )
                    }
                    className="h-9 rounded-lg border border-[#d6dee8] bg-white px-2.5 text-xs font-semibold text-[#06143d]"
                  >
                    <option value="all">Todos los servicios</option>
                    <option value="any_visit">
                      Con visitas ({visitServiceStats.anyCount})
                    </option>
                    <option value="vip">
                      Servicio 95 € ({visitServiceStats.vipCount})
                    </option>
                    <option value="per_appointment">
                      Citas 10 € ({visitServiceStats.apptUsersCount})
                    </option>
                  </select>

                  <select
                    aria-label="Filtrar por superior"
                    value={superiorFilter}
                    onChange={(e) => setSuperiorFilter(e.target.value)}
                    className="h-9 rounded-lg border border-[#d6dee8] bg-white px-2.5 text-xs font-semibold text-[#06143d]"
                  >
                    <option value="all">Todos los superiores</option>
                    {superiorOptions.map((s) => (
                      <option key={s.uid} value={s.uid}>
                        Bajo: {s.displayName} ({USER_ROLE_LABELS[s.role]})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {activeTab === "arbol" ? (
                <div className="p-4 sm:p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e8f0] pb-3 text-xs">
                    <p className="font-semibold text-[#475569]">
                      <strong className="text-[#06143d]">Admin</strong> arriba · Coadministradores con su propia red ·{' '}
                      <strong className="text-[#0b7a4b]">Distribuidor</strong> con{' '}
                      <strong className="text-[#1d4ed8]">Verificadores (izquierda)</strong> y{' '}
                      <strong className="text-[#7c3aed]">Afiliados (derecha)</strong> → sub-afiliados y clientes.
                    </p>
                  </div>

                  {(() => {
                    const rowStatsByUid = new Map(
                      computedRows.map((r) => [r.user.uid, r])
                    );
                    const childrenOf = (parentId: string) =>
                      visibleUsers.filter((u) => u.parentId === parentId);
                    const isCoAdmin = (u: CrmUserRecord) =>
                      u.role === "central" && Boolean(u.parentId);
                    const roleBadgeText = (u: CrmUserRecord) =>
                      isCoAdmin(u)
                        ? "Coadministrador"
                        : u.role === "central"
                        ? "Administrador"
                        : u.role === "cliente"
                        ? `Cliente · ${u.plan === "premium" ? "Premium" : "Freemium"}`
                        : USER_ROLE_LABELS[u.role];
                    const roleBadgeClass = (u: CrmUserRecord) =>
                      u.role === "central"
                        ? isCoAdmin(u)
                          ? "border-[#0f766e]/25 bg-[#f0fdfa] text-[#0f766e]"
                          : "border-[#06143d]/25 bg-[#06143d] text-white"
                        : u.role === "distribuidor"
                        ? "border-[#a7f3d0] bg-[#ecfdf5] text-[#0b7a4b]"
                        : u.role === "captador"
                        ? "border-[#99f6e4] bg-[#f0fdfa] text-[#0f766e]"
                        : u.role === "verificador"
                        ? "border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]"
                        : u.role === "afiliado"
                        ? "border-[#ddd6fe] bg-[#f5f3ff] text-[#6d28d9]"
                        : "border-[#cbd5e1] bg-[#f1f5f9] text-[#334155]";

                    const renderNodeCard = (
                      node: CrmUserRecord,
                      highlight = false
                    ) => {
                      const stats = rowStatsByUid.get(node.uid);
                      const canAddUnder = getAllowedChildRoles(node.role).length > 0;
                      const paidLabel = !stats
                        ? "0,00 €"
                        : stats.paidCount === 0
                        ? "0,00 €"
                        : stats.paidCount === 1
                        ? `${formatEurCrm(stats.paidSum)} · Único`
                        : `${formatEurCrm(stats.paidSum)} · ${stats.paidCount} pagos`;

                      return (
                        <div
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs shadow-xs transition-colors hover:border-[#06143d]/40 ${
                            highlight
                              ? "border-[#06143d] bg-[#f8fafc]"
                              : "border-[#dce3ec] bg-white"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedUserId(node.uid)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${roleBadgeClass(node)}`}
                              >
                                {roleBadgeText(node)}
                              </span>
                              <span className="truncate font-extrabold text-[#06143d]">
                                {node.displayName}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-[#64748b]">
                              {node.email}
                            </p>
                          </button>

                          <div className="flex shrink-0 items-center gap-2">
                            {stats && (
                              <div className="text-right tabular-nums">
                                <p className="text-[11px] font-bold text-[#06143d]">
                                  {paidLabel}
                                </p>
                                <p className="text-[10px] font-bold text-[#0b7a4b]">
                                  Com.: {formatEurCrm(stats.commissionAmount)}
                                </p>
                              </div>
                            )}
                            {canAddUnder && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openAddChildModal(node.uid);
                                }}
                                title={`Añadir debajo de ${node.displayName}`}
                                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#ff4d36]/40 bg-[#fff4f2] px-2 text-[11px] font-extrabold text-[#ff4d36] hover:bg-[#ff4d36] hover:text-white"
                              >
                                <UserPlus className="h-3 w-3" />
                                <span className="hidden sm:inline">+</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    };

                    const renderBranch = (
                      node: CrmUserRecord,
                      visited: Set<string>
                    ) => {
                      if (visited.has(node.uid)) return null;
                      const nextVisited = new Set(visited);
                      nextVisited.add(node.uid);
                      const kids = childrenOf(node.uid).filter(
                        (k) => !nextVisited.has(k.uid)
                      );

                      // Distribuidor: VERIFICADORES a la IZQUIERDA y AFILIADOS a la DERECHA
                      if (node.role === "distribuidor") {
                        const verifiers = kids.filter(
                          (k) => k.role === "verificador" || k.role === "captador"
                        );
                        const affiliates = kids.filter(
                          (k) => k.role === "afiliado"
                        );
                        const directClients = kids.filter(
                          (k) => k.role === "cliente"
                        );

                        return (
                          <div key={node.uid} className="space-y-3">
                            {renderNodeCard(node)}

                            <div className="ml-2 grid gap-3 border-l-2 border-[#a7f3d0] pl-3 sm:ml-4 sm:grid-cols-2 sm:pl-4">
                              {/* IZQUIERDA: Verificadores */}
                              <div className="rounded-xl border border-[#bfdbfe] bg-[#eff6ff]/50 p-3">
                                <div className="mb-2 flex items-center justify-between gap-2">
                                  <p className="text-[11px] font-extrabold tracking-wide text-[#1d4ed8] uppercase">
                                    ← Izquierda · Verificadores ({verifiers.length})
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => openAddChildModal(node.uid)}
                                    className="text-[10px] font-bold text-[#1d4ed8] hover:underline"
                                  >
                                    + Verificador
                                  </button>
                                </div>
                                {verifiers.length === 0 ? (
                                  <p className="rounded-lg border border-dashed border-[#bfdbfe] bg-white/70 px-2.5 py-3 text-center text-[11px] text-[#64748b]">
                                    Sin verificadores todavía
                                  </p>
                                ) : (
                                  <div className="space-y-2.5">
                                    {verifiers.map((v) =>
                                      renderBranch(v, nextVisited)
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* DERECHA: Afiliados */}
                              <div className="rounded-xl border border-[#ddd6fe] bg-[#f5f3ff]/50 p-3">
                                <div className="mb-2 flex items-center justify-between gap-2">
                                  <p className="text-[11px] font-extrabold tracking-wide text-[#6d28d9] uppercase">
                                    Derecha · Afiliados ({affiliates.length}) →
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => openAddChildModal(node.uid)}
                                    className="text-[10px] font-bold text-[#6d28d9] hover:underline"
                                  >
                                    + Afiliado
                                  </button>
                                </div>
                                {affiliates.length === 0 ? (
                                  <p className="rounded-lg border border-dashed border-[#ddd6fe] bg-white/70 px-2.5 py-3 text-center text-[11px] text-[#64748b]">
                                    Sin afiliados todavía
                                  </p>
                                ) : (
                                  <div className="space-y-2.5">
                                    {affiliates.map((a) =>
                                      renderBranch(a, nextVisited)
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>

                            {directClients.length > 0 && (
                              <div className="ml-2 border-l-2 border-[#cbd5e1] pl-3 sm:ml-4 sm:pl-4">
                                <p className="mb-1.5 text-[10px] font-extrabold tracking-wide text-[#475569] uppercase">
                                  Clientes directos del distribuidor ({directClients.length})
                                </p>
                                <div className="grid gap-2 sm:grid-cols-2">
                                  {directClients.map((c) => (
                                    <div key={c.uid}>{renderNodeCard(c)}</div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      }

                      // Coadministrador / Verificador / Afiliado / Cliente / Admin
                      return (
                        <div key={node.uid} className="space-y-2">
                          {renderNodeCard(node, node.role === "central" && !isCoAdmin(node))}
                          {kids.length > 0 && (
                            <div
                              className={`ml-3 space-y-2 border-l-2 pl-3 sm:ml-5 sm:pl-4 ${
                                node.role === "central"
                                  ? "border-[#06143d]/25"
                                  : node.role === "captador"
                                  ? "border-[#5eead4]"
                                  : node.role === "verificador"
                                  ? "border-[#93c5fd]"
                                  : "border-[#c4b5fd]"
                              }`}
                            >
                              {kids.map((k) => renderBranch(k, nextVisited))}
                            </div>
                          )}
                        </div>
                      );
                    };

                    const topRoots = visibleUsers.filter(
                      (u) =>
                        !u.parentId ||
                        !visibleUsers.some((p) => p.uid === u.parentId)
                    );

                    if (topRoots.length === 0) {
                      return (
                        <p className="py-8 text-center text-sm text-[#64748b]">
                          No hay usuarios todavía en tu red.
                        </p>
                      );
                    }

                    return (
                      <div className="space-y-5">
                        {topRoots.map((root) => renderBranch(root, new Set()))}
                      </div>
                    );
                  })()}
                </div>
              ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#e2e8f0] bg-white text-[11px] font-bold tracking-wide text-[#475569] uppercase">
                      <th className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleSort("createdAt")}
                          className="inline-flex items-center gap-1 hover:text-[#06143d]"
                        >
                          Fecha de alta <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleSort("displayName")}
                          className="inline-flex items-center gap-1 hover:text-[#06143d]"
                        >
                          Nombre del usuario <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3">Rol</th>
                      <th className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => toggleSort("totalPaid")}
                          className="inline-flex items-center gap-1 hover:text-[#06143d]"
                        >
                          Pagos <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3 text-right">Comisión</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f1f5f9]">
                    {computedRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-10 text-center text-sm text-[#64748b]"
                        >
                          No hay usuarios que coincidan con el filtro seleccionado.
                        </td>
                      </tr>
                    ) : (
                      computedRows.map(({ user: u, paidSum, paidCount, paidBreakdown, commissionAmount, commissionCaption }) => {
                        const formattedDate = u.createdAt
                          ? new Date(u.createdAt).toLocaleDateString("es-ES")
                          : "—";

                        return (
                          <tr
                            key={u.uid}
                            onClick={() => setSelectedUserId(u.uid)}
                            className="cursor-pointer transition-colors hover:bg-[#f8fafc]"
                          >
                            <td className="px-4 py-3 whitespace-nowrap font-medium text-[#475569] tabular-nums">
                              {formattedDate}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-bold text-[#06143d]">
                                {u.displayName}
                              </p>
                              <p className="text-[11px] text-[#64748b]">
                                {u.email}
                              </p>
                              {(() => {
                                const vs = visitServiceStats.byUid.get(u.uid);
                                const apptSum = summarizeVisitAppointments(u.visitAppointments);
                                if (
                                  (!vs || (!vs.hasVipVisits && !vs.hasPerAppointment)) &&
                                  apptSum.total === 0
                                ) {
                                  return null;
                                }
                                return (
                                  <div className="mt-1 flex flex-wrap gap-1">
                                    {vs?.hasVipVisits && (
                                      <span className="inline-flex items-center rounded bg-[#ecfdf5] px-1.5 py-0.5 text-[10px] font-extrabold text-[#065f46] ring-1 ring-[#a7f3d0]">
                                        Visitas VIP · 95 €
                                      </span>
                                    )}
                                    {vs?.hasPerAppointment && (
                                      <span className="inline-flex items-center rounded bg-[#fffbeb] px-1.5 py-0.5 text-[10px] font-extrabold text-[#92400e] ring-1 ring-[#fde68a]">
                                        Citas 10 € × {vs.appointmentCount}
                                      </span>
                                    )}
                                    {apptSum.pendiente > 0 && (
                                      <span className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                                        {apptSum.pendiente} pend.
                                      </span>
                                    )}
                                    {apptSum.confirmada > 0 && (
                                      <span className="inline-flex items-center rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                                        {apptSum.confirmada} conf.
                                      </span>
                                    )}
                                    {apptSum.realizada > 0 && (
                                      <span className="inline-flex items-center rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                        {apptSum.realizada} real.
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                                  u.role === "central"
                                    ? "border-[#06143d]/20 bg-[#06143d]/5 text-[#06143d]"
                                    : u.role === "distribuidor"
                                    ? "border-[#a7f3d0] bg-[#ecfdf5] text-[#0b7a4b]"
                                    : u.role === "captador"
                                    ? "border-[#99f6e4] bg-[#f0fdfa] text-[#0f766e]"
                                    : u.role === "afiliado" || u.role === "verificador"
                                    ? "border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]"
                                    : "border-[#cbd5e1] bg-[#f1f5f9] text-[#334155]"
                                }`}
                              >
                                {USER_ROLE_LABELS[u.role]}
                                {u.role === "cliente" && (
                                  <span className="ml-1 font-semibold">
                                    · {u.plan === "premium" ? "Premium" : "Freemium"}
                                  </span>
                                )}
                              </span>
                            </td>
                            <td
                              className="px-4 py-3 text-right whitespace-nowrap tabular-nums"
                              title={paidBreakdown || undefined}
                            >
                              <p className="font-extrabold text-[#06143d]">
                                {formatEurCrm(paidSum)}
                              </p>
                              <p className="text-[11px] text-[#64748b]">
                                {paidCount === 0
                                  ? "Sin pagos"
                                  : paidCount === 1
                                  ? "Pago único"
                                  : `${paidCount} pagos`}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                              <p
                                className={`font-extrabold ${
                                  commissionAmount > 0
                                    ? "text-[#0b7a4b]"
                                    : "text-[#64748b]"
                                }`}
                              >
                                {formatEurCrm(commissionAmount)}
                              </p>
                              {commissionCaption && (
                                <p className="text-[11px] text-[#64748b]">
                                  {commissionCaption}
                                </p>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              )}
            </section>

            {/* ── Resumen inferior: Total facturado, impuestos y premios/comisiones ── */}
            <section className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[#e2e8f0] bg-white p-4">
                <p className="text-[11px] font-bold tracking-wide text-[#64748b] uppercase">
                  Total facturado por la empresa
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-[#06143d] tabular-nums">
                  {formatEurCrm(totalFacturado)}
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748b]">
                  Suma total de los pagos mostrados
                </p>
              </div>

              <div className="rounded-xl border border-[#e2e8f0] bg-white p-4">
                <p className="text-[11px] font-bold tracking-wide text-[#64748b] uppercase">
                  Total de impuestos
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-[#b45309] tabular-nums">
                  {formatEurCrm(totalImpuestos)}
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748b]">
                  IVA incluido (21% por defecto si no figura)
                </p>
              </div>

              <div className="rounded-xl border border-[#e2e8f0] bg-white p-4">
                <p className="text-[11px] font-bold tracking-wide text-[#64748b] uppercase">
                  Total de premios y comisiones (€)
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-[#0b7a4b] tabular-nums">
                  {formatEurCrm(totalComisiones)}
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748b]">
                  {effectiveViewer.role === "central"
                    ? "Total comisiones generadas por la red"
                    : "Tus comisiones acumuladas"}
                </p>
              </div>
            </section>
          </>
        );
      })()}

      {/* Modals & Drawer */}
      <CrmConditionsModal
        open={conditionsModalState.open}
        mode={conditionsModalState.mode}
        targetUser={conditionsModalState.targetUser}
        globalConditions={globalConditions}
        actorEmail={currentUserEmail}
        onClose={() =>
          setConditionsModalState({
            open: false,
            mode: 'global',
            targetUser: null,
          })
        }
        onSaveGlobal={onSaveGlobalConditions}
        onSaveUser={onSaveUserConditions}
      />

      <CrmCreateUserModal
        open={createModalOpen}
        viewerRole={effectiveViewer.role}
        viewerUid={effectiveViewer.uid}
        allVisibleUsers={visibleUsers}
        defaultParentId={createDefaultParentId}
        onClose={() => setCreateModalOpen(false)}
        onCreate={(record, openCondAfter) => {
          onCreateUser(record);
          if (openCondAfter) {
            setConditionsModalState({
              open: true,
              mode: 'user',
              targetUser: record,
            });
          }
        }}
      />

      <CrmUserDrawer
        user={selectedUser}
        allUsers={visibleUsers}
        activityEvents={activityEvents}
        globalConditions={globalConditions}
        canManageAll={canManageAll}
        onClose={() => setSelectedUserId(null)}
        onOpenConditions={(u) =>
          setConditionsModalState({
            open: true,
            mode: 'user',
            targetUser: u,
          })
        }
        onUpdateUser={onUpdateUser}
        onAddNote={onAddNote}
        onSaveVisitAppointments={onSaveVisitAppointments}
        onDeleteUser={onDeleteUser}
        verifierSessions={verifierSessions}
        verifications={Object.values(verifications)}
        creditsEnabled={creditsEnabled}
      />
    </div>
  );
}
