import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Download,
  Eye,
  KeyRound,
  Printer,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { requestPasswordReset, translateAuthError } from '../lib/auth';
import type { GuideListingContext, RentalGuideId } from '../lib/rentalGuides';
import { ProfilePremiumGuidesPanel } from './ProfilePremiumGuidesPanel';
import { SolvencyProfilePanel } from './SolvencyProfilePanel';
import {
  AppView,
  BillingInvoice,
  ListingVerificationRecord,
  PropertyListing,
  ScheduledVisit,
  SyncConfig,
  USER_PLAN_LABELS,
  USER_ROLE_HIERARCHY,
  USER_ROLE_LABELS,
  UserAccountData,
  UserListingCategory,
  UserPlan,
  UserProfile,
  UserRole,
} from '../types';
import {
  PaymentMethod,
  downloadInvoiceHtml,
  downloadInvoicesCsv,
  formatPremiumDaysLabel,
  getPremiumDaysRemaining,
} from '../lib/billing';
import { calculateCategoryPriceStats } from '../lib/listingFilters';
import { assignListingSketches } from '../lib/listingSketches';
import {
  InvoiceStatusFilter,
  canCancelDeferredInvoice,
  filterInvoicesByStatus,
  isPendingDeferredInvoice,
} from '../lib/deferredPayment';
import { ListingCard } from './ListingCard';
import { DriveBackupPanel } from './DriveBackupPanel';
import { SyncSourcePanel } from './SyncSourcePanel';
import { PromoPressurePanel } from './PromoPressurePanel';
import { BillingCheckoutDetails, InvoiceModal } from './InvoiceModal';
import { AccessPassProductId } from '../lib/store';
import { SectionHelpButton } from './SectionHelpButton';

interface AccountViewsProps {
  view: Exclude<AppView, 'buscar'>;
  allListings: PropertyListing[];
  accountData: UserAccountData;
  driveToken: string | null;
  onConnectDrive: () => Promise<void>;
  onDriveAuthExpired: () => void;
  onRestoreBackup: (data: UserAccountData, fileName: string) => void;
  onUpdateProfile: (
    profile: UserProfile,
    opts?: { previewMode?: 'admin' | 'client' }
  ) => void;
  onAddSupportMessage: (
    subject: string,
    message: string,
    routing?: { toEmail: string; toLabel: string; ccEmail?: string }
  ) => void;
  onToggleFavorite: (id: string) => void;
  onToggleCategory: (id: string, category: UserListingCategory) => void;
  onRestoreListing: (id: string, category: UserListingCategory) => void;
  noAnswerIds?: string[];
  onToggleNoAnswer?: (id: string) => void;
  onRestoreNoAnswer?: (id: string) => void;
  rejectedIds?: string[];
  onToggleRejected?: (id: string) => void;
  onRestoreRejected?: (id: string) => void;
  onOpenContact: (listing: PropertyListing) => void;
  onOpenWhatsApp: (listing: PropertyListing) => void;
  onOpenPhotos?: (listing: PropertyListing) => void;
  onOpenDescription?: (listing: PropertyListing) => void;
  onReportRented: (listing: PropertyListing) => void;
  onBackToSearch: () => void;
  onNotify: (message: string) => void;
  syncConfig: SyncConfig;
  bundledCount: number;
  isSyncing: boolean;
  onSyncFromUrl: (
    url: string,
    autoSyncEnabled: boolean,
    intervalMinutes: number
  ) => Promise<void>;
  onUpdateAutoSync: (autoSyncEnabled: boolean, intervalMinutes: number) => void;
  onImportCsvFile: (file: File) => Promise<void>;
  onResetToBundled: () => void;
  onPayInvoice: (
    invoiceId: string,
    method: PaymentMethod,
    billingDetails: BillingCheckoutDetails
  ) => void;
  onOpenFacturas: () => void;
  isAdmin: boolean;
  canEditRoleAndPlan?: boolean;
  requiresUpgrade?: boolean;
  showAddedAtInfo?: boolean;
  promoPressureLevel?: number;
  onChangePromoPressureLevel?: (level: number) => void;
  onSendTestPromoMessage?: () => void;
  onPreviewFreemium?: () => void;
  verifications?: Record<string, ListingVerificationRecord>;
  canViewVerificationProof?: (listingId: string) => boolean;
  onOpenVerificationProof?: (
    listing: PropertyListing,
    verification: ListingVerificationRecord
  ) => void;
  onLockedVerificationClick?: (listing: PropertyListing) => void;
  visitsByListingId?: Record<string, ScheduledVisit>;
  onScheduleVisit?: (listing: PropertyListing) => void;
  onOpenRentalGuide?: (guideId: RentalGuideId, context?: GuideListingContext) => void;
  onLockedGuideClick?: (guideId: RentalGuideId, context?: GuideListingContext) => void;
  onAddListingToCart?: (listing: PropertyListing) => void;
  onSelectAccessPass?: (productId: AccessPassProductId) => void;
  onCancelDeferredInvoice?: (invoiceId: string) => void;
  showBuyButton?: boolean;
  contactRouting?: {
    toEmail: string;
    toLabel: string;
    ccEmail?: string;
    note?: string;
  };
  onOpenHelp?: () => void;
  onOpenListingHelp?: () => void;
  onOpenSolvencyCertificate?: () => void;
}

const LIST_VIEW_META: Partial<
  Record<
    Exclude<AppView, 'buscar'>,
    {
      title: string;
      emptyText: string;
      category?: UserListingCategory;
      badge?: string;
    }
  >
> = {
  favoritos: {
    title: 'Mis favoritos',
    emptyText:
      'Todavía no has marcado ningún anuncio como favorito. Pulsa el corazón en el listado principal para guardarlo aquí.',
  },
  contactados: {
    title: 'Anuncios contactados',
    emptyText:
      'No tienes anuncios marcados como contactados en tu cuenta personal.',
    category: 'contacted',
    badge: 'Contactado (solo tu cuenta)',
  },
  'no-contesta': {
    title: 'No contesta',
    emptyText:
      'No tienes anuncios marcados como "No contesta" en tu cuenta personal.',
    badge: 'No contesta (solo tu cuenta)',
  },
  descartados: {
    title: 'Anuncios descartados',
    emptyText:
      'No tienes anuncios descartados. Cuando pulses "Descartar" aparecerán solo aquí para tu usuario.',
    category: 'discarded',
    badge: 'Descartado (solo tu cuenta)',
  },
  'no-disponibles': {
    title: 'Anuncios no disponibles',
    emptyText:
      'No has marcado ningún anuncio como no disponible en tu cuenta personal.',
    category: 'unavailable',
    badge: 'No disponible (solo tu cuenta)',
  },
  'me-rechaza': {
    title: 'Me rechaza',
    emptyText:
      'No tienes anuncios marcados como "Me rechaza" en tu cuenta personal.',
    badge: 'Me rechaza (solo tu cuenta)',
  },
  alquilados: {
    title: 'Anuncios alquilados',
    emptyText:
      'No has marcado ningún anuncio como alquilado en tu cuenta personal.',
    category: 'rented',
    badge: 'Alquilado (solo tu cuenta)',
  },
};

export function AccountViews({
  view,
  allListings,
  accountData,
  driveToken,
  onConnectDrive,
  onDriveAuthExpired,
  onRestoreBackup,
  onUpdateProfile,
  onAddSupportMessage,
  onToggleFavorite,
  onToggleCategory,
  onRestoreListing,
  noAnswerIds = [],
  onToggleNoAnswer,
  onRestoreNoAnswer,
  rejectedIds = [],
  onToggleRejected,
  onRestoreRejected,
  onOpenContact,
  onOpenWhatsApp,
  onOpenPhotos,
  onOpenDescription,
  onReportRented,
  onBackToSearch,
  onNotify,
  syncConfig,
  bundledCount,
  isSyncing,
  onSyncFromUrl,
  onUpdateAutoSync,
  onImportCsvFile,
  onResetToBundled,
  onPayInvoice,
  onOpenFacturas,
  isAdmin,
  canEditRoleAndPlan = false,
  requiresUpgrade = false,
  showAddedAtInfo = false,
  promoPressureLevel = 5,
  onChangePromoPressureLevel,
  onSendTestPromoMessage,
  onPreviewFreemium,
  verifications,
  canViewVerificationProof,
  onOpenVerificationProof,
  onLockedVerificationClick,
  visitsByListingId,
  onScheduleVisit,
  onOpenRentalGuide,
  onLockedGuideClick,
  onAddListingToCart,
  onSelectAccessPass,
  onCancelDeferredInvoice,
  showBuyButton = false,
  contactRouting,
  onOpenHelp,
  onOpenListingHelp,
  onOpenSolvencyCertificate,
}: AccountViewsProps) {
  const isPartnerRoleGlobal =
    accountData.profile.role === 'distribuidor' ||
    accountData.profile.role === 'afiliado' ||
    accountData.profile.role === 'verificador' ||
    accountData.profile.role === 'captador';
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [profileDraft, setProfileDraft] = useState<UserProfile>(
    accountData.profile
  );
  const [contactReason, setContactReason] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [supportSentNotice, setSupportSentNotice] = useState(false);
  const [activeInvoiceId, setActiveInvoiceId] = useState<string | null>(null);
  const [invoiceModalMode, setInvoiceModalMode] = useState<'view' | 'pay'>(
    'view'
  );
  const [invoiceAutoPrint, setInvoiceAutoPrint] = useState(false);
  const [invoiceStatusFilter, setInvoiceStatusFilter] =
    useState<InvoiceStatusFilter>('all');

  useEffect(() => {
    setProfileDraft(accountData.profile);
  }, [accountData.profile]);

  const activeInvoice: BillingInvoice | null = activeInvoiceId
    ? accountData.invoices.find((inv) => inv.id === activeInvoiceId) || null
    : null;

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    onUpdateProfile(profileDraft);
    onNotify('Datos de tu perfil actualizados.');
  };

  const CONTACT_REASON_OPTIONS: ReadonlyArray<{
    value: string;
    label: string;
    defaultSubject: string;
    placeholder: string;
  }> = [
    {
      value: 'sugerencia',
      label: 'Sugerencia',
      defaultSubject: 'Sugerencia',
      placeholder: 'Cuéntanos tu idea o cómo podemos mejorar RastreaPisos...',
    },
    {
      value: 'consulta',
      label: 'Consulta o petición',
      defaultSubject: 'Consulta o petición',
      placeholder: 'Escribe libremente tu consulta o lo que necesitas...',
    },
    {
      value: 'factura',
      label: 'Solicitar copia / duplicado de factura',
      defaultSubject: 'Solicitar copia / duplicado de factura',
      placeholder: 'Indica el número o fecha aproximada de la factura...',
    },
    {
      value: 'ayuda_cuenta',
      label: 'Ayuda con mi cuenta o búsqueda',
      defaultSubject: 'Ayuda con mi cuenta o búsqueda',
      placeholder: 'Dinos en qué te podemos ayudar con tu cuenta o filtros...',
    },
    {
      value: 'otro',
      label: 'Otro motivo (escribir libremente)',
      defaultSubject: '',
      placeholder: 'Escribe aquí libremente tu mensaje...',
    },
  ];

  const activeReasonMeta = CONTACT_REASON_OPTIONS.find(
    (opt) => opt.value === contactReason
  );

  const handleSelectContactReason = (nextValue: string) => {
    const prevPreset = activeReasonMeta?.defaultSubject || '';
    setContactReason(nextValue);
    setSupportSentNotice(false);
    const nextMeta = CONTACT_REASON_OPTIONS.find((opt) => opt.value === nextValue);
    if (!nextMeta) return;
    if (!subject.trim() || subject.trim() === prevPreset) {
      setSubject(nextMeta.defaultSubject);
    }
  };

  const handleSendSupport = (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    const routingPayload = contactRouting
      ? {
          toEmail: contactRouting.toEmail,
          toLabel: contactRouting.toLabel,
          ...(contactRouting.ccEmail ? { ccEmail: contactRouting.ccEmail } : {}),
        }
      : undefined;
    const fullSubject =
      activeReasonMeta &&
      activeReasonMeta.value !== 'otro' &&
      !subject.trim().toLowerCase().includes(activeReasonMeta.label.toLowerCase())
        ? `${activeReasonMeta.label}: ${subject.trim()}`
        : subject.trim();
    onAddSupportMessage(fullSubject, message.trim(), routingPayload);
    setContactReason('');
    setSubject('');
    setMessage('');
    setSupportSentNotice(true);
    onNotify('En breve le atenderemos. ¡Gracias!');
  };

  // Render list views (Favoritos, Contactados, Descartados, No disponibles, Alquilados)
  const listMeta = LIST_VIEW_META[view];
  if (listMeta) {
    const ids =
      view === 'favoritos'
        ? accountData.favorites
        : view === 'contactados'
        ? accountData.contacted
        : view === 'no-contesta'
        ? noAnswerIds
        : view === 'descartados'
        ? accountData.discarded
        : view === 'no-disponibles'
        ? accountData.unavailable
        : view === 'me-rechaza'
        ? rejectedIds
        : accountData.rented;

    const filteredListings = allListings.filter((l) => ids.includes(l.id));
    const listPriceStats = calculateCategoryPriceStats(filteredListings);
    const listSketchMap = assignListingSketches(filteredListings);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={onBackToSearch}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5c6f84] hover:text-[#0f2342]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al listado
            </button>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-extrabold text-[#0f2342]">
                {listMeta.title}{' '}
                <span className="font-mono text-lg font-semibold text-[#64748b] tabular-nums">
                  ({filteredListings.length})
                </span>
              </h1>
              {onOpenHelp && (
                <SectionHelpButton
                  tourId="cuenta"
                  onClick={onOpenHelp}
                  label={`Ver recorrido de ayuda para ${listMeta.title}`}
                  compact
                />
              )}
            </div>
            <p className="mt-1 text-xs text-[#5c6f84]">
              Esta lista es privada y solo afecta a tu usuario ({accountData.ownerEmail}).
            </p>
            {(listPriceStats.roomsCount > 0 || listPriceStats.rentalsCount > 0) && (
              <div className="mt-1.5 space-y-0.5 text-xs text-[#5c6f84] tabular-nums">
                {listPriceStats.roomsCount > 0 && (
                  <p>
                    <strong className="font-bold text-[#0f2342]">
                      {listPriceStats.roomsCount}
                    </strong>{' '}
                    {listPriceStats.roomsCount === 1
                      ? 'anuncio de habitación'
                      : 'anuncios de habitaciones'}
                    {listPriceStats.roomAveragePrice !== null && (
                      <span>
                        {' '}
                        · Precio medio de habitaciones:{' '}
                        <strong className="font-bold text-[#0f2342]">
                          {Math.round(listPriceStats.roomAveragePrice)} €
                        </strong>
                      </span>
                    )}
                  </p>
                )}
                {listPriceStats.rentalsCount > 0 && (
                  <p>
                    <strong className="font-bold text-[#0f2342]">
                      {listPriceStats.rentalsCount}
                    </strong>{' '}
                    {listPriceStats.rentalsCount === 1
                      ? 'anuncio de inmueble en alquiler'
                      : 'anuncios de inmuebles en alquiler'}{' '}
                    (pisos, áticos, dúplex, etc.)
                    {listPriceStats.rentalAveragePrice !== null && (
                      <span>
                        {' '}
                        · Precio medio:{' '}
                        <strong className="font-bold text-[#0f2342]">
                          {Math.round(listPriceStats.rentalAveragePrice)} €
                        </strong>
                      </span>
                    )}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {filteredListings.length === 0 ? (
          <div className="rounded-xl border border-[#dce3ec] bg-white p-10 text-center">
            <p className="mx-auto max-w-md text-sm text-[#5c6f84]">
              {listMeta.emptyText}
            </p>
            <button
              type="button"
              onClick={onBackToSearch}
              className="mt-5 h-10 rounded-lg bg-[#ff4d36] px-5 text-sm font-bold text-white hover:bg-[#e63e28]"
            >
              Ir al listado
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredListings.map((listing, index) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                isFavorite={accountData.favorites.includes(listing.id)}
                isContacted={accountData.contacted.includes(listing.id)}
                isNoAnswer={noAnswerIds.includes(listing.id)}
                isDiscarded={accountData.discarded.includes(listing.id)}
                isUnavailable={accountData.unavailable.includes(listing.id)}
                isRejected={rejectedIds.includes(listing.id)}
                isRented={accountData.rented.includes(listing.id)}
                contactedAt={accountData.contactedAt[listing.id]}
                note={accountData.notes[listing.id]}
                onToggleFavorite={onToggleFavorite}
                onToggleCategory={onToggleCategory}
                onToggleNoAnswer={onToggleNoAnswer}
                onToggleRejected={onToggleRejected}
                onOpenContact={onOpenContact}
                onOpenWhatsApp={onOpenWhatsApp}
                onOpenPhotos={onOpenPhotos}
                onOpenDescription={onOpenDescription}
                onReportRented={onReportRented}
                mode="account"
                accountCategoryLabel={listMeta.badge}
                onRestore={
                  view === 'no-contesta' && onRestoreNoAnswer
                    ? onRestoreNoAnswer
                    : view === 'me-rechaza' && onRestoreRejected
                    ? onRestoreRejected
                    : listMeta.category
                    ? (id) => onRestoreListing(id, listMeta.category!)
                    : undefined
                }
                averagePrice={
                  listing.type === 'Habitación'
                    ? listPriceStats.roomAveragePrice
                    : listPriceStats.rentalAveragePrice
                }
                sketchImageUrl={listSketchMap.get(listing.id)?.src}
                sketchFlipped={listSketchMap.get(listing.id)?.flipped}
                photoButtonVariant={index % 2 === 1 ? 'orange' : 'navy'}
                sentWhatsAppMessage={accountData.whatsappMessages?.[listing.id]}
                currentUserName={accountData.profile.displayName || ''}
                sentWhatsAppAt={accountData.whatsappSentAt?.[listing.id]}
                requiresUpgrade={requiresUpgrade}
                showRentalGuides={!requiresUpgrade}
                onOpenRentalGuide={onOpenRentalGuide}
                onLockedGuideClick={onLockedGuideClick}
                showBuyButton={showBuyButton}
                showAddedAt={showAddedAtInfo}
                verification={verifications?.[listing.id] || null}
                canViewVerificationProof={
                  canViewVerificationProof
                    ? canViewVerificationProof(listing.id)
                    : !requiresUpgrade
                }
                onOpenVerificationProof={onOpenVerificationProof}
                onLockedVerificationClick={onLockedVerificationClick}
                scheduledVisit={visitsByListingId?.[listing.id] || null}
                onScheduleVisit={onScheduleVisit}
                onAddListingToCart={onAddListingToCart}
                onSelectAccessPass={onSelectAccessPass}
                onOpenHelp={onOpenListingHelp}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // Perfil + Google Drive backup panel
  if (view === 'perfil') {
    return (
      <div className="space-y-6">
        <div>
          {!isPartnerRoleGlobal && (
            <button
              type="button"
              onClick={onBackToSearch}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5c6f84] hover:text-[#0f2342]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al listado
            </button>
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-extrabold text-[#0f2342]">
              Perfil de usuario
            </h1>
            {onOpenHelp && (
              <SectionHelpButton
                tourId="cuenta"
                onClick={onOpenHelp}
                label="Ver recorrido de ayuda para Perfil"
                compact
              />
            )}
          </div>
        </div>

        {/* Identity & 5-level hierarchy summary card */}
        {(() => {
          const isClientPreviewMode = Boolean(
            canEditRoleAndPlan &&
              !isAdmin &&
              (accountData.profile.role === 'central' ||
                accountData.profile.role === 'cliente')
          );
          const effectivePlan: UserPlan = requiresUpgrade
            ? 'freemium'
            : accountData.profile.plan;
          const isVerifierRole = accountData.profile.role === 'verificador';
          const isCaptadorRole = accountData.profile.role === 'captador';
          const isAffiliateRole = accountData.profile.role === 'afiliado';
          const isClienteSummary =
            accountData.profile.role === 'cliente' ||
            requiresUpgrade ||
            isClientPreviewMode;
          const hidePlanStateCard =
            isVerifierRole || isCaptadorRole || isAffiliateRole;
          const canViewRoleHierarchy =
            !isClienteSummary &&
            !isVerifierRole &&
            !isCaptadorRole &&
            !isAffiliateRole &&
            (isAdmin || accountData.profile.role === 'distribuidor');
          return (
            <section className="rounded-xl border border-[#dce3ec] bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="flex items-center gap-2 font-display text-lg font-extrabold text-[#0f2342]">
                    <ShieldCheck className="h-5 w-5 text-[#ff4d36]" />
                    <span>
                      {canViewRoleHierarchy
                        ? 'Estado de la cuenta y jerarquía de usuarios'
                        : 'Estado de la cuenta'}
                    </span>
                  </h3>
                  <p className="mt-1 text-sm text-[#5c6f84]">
                    {canViewRoleHierarchy ? (
                      <>
                        Resumen visible de quién está dentro, su categoría y si está en{' '}
                        <strong>Freemium Gratis</strong> o <strong>Premium</strong>.
                      </>
                    ) : isVerifierRole ? (
                      <>Resumen de tu cuenta de <strong>Verificador</strong>.</>
                    ) : isCaptadorRole ? (
                      <>Resumen de tu cuenta de <strong>Captador</strong>.</>
                    ) : isAffiliateRole ? (
                      <>Resumen de tu cuenta de <strong>Afiliado</strong>.</>
                    ) : (
                      <>
                        Resumen de tu cuenta y tu plan actual:{' '}
                        <strong>{USER_PLAN_LABELS[effectivePlan]}</strong>.
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div
                className={`mt-4 grid gap-3 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-4 text-sm sm:grid-cols-2 ${
                  isClienteSummary || hidePlanStateCard
                    ? 'lg:grid-cols-3'
                    : 'lg:grid-cols-4'
                }`}
              >
                <div>
                  <p className="text-[11px] font-bold tracking-wide text-[#64748b] uppercase">
                    USUARIO
                  </p>
                  <p className="mt-0.5 truncate font-bold text-[#06143d]">
                    {accountData.profile.displayName}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-bold tracking-wide text-[#64748b] uppercase">
                    MAIL
                  </p>
                  <p className="mt-0.5 break-all text-xs font-semibold text-[#0f2342] sm:text-sm">
                    {accountData.profile.email}
                  </p>
                </div>
                {!isClienteSummary && (
                  <div>
                    <p className="text-[11px] font-bold tracking-wide text-[#64748b] uppercase">
                      ROL
                    </p>
                    <p className="mt-0.5 font-bold text-[#06143d]">
                      {USER_ROLE_LABELS[accountData.profile.role]}
                    </p>
                  </div>
                )}
                {!hidePlanStateCard && (
                  <div>
                    <p className="text-[11px] font-bold tracking-wide text-[#64748b] uppercase">
                      ESTADO
                    </p>
                    <p
                      className={`mt-0.5 font-bold ${
                        effectivePlan === 'premium'
                          ? 'text-[#0f7a3d]'
                          : 'text-[#b45309]'
                      }`}
                    >
                      {USER_PLAN_LABELS[effectivePlan]}
                    </p>
                  </div>
                )}
              </div>

              {!isAffiliateRole && (
                <p className="mt-3 text-xs font-semibold text-[#06143d]">
                  El admin JOSE ANTONIO VALLS SERRA te dio de alta
                </p>
              )}

              {/* Vertical hierarchy: only visible to Admin, Distribuidor and Afiliado */}
              {canViewRoleHierarchy && (
                <div className="mt-5">
                  <p className="mb-2.5 text-xs font-bold tracking-wide text-[#5c6f84] uppercase">
                    Categorías de usuario (de arriba abajo)
                  </p>
                  <div className="space-y-1.5">
                    {USER_ROLE_HIERARCHY.map((item, idx) => {
                      const isCurrent = accountData.profile.role === item.role;
                      return (
                        <div
                          key={item.role}
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-sm transition-colors ${
                            isCurrent
                              ? 'border-[#ff4d36] bg-[#fff4f2]'
                              : 'border-[#e6ecf2] bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="w-5 font-mono text-xs font-bold text-[#64748b] tabular-nums">
                              {idx + 1}.
                            </span>
                            <span className="font-bold text-[#06143d]">
                              {item.label}
                            </span>
                            {isCurrent && (
                              <span className="rounded bg-[#ff4d36] px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                                Tu rol actual
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-[#5c6f84]">
                            {item.description}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          );
        })()}

        <SolvencyProfilePanel
          onOpenCertificateView={onOpenSolvencyCertificate}
          onNotify={onNotify}
        />

        {!requiresUpgrade && (
          <ProfilePremiumGuidesPanel onOpenGuide={onOpenRentalGuide} />
        )}

        {isAdmin && (
          <SyncSourcePanel
            syncConfig={syncConfig}
            activeListingsCount={allListings.length}
            bundledCount={bundledCount}
            isSyncing={isSyncing}
            onSyncFromUrl={onSyncFromUrl}
            onUpdateAutoSync={onUpdateAutoSync}
            onImportCsvFile={onImportCsvFile}
            onResetToBundled={onResetToBundled}
          />
        )}

        {isAdmin && onChangePromoPressureLevel && (
          <PromoPressurePanel
            level={promoPressureLevel}
            onChangeLevel={onChangePromoPressureLevel}
            onSendTestMessage={onSendTestPromoMessage}
            onPreviewFreemium={onPreviewFreemium}
          />
        )}

        {isAdmin && (
          <DriveBackupPanel
            accountData={accountData}
            driveToken={driveToken}
            onConnectDrive={onConnectDrive}
            onDriveAuthExpired={onDriveAuthExpired}
            onRestoreBackup={onRestoreBackup}
            onNotify={onNotify}
          />
        )}

        <form
          onSubmit={handleSaveProfile}
          className="rounded-xl border border-[#dce3ec] bg-white p-5 sm:p-6"
        >
          <h3 className="font-display text-lg font-extrabold text-[#0f2342]">
            Datos personales y de facturación
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-name"
                className="mb-1.5 block text-xs font-semibold text-[#0f2342]"
              >
                Nombre completo
              </label>
              <input
                id="profile-name"
                type="text"
                value={profileDraft.displayName}
                onChange={(e) =>
                  setProfileDraft({ ...profileDraft, displayName: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="mb-1.5 block text-xs font-semibold text-[#0f2342]"
              >
                Correo electrónico
              </label>
              <input
                id="profile-email"
                type="email"
                readOnly
                value={profileDraft.email}
                className="h-10 w-full rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 text-sm text-[#5c6f84]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="mb-1.5 block text-xs font-semibold text-[#0f2342]"
              >
                Teléfono
              </label>
              <input
                id="profile-phone"
                type="tel"
                value={profileDraft.phone}
                onChange={(e) =>
                  setProfileDraft({ ...profileDraft, phone: e.target.value })
                }
                placeholder="+34 600 000 000"
                className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-province"
                className="mb-1.5 block text-xs font-semibold text-[#0f2342]"
              >
                Provincia habitual
              </label>
              <input
                id="profile-province"
                type="text"
                value={profileDraft.preferredProvince}
                onChange={(e) =>
                  setProfileDraft({
                    ...profileDraft,
                    preferredProvince: e.target.value,
                  })
                }
                className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-taxid"
                className="mb-1.5 block text-xs font-semibold text-[#0f2342]"
              >
                NIF / CIF
              </label>
              <input
                id="profile-taxid"
                type="text"
                value={profileDraft.taxId}
                onChange={(e) =>
                  setProfileDraft({ ...profileDraft, taxId: e.target.value })
                }
                placeholder="Opcional para facturas"
                className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-address"
                className="mb-1.5 block text-xs font-semibold text-[#0f2342]"
              >
                Dirección fiscal
              </label>
              <input
                id="profile-address"
                type="text"
                value={profileDraft.billingAddress}
                onChange={(e) =>
                  setProfileDraft({
                    ...profileDraft,
                    billingAddress: e.target.value,
                  })
                }
                placeholder="Calle, número, localidad"
                className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
              />
            </div>

            {/* Clave y modificación por correo — visible en TODOS los perfiles */}
            <div className="sm:col-span-2">
              <label
                htmlFor="profile-password-mask"
                className="mb-1.5 block text-xs font-semibold text-[#0f2342]"
              >
                Clave
              </label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  id="profile-password-mask"
                  type="password"
                  readOnly
                  value="••••••••••"
                  aria-label="Clave protegida"
                  className="h-10 min-w-0 flex-1 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 text-sm font-semibold text-[#5c6f84]"
                />
                <button
                  type="button"
                  disabled={isSendingReset}
                  onClick={() => {
                    const targetEmail = (
                      accountData.profile.email ||
                      profileDraft.email ||
                      ''
                    ).trim();
                    setResetFeedback(null);
                    setIsSendingReset(true);
                    void requestPasswordReset(targetEmail)
                      .then(() => {
                        const msg = `Te hemos enviado un correo a ${targetEmail} con el enlace para modificar o restaurar tu clave.`;
                        setResetFeedback({ type: 'success', text: msg });
                        onNotify(msg);
                      })
                      .catch((err) => {
                        const msg = translateAuthError(err);
                        setResetFeedback({ type: 'error', text: msg });
                      })
                      .finally(() => {
                        setIsSendingReset(false);
                      });
                  }}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#0f2342] bg-white px-4 text-xs font-bold text-[#0f2342] transition-colors hover:bg-[#0f2342] hover:text-white disabled:opacity-60"
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {isSendingReset ? 'Enviando correo...' : 'Modificar clave'}
                  </span>
                </button>
              </div>
              <p className="mt-1 text-[11px] text-[#64748b]">
                Al pulsar <strong>Modificar clave</strong> enviamos un correo a{' '}
                <strong>{accountData.profile.email}</strong> para cambiar o
                restaurar tu contraseña de forma segura.
              </p>
              {resetFeedback && (
                <p
                  role="status"
                  className={`mt-1.5 rounded-lg border px-3 py-2 text-xs font-medium ${
                    resetFeedback.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-red-200 bg-red-50 text-red-700'
                  }`}
                >
                  {resetFeedback.text}
                </p>
              )}
            </div>

            {/* Sección ¿Quién lo dio de alta? */}
            <div className="sm:col-span-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
              <p className="text-xs font-extrabold uppercase tracking-wide text-[#0f2342]">
                ¿Quién lo dio de alta?
              </p>
              <p className="mt-1.5 text-sm font-semibold text-[#06143d]">
                El admin JOSE ANTONIO VALLS SERRA te dio de alta
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#64748b]">
                Solo un usuario superior puede crear cuentas de equipo (Distribuidor, Afiliado o Verificador).
              </p>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              className="h-10 rounded-lg bg-[#ff4d36] px-6 text-sm font-bold text-white transition-colors hover:bg-[#e63e28]"
            >
              Guardar perfil
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Facturas / Cobros
  if (view === 'facturas') {
    const isPartnerRole =
      accountData.profile.role === 'distribuidor' ||
      accountData.profile.role === 'afiliado' ||
      accountData.profile.role === 'verificador' ||
      accountData.profile.role === 'captador';
    const pendingInvoices = accountData.invoices.filter(
      (inv) => inv.status === 'Pendiente'
    );
    const paidInvoices = accountData.invoices.filter(
      (inv) => inv.status === 'Pagada'
    );
    const pendingTotal = pendingInvoices.reduce((s, i) => s + i.amount, 0);
    const paidTotal = paidInvoices.reduce((s, i) => s + i.amount, 0);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            {!isPartnerRole && (
              <button
                type="button"
                onClick={onBackToSearch}
                className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5c6f84] hover:text-[#0f2342]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Volver al listado
              </button>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="font-display text-2xl font-extrabold text-[#0f2342]">
                {isPartnerRole ? 'Cobros' : 'Facturas'}
              </h1>
              {onOpenHelp && (
                <SectionHelpButton
                  tourId="cuenta"
                  onClick={onOpenHelp}
                  label={`Ver recorrido de ayuda para ${isPartnerRole ? 'Cobros' : 'Facturas'}`}
                  compact
                />
              )}
              {(() => {
                const isClientPreviewMode = Boolean(
                  canEditRoleAndPlan &&
                    !isAdmin &&
                    (accountData.profile.role === 'central' ||
                      accountData.profile.role === 'cliente')
                );
                const isClienteRole =
                  accountData.profile.role === 'cliente' || isClientPreviewMode;
                const daysLeft =
                  requiresUpgrade ||
                  accountData.profile.plan !== 'premium' ||
                  !isClienteRole
                    ? null
                    : getPremiumDaysRemaining(
                        accountData.profile.plan,
                        accountData.invoices
                      );
                if (daysLeft === null) return null;
                return (
                  <span className="text-xs font-extrabold tracking-tight text-[#e87a1a] uppercase tabular-nums sm:text-[13px]">
                    {formatPremiumDaysLabel(daysLeft)}
                  </span>
                );
              })()}
            </div>
            <p className="mt-1 text-sm text-[#5c6f84]">
              Consulta, imprime y descarga{' '}
              {isPartnerRole ? 'los cobros' : 'las facturas'} de tu cuenta (
              {accountData.ownerEmail}).
            </p>
          </div>
        </div>

        {/* Summary strip */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#dce3ec] bg-white p-4">
            <p className="text-xs font-bold tracking-wide text-[#64748b] uppercase">
              {isPartnerRole ? 'Pendiente de cobro' : 'Pendiente de abonar'}
            </p>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="font-display text-2xl font-extrabold text-[#b45309] tabular-nums">
                {pendingTotal.toFixed(2)} €
              </span>
              <span className="text-xs font-semibold text-[#5c6f84] tabular-nums">
                {pendingInvoices.length}{' '}
                {isPartnerRole
                  ? pendingInvoices.length === 1
                    ? 'cobro'
                    : 'cobros'
                  : pendingInvoices.length === 1
                  ? 'factura'
                  : 'facturas'}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-[#dce3ec] bg-white p-4">
            <p className="text-xs font-bold tracking-wide text-[#64748b] uppercase">
              {isPartnerRole ? 'Total cobrado' : 'Total abonado'}
            </p>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="font-display text-2xl font-extrabold text-[#0b7a4b] tabular-nums">
                {paidTotal.toFixed(2)} €
              </span>
              <span className="text-xs font-semibold text-[#5c6f84] tabular-nums">
                {paidInvoices.length}{' '}
                {isPartnerRole
                  ? paidInvoices.length === 1
                    ? 'cobrado'
                    : 'cobrados'
                  : paidInvoices.length === 1
                  ? 'abonada'
                  : 'abonadas'}
              </span>
            </div>
          </div>
        </div>

        {/* Highlighted pending invoices block */}
        {pendingInvoices.length > 0 && (
          <section className="space-y-3">
            {pendingInvoices.map((inv) => {
              const isDeferredPending = isPendingDeferredInvoice(inv);
              return (
                <div
                  key={inv.id}
                  className={`flex flex-col gap-4 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between ${
                    isDeferredPending
                      ? 'border-[#7dd3fc] bg-[#f0f9ff]'
                      : 'border-amber-300 bg-amber-50/70'
                  }`}
                >
                  <div className="space-y-1">
                    <p
                      className={`font-mono text-xs font-bold ${
                        isDeferredPending ? 'text-[#005a91]' : 'text-[#92400e]'
                      }`}
                    >
                      {isDeferredPending
                        ? 'PENDIENTE DE RESERVA · DIFERIDO'
                        : isPartnerRole
                        ? 'PENDIENTE DE COBRO'
                        : 'PENDIENTE DE PAGO'}{' '}
                      · {inv.number}
                    </p>
                    <h2 className="font-display text-lg font-extrabold text-[#06143d]">
                      {inv.concept}
                    </h2>
                    <p className="text-xs text-[#5c6f84] tabular-nums">
                      Emitida: {inv.date}
                      {inv.dueDate ? ` · Vence: ${inv.dueDate}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-display text-2xl font-extrabold text-[#06143d] tabular-nums">
                      {inv.amount.toFixed(2)} €
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveInvoiceId(inv.id);
                        setInvoiceModalMode('view');
                        setInvoiceAutoPrint(false);
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#cfd6df] bg-white px-3.5 text-xs font-bold text-[#0f2342] hover:bg-slate-50"
                    >
                      <Eye className="h-4 w-4" />
                      <span>Ver</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveInvoiceId(inv.id);
                        setInvoiceModalMode('view');
                        setInvoiceAutoPrint(true);
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#cfd6df] bg-white px-3.5 text-xs font-bold text-[#0f2342] hover:bg-slate-50"
                    >
                      <Printer className="h-4 w-4" />
                      <span>Imprimir</span>
                    </button>
                    {!isPartnerRole && canCancelDeferredInvoice(inv) && onCancelDeferredInvoice && (
                      <button
                        type="button"
                        data-testid={`cancel-deferred-invoice-${inv.id}`}
                        onClick={() => onCancelDeferredInvoice(inv.id)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#fca5a5] bg-white px-3.5 text-xs font-bold text-[#b91c1c] hover:bg-[#fef2f2]"
                      >
                        <Trash2 className="h-4 w-4" />
                        <span>Cancelar diferido</span>
                      </button>
                    )}
                    {!isPartnerRole && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveInvoiceId(inv.id);
                          setInvoiceModalMode('pay');
                          setInvoiceAutoPrint(false);
                        }}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#ff4d36] px-4 text-xs font-bold text-white hover:bg-[#e63e28]"
                      >
                        <CreditCard className="h-4 w-4" />
                        <span>{isDeferredPending ? 'Ya reservado · Pagar' : 'Pagar'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* Full invoice history list with filter tabs and Ver / Imprimir / Descargar / Pagar actions */}
        <section className="rounded-xl border border-[#dce3ec] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-extrabold text-[#0f2342]">
                {isPartnerRole ? 'Listado de cobros' : 'Listado de facturas'}
              </h2>
              <p className="mt-0.5 text-xs text-[#64748b]">
                Consulta, imprime, descarga y gestiona{' '}
                {isPartnerRole ? 'tus cobros' : 'tus facturas'}.
              </p>
            </div>

            {accountData.invoices.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-[#dce3ec] bg-[#f8fafc] p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setInvoiceStatusFilter('all')}
                    className={`rounded-md px-2.5 py-1 transition-colors ${
                      invoiceStatusFilter === 'all'
                        ? 'bg-white text-[#0f2342] shadow-xs'
                        : 'text-[#5c6f84] hover:text-[#0f2342]'
                    }`}
                  >
                    {isPartnerRole ? 'Todos' : 'Todas'} ({accountData.invoices.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvoiceStatusFilter('pending')}
                    className={`rounded-md px-2.5 py-1 transition-colors ${
                      invoiceStatusFilter === 'pending'
                        ? 'bg-white text-[#92400e] shadow-xs'
                        : 'text-[#5c6f84] hover:text-[#0f2342]'
                    }`}
                  >
                    Pendientes ({pendingInvoices.length})
                  </button>
                  {!isPartnerRole && (
                    <button
                      type="button"
                      data-testid="invoice-filter-deferred-pending"
                      onClick={() => setInvoiceStatusFilter('deferred_pending')}
                      className={`rounded-md px-2.5 py-1 transition-colors ${
                        invoiceStatusFilter === 'deferred_pending'
                          ? 'bg-white text-[#005a91] shadow-xs'
                          : 'text-[#5c6f84] hover:text-[#0f2342]'
                      }`}
                    >
                      Pendientes de reserva (
                      {filterInvoicesByStatus(accountData.invoices, 'deferred_pending').length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setInvoiceStatusFilter('paid')}
                    className={`rounded-md px-2.5 py-1 transition-colors ${
                      invoiceStatusFilter === 'paid'
                        ? 'bg-white text-[#0b7a4b] shadow-xs'
                        : 'text-[#5c6f84] hover:text-[#0f2342]'
                    }`}
                  >
                    {isPartnerRole ? 'Cobrados' : 'Abonadas'} ({paidInvoices.length})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    downloadInvoicesCsv(accountData.invoices);
                    onNotify(
                      isPartnerRole
                        ? 'Listado de cobros exportado en CSV.'
                        : 'Listado de facturas exportado en CSV.'
                    );
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#cfd6df] bg-white px-3 text-xs font-bold text-[#0f2342] hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Exportar CSV</span>
                </button>
              </div>
            )}
          </div>

          {(() => {
            const filteredInvoices = filterInvoicesByStatus(
              accountData.invoices,
              invoiceStatusFilter
            );

            if (filteredInvoices.length === 0) {
              return (
                <div className="py-6 text-center">
                  <p className="text-sm font-semibold text-[#0f2342]">
                    No hay {isPartnerRole ? 'cobros' : 'facturas'} en esta vista
                  </p>
                  <p className="mt-1 text-xs text-[#5c6f84]">
                    Cambia el filtro superior para consultar el resto de{' '}
                    {isPartnerRole ? 'cobros' : 'facturas'}.
                  </p>
                </div>
              );
            }

            return (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full table-auto text-left text-xs">
                  <thead className="border-b border-[#e6ecf2] text-[11px] font-bold text-[#5c6f84]">
                    <tr>
                      <th className="py-2.5 pr-2">Número</th>
                      <th className="py-2.5 pr-2">Fecha</th>
                      <th className="py-2.5 pr-2">Concepto</th>
                      <th className="py-2.5 pr-2 text-right">Importe</th>
                      <th className="py-2.5 pr-2">Estado</th>
                      <th className="py-2.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef2f6]">
                    {filteredInvoices.map((inv) => {
                      const isPaid = inv.status === 'Pagada';
                      return (
                        <tr key={inv.id}>
                          <td className="py-2.5 pr-2 font-mono text-[11px] font-semibold whitespace-nowrap text-[#06143d]">
                            {inv.number}
                          </td>
                          <td className="py-2.5 pr-2 text-[11px] whitespace-nowrap tabular-nums text-[#4f6278]">
                            {inv.date}
                          </td>
                          <td className="min-w-0 max-w-[230px] py-2.5 pr-2 leading-snug break-words text-[#0f2342]">
                            <span>{inv.concept}</span>
                            {isPaid && inv.paidAt && (
                              <span className="block text-[10.5px] text-[#64748b] tabular-nums">
                                {isPartnerRole ? 'Cobrado el' : 'Abonada el'}{' '}
                                {new Date(inv.paidAt).toLocaleDateString('es-ES')}
                                {inv.paymentMethod
                                  ? ` · ${inv.paymentMethod}`
                                  : ''}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pr-2 text-right text-xs font-semibold whitespace-nowrap tabular-nums text-[#06143d]">
                            {inv.amount.toFixed(2)} €
                          </td>
                          <td className="py-2.5 pr-2 whitespace-nowrap">
                            <span
                              className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-bold ${
                                isPaid
                                  ? 'bg-[#e6f7ef] text-[#0b7a4b]'
                                  : isPendingDeferredInvoice(inv)
                                  ? 'bg-[#e0f2fe] text-[#005a91]'
                                  : 'bg-[#fef3c7] text-[#92400e]'
                              }`}
                            >
                              {isPaid
                                ? isPartnerRole
                                  ? 'Cobrado'
                                  : 'Abonada'
                                : isPendingDeferredInvoice(inv)
                                ? 'Pend. reserva'
                                : 'Pendiente'}
                            </span>
                          </td>
                          <td className="py-2.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveInvoiceId(inv.id);
                                  setInvoiceModalMode('view');
                                  setInvoiceAutoPrint(false);
                                }}
                                aria-label={isPartnerRole ? 'Ver cobro' : 'Ver factura'}
                                title={isPartnerRole ? 'Ver cobro' : 'Ver factura'}
                                className="inline-flex h-7 items-center gap-1 rounded-md border border-[#cfd6df] bg-white px-2 text-[11px] font-bold text-[#0f2342] hover:bg-slate-50"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>Ver</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveInvoiceId(inv.id);
                                  setInvoiceModalMode('view');
                                  setInvoiceAutoPrint(true);
                                }}
                                aria-label="Imprimir o guardar en PDF"
                                title="Imprimir o guardar en PDF"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#cfd6df] bg-white text-[#0f2342] hover:bg-slate-50"
                              >
                                <Printer className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  void downloadInvoiceHtml(
                                    inv,
                                    accountData.profile
                                  ).then(() => {
                                    onNotify(
                                      isPartnerRole
                                        ? `Cobro ${inv.number} descargado.`
                                        : `Factura ${inv.number} descargada.`
                                    );
                                  });
                                }}
                                aria-label={
                                  isPartnerRole
                                    ? 'Descargar cobro'
                                    : 'Descargar factura'
                                }
                                title={
                                  isPartnerRole
                                    ? 'Descargar cobro'
                                    : 'Descargar factura'
                                }
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#cfd6df] bg-white text-[#0f2342] hover:bg-slate-50"
                              >
                                <Download className="h-3.5 w-3.5" />
                              </button>
                              {!isPaid && !isPartnerRole && canCancelDeferredInvoice(inv) && onCancelDeferredInvoice && (
                                <button
                                  type="button"
                                  aria-label="Cancelar pago en diferido pendiente"
                                  title="Cancelar pago en diferido pendiente"
                                  onClick={() => onCancelDeferredInvoice(inv.id)}
                                  className="inline-flex h-7 items-center gap-1 rounded-md border border-[#fca5a5] bg-white px-2 text-[11px] font-bold text-[#b91c1c] hover:bg-[#fef2f2]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Cancelar</span>
                                </button>
                              )}
                              {!isPaid && !isPartnerRole && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveInvoiceId(inv.id);
                                    setInvoiceModalMode('pay');
                                    setInvoiceAutoPrint(false);
                                  }}
                                  aria-label="Pagar factura"
                                  title="Pagar factura"
                                  className="inline-flex h-7 items-center gap-1 rounded-md bg-[#ff4d36] px-2 text-[11px] font-bold text-white hover:bg-[#e63e28]"
                                >
                                  <CreditCard className="h-3.5 w-3.5" />
                                  <span>Pagar</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </section>

        <InvoiceModal
          invoice={activeInvoice}
          mode={invoiceModalMode}
          profile={accountData.profile}
          autoPrint={invoiceAutoPrint}
          onAutoPrintHandled={() => setInvoiceAutoPrint(false)}
          onClose={() => {
            setActiveInvoiceId(null);
            setInvoiceAutoPrint(false);
          }}
          onSwitchToPay={() => {
            setInvoiceAutoPrint(false);
            setInvoiceModalMode('pay');
          }}
          onConfirmPay={(invoiceId, method, billingDetails) => {
            onPayInvoice(invoiceId, method, billingDetails);
            setInvoiceAutoPrint(false);
            setInvoiceModalMode('view');
          }}
        />
      </div>
    );
  }

  // Contactar
  const mailtoHref = contactRouting
    ? `mailto:${encodeURIComponent(contactRouting.toEmail)}?${new URLSearchParams({
        ...(contactRouting.ccEmail ? { cc: contactRouting.ccEmail } : {}),
        ...(subject.trim() ? { subject: subject.trim() } : {}),
        ...(message.trim() ? { body: message.trim() } : {}),
      }).toString()}`
    : null;

  return (
    <div className="space-y-6">
      <div>
        {!isPartnerRoleGlobal && (
          <button
            type="button"
            onClick={onBackToSearch}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5c6f84] hover:text-[#0f2342]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver al listado
          </button>
        )}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-2xl font-extrabold text-[#0f2342]">
            Contactar
          </h1>
          {onOpenHelp && (
            <SectionHelpButton
              tourId="cuenta"
              onClick={onOpenHelp}
              label="Ver recorrido de ayuda para Contactar"
              compact
            />
          )}
        </div>
        <p className="mt-1 text-sm text-[#5c6f84]">
          Envíanos una sugerencia, consulta o petición y te ayudamos.
        </p>
      </div>

      <form
        onSubmit={handleSendSupport}
        className="rounded-xl border border-[#dce3ec] bg-white p-5 sm:p-6"
      >
        <div className="space-y-4">
          {contactRouting && (
            <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4 text-xs">
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <p className="font-bold tracking-wide text-[#64748b] uppercase">
                    Para (destinatario fijo)
                  </p>
                  <p className="mt-0.5 font-extrabold text-[#06143d]">
                    {contactRouting.toLabel}
                  </p>
                  <p className="text-[#4f6278] break-all">
                    {contactRouting.toEmail}
                  </p>
                </div>
                {contactRouting.ccEmail && (
                  <div>
                    <p className="font-bold tracking-wide text-[#64748b] uppercase">
                      En copia (CC)
                    </p>
                    <p className="mt-0.5 font-extrabold text-[#06143d]">
                      Admin (Central)
                    </p>
                    <p className="text-[#4f6278] break-all">
                      {contactRouting.ccEmail}
                    </p>
                  </div>
                )}
              </div>
              {contactRouting.note && (
                <p className="mt-2.5 border-t border-[#e2e8f0] pt-2 text-[11px] text-[#5c6f84]">
                  {contactRouting.note}
                </p>
              )}
            </div>
          )}

          {supportSentNotice && (
            <div
              role="status"
              data-testid="support-sent-banner"
              className="flex items-center gap-2.5 rounded-xl border border-[#86efac] bg-[#ecfdf5] px-4 py-3 text-sm font-bold text-[#065f46]"
            >
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0b7a4b]" aria-hidden="true" />
              <span>En breve le atenderemos. ¡Gracias!</span>
            </div>
          )}

          <div>
            <label
              htmlFor="support-reason"
              className="mb-1.5 block text-xs font-semibold text-[#0f2342]"
            >
              Motivo del mensaje
            </label>
            <select
              id="support-reason"
              data-testid="support-reason-select"
              value={contactReason}
              onChange={(e) => handleSelectContactReason(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm font-medium text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
            >
              <option value="">Elige una opción…</option>
              {CONTACT_REASON_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="support-subject"
              className="mb-1.5 block text-xs font-semibold text-[#0f2342]"
            >
              Asunto
            </label>
            <input
              id="support-subject"
              type="text"
              required
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                if (supportSentNotice) setSupportSentNotice(false);
              }}
              placeholder="Ej.: Sugerencia, consulta o petición"
              className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="support-message"
              className="mb-1.5 block text-xs font-semibold text-[#0f2342]"
            >
              Mensaje
            </label>
            <textarea
              id="support-message"
              rows={4}
              required
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (supportSentNotice) setSupportSentNotice(false);
              }}
              placeholder={
                activeReasonMeta?.placeholder ||
                'Escribe libremente tu sugerencia, consulta o petición...'
              }
              className="w-full rounded-lg border border-[#cfd6df] bg-white px-3 py-2 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {mailtoHref && (
              <a
                href={mailtoHref}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#0f2342] bg-white px-4 text-xs font-bold text-[#0f2342] transition-colors hover:bg-[#0f2342] hover:text-white"
              >
                Abrir en mi correo
              </a>
            )}
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#ff4d36] px-5 text-sm font-bold text-white hover:bg-[#e63e28]"
            >
              <Send className="h-4 w-4" />
              Enviar mensaje
            </button>
          </div>
        </div>
      </form>

      {accountData.supportMessages.length > 0 && (
        <section className="rounded-xl border border-[#dce3ec] bg-white p-5 sm:p-6">
          <h3 className="font-display text-base font-bold text-[#0f2342]">
            Tus mensajes enviados
          </h3>
          <div className="mt-3 divide-y divide-[#eef2f6]">
            {accountData.supportMessages.map((msg) => (
              <div key={msg.id} className="py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#0f2342]">
                    {msg.subject}
                  </p>
                  <span className="text-xs text-[#64748b] tabular-nums">
                    {new Date(msg.createdAt).toLocaleString('es-ES')}
                  </span>
                </div>
                {(msg.toEmail || msg.ccEmail) && (
                  <p className="mt-0.5 text-[11px] font-semibold text-[#475569]">
                    {msg.toEmail && (
                      <span>
                        Para: {msg.toLabel ? `${msg.toLabel} (${msg.toEmail})` : msg.toEmail}
                      </span>
                    )}
                    {msg.ccEmail && <span> · CC: {msg.ccEmail}</span>}
                  </p>
                )}
                <p className="mt-1 text-xs leading-relaxed text-[#5c6f84]">
                  {msg.message}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
