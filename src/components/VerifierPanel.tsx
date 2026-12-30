import { ChangeEvent, ClipboardEvent, DragEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ClipboardPaste,
  Clock,
  Cloud,
  CloudOff,
  Download,
  ExternalLink,
  Eye,
  FileText,
  ImagePlus,
  MessageCircle,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Square,
  Trash2,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  ListingVerificationRecord,
  PropertyListing,
  VERIFICATION_PROOF_KIND_LABELS,
  VERIFICATION_STATUS_LABELS,
  VerificationProofImage,
  VerificationProofKind,
  VerificationStatus,
  VerifierSession,
} from '../types';
import {
  CloudWriteResult,
  compressScreenshotFile,
  dataUrlToBlob,
  deleteVerificationDraft,
  extractPortalRefFromUrl,
  fetchProofsForListingFromFirestore,
  formatDurationMs,
  formatExactTimestampEs,
  formatStopwatchMs,
  getSessionDurationMs,
  inferPortalName,
  isPdfFile,
  isPdfProofDataUrl,
  loadProofsForListingFromIdb,
  loadVerificationDraft,
  maskPhoneForBadge,
  readPdfProofFile,
  saveVerificationDraft,
} from '../lib/verifications';
import {
  formatRastreaReference,
  getOwnerDisplayName,
  normalizeSafeListingUrl,
} from '../lib/listingFilters';
import { SectionHelpButton } from './SectionHelpButton';
import {
  VERIFIER_DEFAULT_WHATSAPP_MESSAGE,
  VERIFIER_SECOND_TAB_DELAY_MS,
  VERIFIER_WA_RESULT_EVENT,
  buildVerifierLaunchTargets,
  buildVerifierWhatsAppUrl,
  extractPastedImageSource,
  formatWhatsAppReplyCaption,
  isFullPageScreenshotProof,
  isWhatsAppReplyProof,
  isWhatsAppSentProof,
  notifyVerifierWaResult,
  openVerifierTabs,
  openVerifierWhatsAppTab,
} from '../lib/verifierActions';
import { sanitizeVerifierObservations } from '../lib/verifierObservations';
import { VerifierObservationsEditor } from './VerifierObservationsEditor';

export interface QuickVerifyRequest {
  listing: PropertyListing;
  startedAtIso: string;
  startedEpochMs: number;
  waBlocked: boolean;
  nonce: number;
}

type VerifierTab = 'listado' | 'verificadas' | 'jornadas';

interface VerifierPanelProps {
  currentUserUid: string;
  currentUserName: string;
  currentUserEmail: string;
  listings: PropertyListing[];
  verifications: Record<string, ListingVerificationRecord>;
  sessions: VerifierSession[];
  adClickTimestamps: Record<string, string>;
  localProofsByListing: Record<string, VerificationProofImage[]>;
  isAdmin: boolean;
  onBackToSearch: () => void;
  onStartSession: () => VerifierSession;
  onEndSession: (sessionId: string, notes?: string) => void;
  onRecordAdClick: (listing: PropertyListing) => string; // returns clickedAt ISO
  onSaveVerification: (
    record: ListingVerificationRecord,
    newProofs: VerificationProofImage[],
    listingPatch?: Partial<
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
    >
  ) => Promise<void>;
  onDeleteProof: (listingId: string, proofId: string) => void;
  onOpenProofModal: (verification: ListingVerificationRecord, listingTitle?: string) => void;
  cloudSyncStatus?: CloudWriteResult;
  onSyncAllToCloud?: () => Promise<void>;
  onSendVerificationEmail?: () => Promise<void>;
  onRefreshEmailVerified?: () => Promise<void>;
  onConnectFirebase?: () => Promise<void>;
  initialQuickVerifyRequest?: QuickVerifyRequest | null;
  onClearQuickVerifyRequest?: () => void;
  onOpenHelp?: () => void;
}

export function VerifierPanel({
  currentUserUid,
  currentUserName,
  currentUserEmail,
  listings,
  verifications,
  sessions,
  adClickTimestamps,
  localProofsByListing,
  isAdmin,
  onBackToSearch,
  onStartSession,
  onEndSession,
  onRecordAdClick,
  onSaveVerification,
  onDeleteProof,
  onOpenProofModal,
  cloudSyncStatus,
  onSyncAllToCloud,
  onSendVerificationEmail,
  onRefreshEmailVerified,
  onConnectFirebase,
  initialQuickVerifyRequest = null,
  onClearQuickVerifyRequest,
  onOpenHelp,
}: VerifierPanelProps) {
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [emailActionBusy, setEmailActionBusy] = useState(false);
  const [emailActionMsg, setEmailActionMsg] = useState('');
  const [tab, setTab] = useState<VerifierTab>('listado');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pendiente' | VerificationStatus>('all');
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [visibleCount, setVisibleCount] = useState(40);
  const [endNotes, setEndNotes] = useState('');
  const [showEndModal, setShowEndModal] = useState(false);

  // Modal state for registering/editing a verification
  const [editingListing, setEditingListing] = useState<PropertyListing | null>(null);
  const [formStatus, setFormStatus] = useState<VerificationStatus>('publicado');
  const [formPortalRef, setFormPortalRef] = useState('');
  const [formCheckedUrl, setFormCheckedUrl] = useState('');
  const [formPhoneConfirmed, setFormPhoneConfirmed] = useState(true);
  const [formSeenPhone, setFormSeenPhone] = useState('');
  const [formNameConfirmed, setFormNameConfirmed] = useState(true);
  const [formSeenName, setFormSeenName] = useState('');
  const [formHasUrlVisible, setFormHasUrlVisible] = useState(false);
  const [formHasDateTimeVisible, setFormHasDateTimeVisible] = useState(false);
  const [formHasContactVisible, setFormHasContactVisible] = useState(false);
  const [formWhatsappChecked, setFormWhatsappChecked] = useState(false);
  const [formWhatsappContactable, setFormWhatsappContactable] = useState<boolean | null>(null);
  const [formOwnerReplied, setFormOwnerReplied] = useState<boolean | null>(null);
  const [formConfirmedParticular, setFormConfirmedParticular] = useState(false);
  const [formVisitsAllowed, setFormVisitsAllowed] = useState(false);
  const [formNotes, setFormNotes] = useState('');
  const [formVerifierObservations, setFormVerifierObservations] = useState('');
  const [formClickedAt, setFormClickedAt] = useState('');
  const [formProofs, setFormProofs] = useState<VerificationProofImage[]>([]);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [activePasteSlot, setActivePasteSlot] = useState<VerificationProofKind>('completa');
  const [draggingSlot, setDraggingSlot] = useState<VerificationProofKind | null>(null);
  const [uploadingSlot, setUploadingSlot] = useState<VerificationProofKind | null>(null);
  const [pasteNotice, setPasteNotice] = useState<string>('');
  // Guided SI/NO checklist state
  const [formAdExists, setFormAdExists] = useState<boolean | null>(true);
  const [formHasPhotos, setFormHasPhotos] = useState<boolean | null>(null);
  const [formPhoneMatches, setFormPhoneMatches] = useState<boolean | null>(null);
  const [formNameMatches, setFormNameMatches] = useState<boolean | null>(null);
  const [formPriceMatches, setFormPriceMatches] = useState<boolean | null>(null);
  const [formNewPrice, setFormNewPrice] = useState('');
  const [formTemplateSent, setFormTemplateSent] = useState<boolean | null>(null);
  // Per-listing stopwatch & real-time auto-save draft state
  const [formStartedAt, setFormStartedAt] = useState('');
  const [formAccumulatedMs, setFormAccumulatedMs] = useState(0);
  const [formOpenedEpochMs, setFormOpenedEpochMs] = useState<number>(0);
  const [lastAutoSavedAt, setLastAutoSavedAt] = useState<string>('');
  const [draftRestored, setDraftRestored] = useState(false);
  const draftReadyRef = useRef(false);
  const pendingProofKindRef = useRef<VerificationProofKind>('completa');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfFileInputRef = useRef<HTMLInputElement>(null);
  const slotInputRefs = useRef<Partial<Record<VerificationProofKind, HTMLInputElement | null>>>({});
  const inlineInputRefs = useRef<Partial<Record<VerificationProofKind, HTMLInputElement | null>>>({});
  const [draggingInlineSlot, setDraggingInlineSlot] = useState<VerificationProofKind | null>(null);
  // Quick verification modal state (timed from clicking "Verificación rápida" until clicking "Guardar")
  const [quickListing, setQuickListing] = useState<PropertyListing | null>(null);
  const [quickStartEpochMs, setQuickStartEpochMs] = useState<number>(0);
  const [quickStartedAtIso, setQuickStartedAtIso] = useState<string>('');
  const [quickStatus, setQuickStatus] = useState<VerificationStatus>('publicado');
  const [quickProofs, setQuickProofs] = useState<VerificationProofImage[]>([]);
  const [quickWhatsAppSent, setQuickWhatsAppSent] = useState<boolean | null>(null);
  const [quickWhatsAppText, setQuickWhatsAppText] = useState<string>(
    VERIFIER_DEFAULT_WHATSAPP_MESSAGE
  );
  const [quickNotes, setQuickNotes] = useState<string>('');
  const [quickVerifierObservations, setQuickVerifierObservations] = useState<string>('');
  const [quickWhatsappContactable, setQuickWhatsappContactable] = useState<boolean | null>(null);
  const [quickOwnerReplied, setQuickOwnerReplied] = useState<boolean | null>(null);
  const [quickError, setQuickError] = useState<string>('');
  const [quickUploading, setQuickUploading] = useState(false);
  const [quickSaving, setQuickSaving] = useState(false);
  const [quickDragOver, setQuickDragOver] = useState(false);
  const [quickWaDragOver, setQuickWaDragOver] = useState(false);
  const [quickWaReplyDragOver, setQuickWaReplyDragOver] = useState(false);
  const [quickNotice, setQuickNotice] = useState<string>('');
  const [quickWaBlocked, setQuickWaBlocked] = useState(false);
  const [quickWaCopied, setQuickWaCopied] = useState(false);
  const quickFileInputRef = useRef<HTMLInputElement>(null);
  const quickWaFileInputRef = useRef<HTMLInputElement>(null);
  const quickWaReplyFileInputRef = useRef<HTMLInputElement>(null);
  const quickPasteInputRef = useRef<HTMLInputElement>(null);
  const quickWaPasteInputRef = useRef<HTMLInputElement>(null);
  const quickWaReplyPasteInputRef = useRef<HTMLInputElement>(null);

  const focusSlotInput = (kind: VerificationProofKind, useInline = false) => {
    setActivePasteSlot(kind);
    window.requestAnimationFrame(() => {
      const targetRef = useInline ? inlineInputRefs.current[kind] : slotInputRefs.current[kind];
      targetRef?.focus();
    });
  };

  const triggerProofUpload = (kind: VerificationProofKind) => {
    setActivePasteSlot(kind);
    setPasteNotice('');
    pendingProofKindRef.current = kind;
    if (kind === 'pagina_completa_pdf') {
      pdfFileInputRef.current?.click();
      return;
    }
    fileInputRef.current?.click();
  };

  const handleDownloadProofPdf = (proof: VerificationProofImage) => {
    const blob = dataUrlToBlob(proof.dataUrl);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const baseName = (proof.caption || `pagina-completa-${proof.listingId}`)
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80);
    a.href = url;
    a.download = baseName.toLowerCase().endsWith('.pdf') ? baseName : `${baseName || 'captura'}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const renderYesNo = (
    value: boolean | null,
    onChange: (next: boolean) => void,
    yesLabel = 'SÍ',
    noLabel = 'NO'
  ) => (
    <div className="inline-flex shrink-0 rounded-lg border border-[#cfd6df] bg-white p-0.5 text-xs font-extrabold">
      <button
        type="button"
        onClick={() => onChange(true)}
        className={`h-8 min-w-[54px] rounded-md px-3 transition-colors ${
          value === true
            ? 'bg-[#0b7a4b] text-white shadow-xs'
            : 'text-[#475569] hover:bg-[#f1f5f9]'
        }`}
      >
        {yesLabel}
      </button>
      <button
        type="button"
        onClick={() => onChange(false)}
        className={`h-8 min-w-[54px] rounded-md px-3 transition-colors ${
          value === false
            ? 'bg-[#dc2626] text-white shadow-xs'
            : 'text-[#475569] hover:bg-[#f1f5f9]'
        }`}
      >
        {noLabel}
      </button>
    </div>
  );

  const activeSession = useMemo(
    () =>
      sessions.find(
        (s) => s.verifierUid === currentUserUid && s.status === 'activa'
      ) || null,
    [sessions, currentUserUid]
  );

  const visibleSessions = useMemo(
    () =>
      (isAdmin
        ? sessions
        : sessions.filter((s) => s.verifierUid === currentUserUid)
      )
        .slice()
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
    [sessions, isAdmin, currentUserUid]
  );

  // Live timer tick while a work session, standard modal, or quick verification modal is open
  useEffect(() => {
    if (!activeSession && !editingListing && !quickListing) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeSession, editingListing, quickListing]);

  // Real-time auto-save draft into IndexedDB whenever any field, SI/NO button, or screenshot changes
  useEffect(() => {
    if (!editingListing || !draftReadyRef.current) return;
    const timer = window.setTimeout(() => {
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const elapsedMs =
        formAccumulatedMs +
        (formOpenedEpochMs > 0 ? Math.max(0, nowMs - formOpenedEpochMs) : 0);
      void saveVerificationDraft(editingListing.id, {
        listingId: editingListing.id,
        updatedAt: nowIso,
        startedAt: formStartedAt || nowIso,
        accumulatedMs: elapsedMs,
        status: formStatus,
        portalRef: formPortalRef,
        checkedUrl: formCheckedUrl,
        phoneConfirmed: formPhoneConfirmed,
        seenPhone: formSeenPhone,
        nameConfirmed: formNameConfirmed,
        seenName: formSeenName,
        adExists: formAdExists,
        hasPhotos: formHasPhotos,
        phoneMatches: formPhoneMatches,
        nameMatches: formNameMatches,
        priceMatches: formPriceMatches,
        newPrice: formNewPrice,
        templateSent: formTemplateSent,
        whatsappChecked: formWhatsappChecked,
        whatsappContactable: formWhatsappContactable ?? undefined,
        ownerReplied: formOwnerReplied ?? undefined,
        confirmedParticular: formConfirmedParticular,
        visitsAllowed: formVisitsAllowed,
        notes: formNotes,
        verifierObservations: formVerifierObservations,
        clickedAt: formClickedAt,
        proofs: formProofs,
      }).then((ok) => {
        if (ok) setLastAutoSavedAt(nowIso);
      });
    }, 150);
    return () => window.clearTimeout(timer);
  }, [
    editingListing,
    formStartedAt,
    formAccumulatedMs,
    formOpenedEpochMs,
    formStatus,
    formPortalRef,
    formCheckedUrl,
    formPhoneConfirmed,
    formSeenPhone,
    formNameConfirmed,
    formSeenName,
    formAdExists,
    formHasPhotos,
    formPhoneMatches,
    formNameMatches,
    formPriceMatches,
    formNewPrice,
    formTemplateSent,
    formWhatsappChecked,
    formWhatsappContactable,
    formOwnerReplied,
    formConfirmedParticular,
    formVisitsAllowed,
    formNotes,
    formVerifierObservations,
    formClickedAt,
    formProofs,
  ]);

  const elapsedFormatted = useMemo(() => {
    if (!activeSession) return '00:00:00';
    const start = new Date(activeSession.startedAt).getTime();
    if (Number.isNaN(start)) return '00:00:00';
    const totalSec = Math.max(0, Math.floor((nowTick - start) / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
  }, [activeSession, nowTick]);

  const summary = useMemo(() => {
    const allV = Object.values(verifications);
    const mine = isAdmin ? allV : allV.filter((v) => v.verifierUid === currentUserUid);
    return {
      total: mine.length,
      published: mine.filter((v) => v.status === 'publicado').length,
      unavailable: mine.filter((v) => v.status === 'no_disponible').length,
      noContact: mine.filter((v) => v.status === 'sin_contacto').length,
      proofs: mine.reduce((acc, v) => acc + (v.proofCount || 0), 0),
    };
  }, [verifications, isAdmin, currentUserUid]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listings.filter((listing) => {
      const ver = verifications[listing.id];
      if (statusFilter === 'pendiente' && ver) return false;
      if (
        statusFilter !== 'all' &&
        statusFilter !== 'pendiente' &&
        ver?.status !== statusFilter
      ) {
        return false;
      }
      if (q) {
        const ref = formatRastreaReference(listing).toLowerCase();
        const hay = `${ref} ${listing.reference} ${listing.city} ${listing.neighborhood} ${listing.street} ${listing.phoneFull} ${listing.advertiserName} ${listing.portal || ''} ${ver?.portalRef || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listings, verifications, searchQuery, statusFilter]);

  const verifiedList = useMemo(() => {
    const allV = Object.values(verifications);
    const mine = isAdmin ? allV : allV.filter((v) => v.verifierUid === currentUserUid);
    return mine.sort((a, b) => b.verifiedAt.localeCompare(a.verifiedAt));
  }, [verifications, isAdmin, currentUserUid]);

  const openVerificationModal = (listing: PropertyListing, forcedClickedAt?: string) => {
    const existing = verifications[listing.id];
    const existingProofs = localProofsByListing[listing.id] || [];
    const safeUrl = normalizeSafeListingUrl(listing.listingUrl);
    const ownerName = getOwnerDisplayName(listing.advertiserName);
    const cleanPhone = (listing.phoneFull || '').replace(/^(?:\+34|0034)\s*/, '').trim();

    setEditingListing(listing);
    setFormError('');
    setFormStatus(existing?.status || 'publicado');
    setFormPortalRef(
      existing?.portalRef ||
        extractPortalRefFromUrl(listing.listingUrl, listing.reference)
    );
    setFormCheckedUrl(existing?.checkedUrl || safeUrl || listing.listingUrl || '');
    setFormPhoneConfirmed(existing ? existing.phoneConfirmed : Boolean(cleanPhone));
    setFormSeenPhone(cleanPhone);
    const hasRealOwner = Boolean(ownerName && ownerName !== 'Propietario');
    setFormNameConfirmed(existing ? existing.advertiserNameConfirmed : hasRealOwner);
    setFormSeenName(existing?.seenAdvertiserName || (hasRealOwner ? ownerName : ''));
    setFormHasUrlVisible(existing?.hasUrlVisible || false);
    setFormHasDateTimeVisible(existing?.hasDateTimeVisible || false);
    setFormHasContactVisible(existing?.hasContactVisible || false);
    setFormWhatsappChecked(existing?.whatsappChecked || false);
    setFormWhatsappContactable(
      typeof existing?.whatsappContactable === 'boolean'
        ? existing.whatsappContactable
        : null
    );
    setFormOwnerReplied(
      typeof existing?.ownerReplied === 'boolean' ? existing.ownerReplied : null
    );
    setFormConfirmedParticular(existing?.confirmedParticular || false);
    setFormVisitsAllowed(existing?.visitsAllowed || false);
    setFormNotes(existing?.notes || '');
    setFormVerifierObservations(existing?.verifierObservations || '');
    setFormClickedAt(
      forcedClickedAt ||
        adClickTimestamps[listing.id] ||
        existing?.clickedAdAt ||
        new Date().toISOString()
    );
    setFormProofs(existingProofs);
    // Start stopwatch for this listing fresh from 00:00
    const openNowMs = Date.now();
    const openNowIso = new Date(openNowMs).toISOString();
    draftReadyRef.current = false;
    setDraftRestored(false);
    setLastAutoSavedAt('');
    setFormStartedAt(openNowIso);
    setFormAccumulatedMs(0);
    setFormOpenedEpochMs(openNowMs);
    setNowTick(openNowMs);

    // Hydrate any saved auto-draft + proofs stored in IndexedDB or Firestore
    // (keep the stopwatch counting from 00:00 on every new open)
    const targetListingId = listing.id;
    void Promise.all([
      loadVerificationDraft(targetListingId),
      loadProofsForListingFromIdb(targetListingId),
      fetchProofsForListingFromFirestore(targetListingId),
    ]).then(([draft, idbRows, cloudRows]) => {
      if (draft && draft.listingId === targetListingId) {
        setDraftRestored(true);
        setFormStatus((draft.status as VerificationStatus) || existing?.status || 'publicado');
        setFormPortalRef(draft.portalRef ?? '');
        setFormCheckedUrl(draft.checkedUrl ?? '');
        setFormPhoneConfirmed(Boolean(draft.phoneConfirmed));
        setFormSeenPhone(draft.seenPhone ?? '');
        setFormNameConfirmed(Boolean(draft.nameConfirmed));
        setFormSeenName(draft.seenName ?? '');
        setFormAdExists(draft.adExists);
        setFormHasPhotos(draft.hasPhotos);
        setFormPhoneMatches(draft.phoneMatches);
        setFormNameMatches(draft.nameMatches);
        setFormPriceMatches(draft.priceMatches);
        setFormNewPrice(draft.newPrice ?? '');
        setFormTemplateSent(draft.templateSent);
        setFormWhatsappChecked(Boolean(draft.whatsappChecked));
        if (typeof draft.whatsappContactable === 'boolean') {
          setFormWhatsappContactable(draft.whatsappContactable);
        }
        if (typeof draft.ownerReplied === 'boolean') {
          setFormOwnerReplied(draft.ownerReplied);
        }
        setFormConfirmedParticular(Boolean(draft.confirmedParticular));
        setFormVisitsAllowed(Boolean(draft.visitsAllowed));
        setFormNotes(draft.notes ?? '');
        if (typeof draft.verifierObservations === 'string') {
          setFormVerifierObservations(draft.verifierObservations);
        }
        if (draft.clickedAt) setFormClickedAt(draft.clickedAt);
        setLastAutoSavedAt(draft.updatedAt || '');
      }
      const draftProofs = draft?.proofs || [];
      if (idbRows.length || cloudRows.length || draftProofs.length) {
        setFormProofs((prev) => {
          const map = new Map<string, VerificationProofImage>();
          for (const p of idbRows) map.set(p.id, p);
          for (const p of cloudRows) map.set(p.id, p);
          for (const p of draftProofs) map.set(p.id, p);
          for (const p of prev) map.set(p.id, p);
          return Array.from(map.values()).sort((a, b) =>
            (b.uploadedAt || '').localeCompare(a.uploadedAt || '')
          );
        });
      }
      draftReadyRef.current = true;
    });
    setFormAdExists(
      typeof existing?.adExists === 'boolean'
        ? existing.adExists
        : existing?.status === 'no_disponible'
        ? false
        : true
    );
    setFormHasPhotos(
      typeof existing?.hasPhotos === 'boolean'
        ? existing.hasPhotos
        : existingProofs.some((p) => p.kind === 'foto_inmueble')
        ? true
        : null
    );
    setFormPhoneMatches(
      typeof existing?.phoneMatchesListing === 'boolean'
        ? existing.phoneMatchesListing
        : null
    );
    setFormNameMatches(
      typeof existing?.advertiserNameMatchesListing === 'boolean'
        ? existing.advertiserNameMatchesListing
        : null
    );
    setFormPriceMatches(
      typeof existing?.priceMatchesListing === 'boolean'
        ? existing.priceMatchesListing
        : null
    );
    setFormNewPrice(
      typeof existing?.newPriceSeen === 'number' && existing.newPriceSeen > 0
        ? String(existing.newPriceSeen)
        : ''
    );
    setFormTemplateSent(
      typeof existing?.templateSent === 'boolean'
        ? existing.templateSent
        : existing?.whatsappChecked
        ? true
        : null
    );
    pendingProofKindRef.current = 'completa';
    setActivePasteSlot('completa');
    setDraggingSlot(null);
    setPasteNotice('');
  };

  const handleOpenAdClick = (listing: PropertyListing) => {
    const clickedAt = onRecordAdClick(listing);
    const safeUrl = normalizeSafeListingUrl(listing.listingUrl);
    if (safeUrl) {
      window.open(safeUrl, '_blank', 'noopener,noreferrer');
    }
    // Automatically prepare verification form with exact click timestamp
    openVerificationModal(listing, clickedAt);
  };

  const buildQuickWaUrl = (listing: PropertyListing, text: string): string =>
    buildVerifierWhatsAppUrl(listing.phoneFull || '', text);

  const closeFullModal = () => {
    draftReadyRef.current = false;
    setEditingListing(null);
    setFormStartedAt('');
    setFormAccumulatedMs(0);
    setFormOpenedEpochMs(0);
  };

  const closeQuickModal = () => {
    setQuickListing(null);
    setQuickStartEpochMs(0);
    setQuickStartedAtIso('');
    setQuickProofs([]);
    setQuickWhatsAppSent(null);
    setQuickNotes('');
    setQuickVerifierObservations('');
    setQuickWhatsappContactable(null);
    setQuickOwnerReplied(null);
    setQuickError('');
    setQuickNotice('');
    setQuickWaBlocked(false);
    setQuickWaCopied(false);
  };

  const openQuickModalForListing = (
    listing: PropertyListing,
    opts: { startMs: number; startIso: string; waBlocked: boolean; waUrl: string; message: string }
  ) => {
    const existing = verifications[listing.id];
    const freshStartMs = opts.startMs > 0 ? opts.startMs : Date.now();
    const freshStartIso = opts.startIso || new Date(freshStartMs).toISOString();
    setQuickListing(listing);
    setQuickStartEpochMs(freshStartMs);
    setQuickStartedAtIso(freshStartIso);
    setNowTick(freshStartMs);
    setQuickStatus(existing?.status || 'publicado');
    setQuickProofs([]);
    setQuickWhatsAppSent(null);
    setQuickWhatsAppText(opts.message);
    setQuickNotes('');
    setQuickVerifierObservations(existing?.verifierObservations || '');
    setQuickWhatsappContactable(
      typeof existing?.whatsappContactable === 'boolean'
        ? existing.whatsappContactable
        : null
    );
    setQuickOwnerReplied(
      typeof existing?.ownerReplied === 'boolean' ? existing.ownerReplied : null
    );
    setQuickError('');
    setQuickWaBlocked(opts.waBlocked);
    setQuickNotice(
      opts.waBlocked
        ? 'Tu navegador bloqueó la 2ª pestaña (WhatsApp). Pulsa el botón verde «Abrir WhatsApp ahora» aquí abajo, o permite «Ventanas emergentes» para este sitio en la barra de Chrome.'
        : !opts.waUrl
        ? 'Este anuncio no tiene teléfono guardado para abrir WhatsApp automáticamente.'
        : ''
    );
    setQuickWaCopied(false);
  };

  const handleOpenQuickVerification = (
    listing: PropertyListing,
    alreadyOpenedMeta?: { waBlocked: boolean; waUrl?: string; message?: string }
  ) => {
    const startMs = Date.now();
    const startIso = new Date(startMs).toISOString();
    const targets = buildVerifierLaunchTargets(
      listing,
      alreadyOpenedMeta?.message || VERIFIER_DEFAULT_WHATSAPP_MESSAGE
    );
    const waBlocked = alreadyOpenedMeta
      ? alreadyOpenedMeta.waBlocked
      : openVerifierTabs(targets, {
          delayMs: VERIFIER_SECOND_TAB_DELAY_MS,
          onWaResult: (blocked) => notifyVerifierWaResult(listing.id, blocked),
        }).waBlocked;

    // Record exact click timestamp & ensure work shift is started
    onRecordAdClick(listing);

    openQuickModalForListing(listing, {
      startMs,
      startIso,
      waBlocked,
      waUrl: targets.waUrl,
      message: targets.message,
    });
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleWaResult = (event: Event) => {
      const detail = (event as CustomEvent<{ listingId?: string; waBlocked?: boolean }>).detail;
      if (!detail?.listingId) return;
      setQuickListing((current) => {
        if (!current || current.id !== detail.listingId) return current;
        if (detail.waBlocked) {
          setQuickWaBlocked(true);
          setQuickNotice(
            'Tu navegador bloqueó la 2ª pestaña (WhatsApp). Pulsa «Abrir WhatsApp ahora» o permite «Ventanas emergentes» para este sitio en la barra de Chrome.'
          );
        } else {
          setQuickWaBlocked(false);
        }
        return current;
      });
    };
    window.addEventListener(VERIFIER_WA_RESULT_EVENT, handleWaResult);
    return () => window.removeEventListener(VERIFIER_WA_RESULT_EVENT, handleWaResult);
  }, []);

  useEffect(() => {
    if (!initialQuickVerifyRequest) return;
    const targets = buildVerifierLaunchTargets(
      initialQuickVerifyRequest.listing,
      VERIFIER_DEFAULT_WHATSAPP_MESSAGE
    );
    openQuickModalForListing(initialQuickVerifyRequest.listing, {
      startMs: initialQuickVerifyRequest.startedEpochMs,
      startIso: initialQuickVerifyRequest.startedAtIso,
      waBlocked: initialQuickVerifyRequest.waBlocked,
      waUrl: targets.waUrl,
      message: targets.message,
    });
    onClearQuickVerifyRequest?.();
  }, [initialQuickVerifyRequest, onClearQuickVerifyRequest]);

  const processQuickFiles = async (
    files: FileList | File[],
    slot: 'fullpage' | 'whatsapp' | 'whatsapp_reply'
  ) => {
    if (!quickListing) return;
    const rawList = Array.from(files);
    if (rawList.some((f) => isPdfFile(f)) && !rawList.some((f) => f.type.startsWith('image/'))) {
      setQuickError('Sube una imagen PNG, JPG o WEBP (no archivo PDF) para que se vea directamente en el informe.');
      return;
    }
    const list = rawList.filter((f) => f.type.startsWith('image/'));
    if (list.length === 0) {
      setQuickError('No se detectó ninguna imagen válida (PNG, JPG o WEBP).');
      return;
    }
    setQuickError('');
    setQuickNotice('');
    setQuickUploading(true);
    try {
      const added: VerificationProofImage[] = [];
      for (const file of list.slice(0, 6)) {
        const compressed = await compressScreenshotFile(file);
        const isWaSlot = slot === 'whatsapp' || slot === 'whatsapp_reply';
        added.push({
          id: `vp-q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          listingId: quickListing.id,
          verificationId: quickListing.id,
          verifierUid: currentUserUid,
          kind: isWaSlot ? 'whatsapp_conversacion' : 'completa',
          caption:
            slot === 'whatsapp_reply'
              ? formatWhatsAppReplyCaption(file.name)
              : file.name
              ? file.name.slice(0, 140)
              : '',
          dataUrl: compressed.dataUrl,
          seenPhone: (quickListing.phoneFull || '').trim(),
          width: compressed.width,
          height: compressed.height,
          sizeBytes: compressed.sizeBytes,
          uploadedAt: new Date().toISOString(),
        });
      }
      setQuickProofs((prev) => [...prev, ...added].slice(0, 15));
      if (slot === 'whatsapp_reply') {
        setQuickOwnerReplied(true);
        setQuickWhatsappContactable(true);
      } else if (slot === 'whatsapp') {
        setQuickWhatsappContactable((prev) => (prev === null ? true : prev));
      }
      setQuickNotice(
        slot === 'whatsapp_reply'
          ? `Pantallazo de respuesta de WhatsApp cargado (${added.length}).`
          : slot === 'whatsapp'
          ? `Pantallazo de WhatsApp cargado (${added.length}).`
          : `Imagen de página completa cargada (${added.length}).`
      );
    } catch (err) {
      setQuickError(
        err instanceof Error ? err.message : 'No se pudo procesar la imagen.'
      );
    } finally {
      setQuickUploading(false);
      if (quickFileInputRef.current) quickFileInputRef.current.value = '';
      if (quickWaFileInputRef.current) quickWaFileInputRef.current.value = '';
      if (quickWaReplyFileInputRef.current) quickWaReplyFileInputRef.current.value = '';
    }
  };

  const fetchImageUrlAsFile = async (imageUrl: string): Promise<File> => {
    const res = await fetch(imageUrl, { mode: 'cors' });
    if (!res.ok) {
      throw new Error(`No se pudo descargar la imagen (${res.status}).`);
    }
    const blob = await res.blob();
    if (!blob.type.startsWith('image/')) {
      throw new Error('La URL pegada no devuelve una imagen (PNG/JPG/WEBP).');
    }
    const ext = (blob.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
    return new File([blob], `captura-url-${Date.now()}.${ext}`, { type: blob.type });
  };

  const handleQuickPaste = (
    e: ClipboardEvent<HTMLInputElement>,
    slot: 'fullpage' | 'whatsapp' | 'whatsapp_reply'
  ) => {
    const items = e.clipboardData?.items;
    const files: File[] = [];
    if (items) {
      for (const item of Array.from(items)) {
        if (item.kind === 'file') {
          const f = item.getAsFile();
          if (f && f.type.startsWith('image/')) files.push(f);
        }
      }
    }
    if (files.length === 0 && e.clipboardData?.files?.length) {
      for (const f of Array.from(e.clipboardData.files)) {
        if (f.type.startsWith('image/')) files.push(f);
      }
    }
    e.preventDefault();
    if (files.length > 0) {
      void processQuickFiles(files, slot);
      return;
    }

    const plain = e.clipboardData?.getData('text/plain') || '';
    const html = e.clipboardData?.getData('text/html') || '';
    const detected = extractPastedImageSource(plain, html);
    if (detected.kind === 'data_url') {
      void dataUrlToFile(detected.url).then((f) => {
        if (f) void processQuickFiles([f], slot);
        else setQuickError('No se pudo leer la imagen pegada.');
      });
      return;
    }
    if (detected.kind === 'image_url') {
      setQuickError('');
      setQuickNotice('Descargando imagen desde la URL pegada...');
      void fetchImageUrlAsFile(detected.url)
        .then((f) => processQuickFiles([f], slot))
        .catch(() => {
          setQuickNotice('');
          setQuickError(
            'No se pudo cargar esa URL directamente (el servidor externo bloquea el acceso). En la captura pulsa clic derecho → «Copiar imagen» y pega con Ctrl+V, o guarda el PNG y arrástralo.'
          );
        });
      return;
    }
    if (detected.kind === 'gofullpage_text') {
      setQuickError('');
      setQuickNotice(
        'Has pegado el texto y la URL de la web desde GoFullPage (no la imagen PNG). Abre la captura en GoFullPage y pulsa clic derecho → «Copiar imagen» + Ctrl+V aquí, o pulsa «Descargar PNG» y arrástralo.'
      );
      return;
    }

    setQuickNotice('No se detectó imagen ni URL de imagen en el portapapeles. Copia una captura o usa «Adjuntar».');
  };

  const handleQuickClipboardButton = async (
    slot: 'fullpage' | 'whatsapp' | 'whatsapp_reply'
  ) => {
    setQuickError('');
    try {
      if (navigator.clipboard && 'read' in navigator.clipboard) {
        const items = await navigator.clipboard.read();
        const files: File[] = [];
        for (const item of items) {
          const imgType = item.types.find((t) => t.startsWith('image/'));
          if (imgType) {
            const blob = await item.getType(imgType);
            files.push(
              new File([blob], `captura-rapida.${imgType.split('/')[1] || 'png'}`, {
                type: imgType,
              })
            );
          }
        }
        if (files.length > 0) {
          await processQuickFiles(files, slot);
          return;
        }
      }
    } catch {
      // Fallback to focus for Ctrl+V
    }
    const targetRef =
      slot === 'whatsapp_reply'
        ? quickWaReplyPasteInputRef
        : slot === 'whatsapp'
        ? quickWaPasteInputRef
        : quickPasteInputRef;
    targetRef.current?.focus();
    setQuickNotice('Haz clic en el recuadro y pulsa Ctrl+V para pegar la captura.');
  };

  const handleSaveQuickVerification = async (e: FormEvent) => {
    e.preventDefault();
    if (!quickListing) return;
    setQuickError('');

    const fullPageProofs = quickProofs.filter((p) => p.kind !== 'whatsapp_conversacion');
    if (fullPageProofs.length === 0) {
      setQuickError('Carga primero la imagen (PNG/JPG/WEBP) o PDF de la página completa del anuncio.');
      return;
    }
    if (quickWhatsAppSent === null) {
      setQuickError('Responde SÍ o NO a si has enviado el WhatsApp de «Hola».');
      return;
    }

    const active = activeSession || onStartSession();
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const durationMs = quickStartEpochMs > 0 ? Math.max(0, nowMs - quickStartEpochMs) : 0;
    const cleanPhone = (quickListing.phoneFull || '').trim();
    const hasWaProof = quickProofs.some((p) => p.kind === 'whatsapp_conversacion');

    const record: ListingVerificationRecord = {
      id: quickListing.id,
      listingId: quickListing.id,
      rastreaReference: formatRastreaReference(quickListing),
      portal: quickListing.portal || 'Portal',
      portalRef: extractPortalRefFromUrl(quickListing.listingUrl, quickListing.reference),
      checkedUrl: (quickListing.listingUrl || '').trim(),
      status: quickStatus,
      verifierUid: currentUserUid,
      verifierName: currentUserName,
      sessionId: active.id,
      sessionStartedAt: active.startedAt,
      clickedAdAt: quickStartedAtIso || nowIso,
      verificationStartedAt: quickStartedAtIso || nowIso,
      verificationDurationMs: durationMs,
      verifiedAt: nowIso,
      phoneConfirmed: Boolean(cleanPhone),
      seenPhoneMasked: cleanPhone ? maskPhoneForBadge(cleanPhone) : '',
      advertiserNameConfirmed: Boolean(quickListing.advertiserName),
      seenAdvertiserName: getOwnerDisplayName(quickListing.advertiserName),
      hasDateTimeVisible: true,
      hasUrlVisible: true,
      hasContactVisible: true,
      whatsappChecked: quickWhatsAppSent || hasWaProof,
      whatsappContactable:
        quickWhatsappContactable !== null
          ? quickWhatsappContactable
          : quickWhatsAppSent === true || hasWaProof
          ? true
          : undefined,
      ownerReplied:
        quickOwnerReplied !== null
          ? quickOwnerReplied
          : quickProofs.some((p) => isWhatsAppReplyProof(p))
          ? true
          : undefined,
      confirmedParticular: false,
      visitsAllowed: false,
      adExists: quickStatus !== 'no_disponible',
      hasPhotos: false,
      photosCount: 0,
      listingPriceAtCheck: quickListing.price,
      templateSent: quickWhatsAppSent,
      proofCount: quickProofs.length,
      proofIds: quickProofs.map((p) => p.id),
      notes: quickNotes.trim()
        ? `${quickNotes.trim()} [Verificación rápida · ${formatStopwatchMs(durationMs)}]`
        : `Verificación rápida completada en ${formatStopwatchMs(durationMs)}.`,
      verifierObservations: sanitizeVerifierObservations(quickVerifierObservations),
      source: 'local',
    };

    setQuickSaving(true);
    try {
      await onSaveVerification(record, quickProofs);
      closeQuickModal();
    } catch (err) {
      setQuickError(
        err instanceof Error ? err.message : 'Error al guardar la verificación rápida.'
      );
    } finally {
      setQuickSaving(false);
    }
  };

  const processFiles = async (
    files: FileList | File[],
    explicitKind?: VerificationProofKind
  ) => {
    if (!editingListing) return;
    const list = Array.from(files).filter((f) => f.type.startsWith('image/') || isPdfFile(f));
    if (list.length === 0) {
      setFormError('No se detectó ninguna imagen ni archivo PDF válido.');
      return;
    }
    const targetKind = explicitKind || pendingProofKindRef.current;
    setFormError('');
    setPasteNotice('');
    setIsUploading(true);
    setUploadingSlot(targetKind);
    try {
      const added: VerificationProofImage[] = [];
      let cloudLimitWarning = false;
      for (const file of list.slice(0, 8)) {
        if (isPdfFile(file)) {
          const pdf = await readPdfProofFile(file);
          if (pdf.exceedsCloudLimit) cloudLimitWarning = true;
          const resolvedPdfKind: VerificationProofKind =
            explicitKind === 'pagina_completa_pdf' || !explicitKind || explicitKind === 'completa'
              ? 'pagina_completa_pdf'
              : explicitKind;
          added.push({
            id: `vp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            listingId: editingListing.id,
            verificationId: editingListing.id,
            verifierUid: currentUserUid,
            kind: resolvedPdfKind,
            caption: pdf.fileName.slice(0, 140),
            dataUrl: pdf.dataUrl,
            seenPhone: formSeenPhone.trim(),
            width: 1,
            height: 1,
            sizeBytes: pdf.sizeBytes,
            uploadedAt: new Date().toISOString(),
          });
        } else {
          if (targetKind === 'pagina_completa_pdf') {
            throw new Error('En la casilla de PDF selecciona un archivo .pdf (o usa las casillas de imagen).');
          }
          const compressed = await compressScreenshotFile(file);
          added.push({
            id: `vp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            listingId: editingListing.id,
            verificationId: editingListing.id,
            verifierUid: currentUserUid,
            kind:
              targetKind ||
              (formProofs.length === 0 && added.length === 0
                ? 'completa'
                : 'contacto_y_telefono'),
            caption: '',
            dataUrl: compressed.dataUrl,
            seenPhone: formSeenPhone.trim(),
            width: compressed.width,
            height: compressed.height,
            sizeBytes: compressed.sizeBytes,
            uploadedAt: new Date().toISOString(),
          });
        }
      }
      setFormProofs((prev) => [...prev, ...added].slice(0, 15));
      if (targetKind === 'foto_inmueble') {
        setFormHasPhotos(true);
      } else if (
        targetKind === 'completa' ||
        targetKind === 'anuncio_retirado' ||
        targetKind === 'pagina_completa_pdf' ||
        added.some((p) => p.kind === 'pagina_completa_pdf')
      ) {
        setFormHasUrlVisible(true);
        if (added.some((p) => p.kind === 'pagina_completa_pdf')) {
          setFormHasDateTimeVisible(true);
          setFormHasContactVisible(true);
        }
      } else if (targetKind === 'contacto_y_telefono') {
        setFormHasContactVisible(true);
      }
      const hasPdfAdded = added.some((p) => isPdfProofDataUrl(p.dataUrl));
      if (cloudLimitWarning) {
        setPasteNotice(
          `PDF adjuntado (${added.length}), pero supera ~650 KB: se guardará completo en este navegador (no en la nube).`
        );
      } else {
        setPasteNotice(
          hasPdfAdded
            ? `Captura cargada (${added.length}) en «${VERIFICATION_PROOF_KIND_LABELS[added[0].kind]}» (archivo PDF).`
            : `Captura cargada (${added.length}) en «${VERIFICATION_PROOF_KIND_LABELS[targetKind]}». Ya puedes seguir o pulsar «Guardar verificación».`
        );
      }
      pendingProofKindRef.current = formAdExists === false ? 'anuncio_retirado' : 'completa';
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'No se pudo procesar el archivo.'
      );
    } finally {
      setIsUploading(false);
      setUploadingSlot(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (pdfFileInputRef.current) pdfFileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) void processFiles(e.target.files, pendingProofKindRef.current);
  };

  const dataUrlToFile = async (dataUrl: string): Promise<File | null> => {
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      if (!blob.type.startsWith('image/')) return null;
      const ext = blob.type.split('/')[1] || 'png';
      return new File([blob], `captura-${Date.now()}.${ext}`, { type: blob.type });
    } catch {
      return null;
    }
  };

  const extractImageFilesFromClipboardData = async (
    data: DataTransfer | null
  ): Promise<File[]> => {
    if (!data) return [];
    const files: File[] = [];
    if (data.files && data.files.length > 0) {
      for (let i = 0; i < data.files.length; i += 1) {
        const f = data.files[i];
        if (f && f.type.startsWith('image/')) files.push(f);
      }
    }
    if (files.length === 0 && data.items) {
      for (let i = 0; i < data.items.length; i += 1) {
        const item = data.items[i];
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) files.push(f);
        }
      }
    }
    if (files.length === 0) {
      const html = data.getData('text/html');
      const match = html?.match(/src="(data:image\/[^"]+)"/i);
      if (match?.[1]) {
        const f = await dataUrlToFile(match[1]);
        if (f) files.push(f);
      }
    }
    if (files.length === 0) {
      const plain = data.getData('text/plain')?.trim();
      if (plain && /^data:image\//i.test(plain)) {
        const f = await dataUrlToFile(plain);
        if (f) files.push(f);
      }
    }
    return files;
  };

  const handlePaste = (e: ClipboardEvent<HTMLDivElement>) => {
    const hasPotentialImage =
      (e.clipboardData?.files && e.clipboardData.files.length > 0) ||
      Array.from(e.clipboardData?.items || []).some((it) => it.type.startsWith('image/'));
    if (!hasPotentialImage) return;
    e.preventDefault();
    void extractImageFilesFromClipboardData(e.clipboardData).then((files) => {
      if (files.length > 0) void processFiles(files, activePasteSlot);
    });
  };

  const handlePasteIntoSlot = (
    e: ClipboardEvent<HTMLElement>,
    slotKind: VerificationProofKind
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setActivePasteSlot(slotKind);
    const plain = e.clipboardData?.getData('text/plain') || '';
    const html = e.clipboardData?.getData('text/html') || '';
    void extractImageFilesFromClipboardData(e.clipboardData).then((files) => {
      if (files.length > 0) {
        void processFiles(files, slotKind);
        return;
      }
      const detected = extractPastedImageSource(plain, html);
      if (detected.kind === 'image_url') {
        setFormError('');
        setPasteNotice('Descargando imagen desde la URL pegada...');
        void fetchImageUrlAsFile(detected.url)
          .then((f) => processFiles([f], slotKind))
          .catch(() => {
            setPasteNotice('');
            setFormError(
              'No se pudo cargar esa URL directamente (el servidor externo bloquea el acceso). En la captura pulsa clic derecho → «Copiar imagen» y pega con Ctrl+V, o guarda el PNG y arrástralo.'
            );
          });
        return;
      }
      if (detected.kind === 'gofullpage_text') {
        setFormError('');
        setPasteNotice(
          'Has pegado el texto y la URL de la web desde GoFullPage (no la imagen PNG). Abre la captura en GoFullPage y pulsa clic derecho → «Copiar imagen» + Ctrl+V aquí, o pulsa «Descargar PNG» y arrástralo.'
        );
        return;
      }
      setPasteNotice(
        'No se detectó una imagen ni URL de imagen en el portapapeles. Haz primero el pantallazo (Win+Shift+S / ImpPnt) o usa «Adjuntar».'
      );
    });
  };

  const handleClipboardButtonPaste = async (
    slotKind: VerificationProofKind,
    useInline = false
  ) => {
    focusSlotInput(slotKind, useInline);
    setFormError('');
    setPasteNotice('');
    try {
      if (navigator.clipboard && typeof navigator.clipboard.read === 'function') {
        const clipboardItems = await navigator.clipboard.read();
        const files: File[] = [];
        for (const item of clipboardItems) {
          const imgType = item.types.find((t) => t.startsWith('image/'));
          if (imgType) {
            const blob = await item.getType(imgType);
            const ext = imgType.split('/')[1] || 'png';
            files.push(
              new File([blob], `captura-${Date.now()}.${ext}`, { type: imgType })
            );
          }
        }
        if (files.length > 0) {
          await processFiles(files, slotKind);
          return;
        }
      }
      setPasteNotice(
        'Cursor listo dentro de la celda: pulsa Ctrl+V o clic derecho → «Pegar» para cargar tu pantallazo (o usa «Adjuntar»).'
      );
    } catch {
      setPasteNotice(
        'Cursor listo dentro de la celda: pulsa Ctrl+V o clic derecho → «Pegar» para cargar tu pantallazo (o usa «Adjuntar»).'
      );
    }
  };

  const handleSaveForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingListing) return;
    setFormError('');

    const hasFullPageProof = formProofs.some(
      (p) => p.kind !== 'whatsapp_conversacion'
    );
    const hasWhatsAppProof = formProofs.some(
      (p) => p.kind === 'whatsapp_conversacion'
    );

    if (!hasFullPageProof || !hasWhatsAppProof) {
      const missing: string[] = [];
      if (!hasFullPageProof) missing.push('la imagen PNG de la página completa');
      if (!hasWhatsAppProof) missing.push('el pantallazo de WhatsApp');
      setFormError(`Obligatorio adjuntar: ${missing.join(' y ')}.`);
      return;
    }

    const resolvedAdExists = formAdExists ?? formStatus !== 'no_disponible';
    const photosUploadedCount = formProofs.filter((p) => p.kind === 'foto_inmueble').length;

    const parsedNewPrice = Number(formNewPrice.replace(',', '.').trim());
    const validNewPrice =
      formPriceMatches === false && Number.isFinite(parsedNewPrice) && parsedNewPrice > 0
        ? Math.round(parsedNewPrice * 100) / 100
        : undefined;

    const active = activeSession || onStartSession();
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const totalElapsedMs =
      formAccumulatedMs + (formOpenedEpochMs > 0 ? Math.max(0, nowMs - formOpenedEpochMs) : 0);
    const cleanPhone = formPhoneConfirmed ? formSeenPhone.trim() : '';

    const normalizedProofs = formProofs.map((p) => ({
      ...p,
      listingId: editingListing.id,
      verificationId: editingListing.id,
      verifierUid: currentUserUid,
      seenPhone: cleanPhone,
    }));

    const existingProofIds = new Set(
      (localProofsByListing[editingListing.id] || []).map((p) => p.id)
    );
    const newProofs = normalizedProofs.filter((p) => !existingProofIds.has(p.id));

    const record: ListingVerificationRecord = {
      id: editingListing.id,
      listingId: editingListing.id,
      rastreaReference: formatRastreaReference(editingListing),
      portal: inferPortalName(editingListing),
      portalRef: formPortalRef.trim(),
      checkedUrl: formCheckedUrl.trim(),
      status: formStatus,
      verifierUid: currentUserUid,
      verifierName: currentUserName,
      sessionId: active.id,
      sessionStartedAt: active.startedAt,
      clickedAdAt: formClickedAt || nowIso,
      verificationStartedAt: formStartedAt || nowIso,
      verificationDurationMs: Math.round(totalElapsedMs),
      verifiedAt: nowIso,
      phoneConfirmed: formPhoneConfirmed && Boolean(cleanPhone),
      seenPhoneMasked: formPhoneConfirmed ? maskPhoneForBadge(cleanPhone) : '',
      advertiserNameConfirmed: formNameConfirmed && Boolean(formSeenName.trim()),
      seenAdvertiserName: formNameConfirmed ? formSeenName.trim() : '',
      hasDateTimeVisible:
        formHasDateTimeVisible ||
        normalizedProofs.some(
          (p) => p.kind === 'url_y_fecha' || p.kind === 'completa' || p.kind === 'pagina_completa_pdf'
        ),
      hasUrlVisible:
        formHasUrlVisible ||
        normalizedProofs.some(
          (p) => p.kind === 'url_y_fecha' || p.kind === 'completa' || p.kind === 'pagina_completa_pdf'
        ),
      hasContactVisible:
        formHasContactVisible ||
        normalizedProofs.some(
          (p) =>
            p.kind === 'contacto_y_telefono' ||
            p.kind === 'completa' ||
            p.kind === 'pagina_completa_pdf'
        ),
      whatsappChecked: formWhatsappChecked || formTemplateSent === true || hasWhatsAppProof,
      whatsappContactable:
        formWhatsappContactable !== null
          ? formWhatsappContactable
          : formWhatsappChecked || formTemplateSent === true || hasWhatsAppProof
          ? true
          : undefined,
      ownerReplied:
        formOwnerReplied !== null
          ? formOwnerReplied
          : normalizedProofs.some((p) => isWhatsAppReplyProof(p))
          ? true
          : undefined,
      confirmedParticular: formConfirmedParticular,
      visitsAllowed: formVisitsAllowed,
      adExists: resolvedAdExists,
      hasPhotos: resolvedAdExists ? (formHasPhotos ?? photosUploadedCount > 0) : false,
      photosCount: photosUploadedCount,
      phoneMatchesListing:
        resolvedAdExists && formPhoneConfirmed && formPhoneMatches !== null
          ? formPhoneMatches
          : undefined,
      advertiserNameMatchesListing:
        resolvedAdExists &&
        formNameConfirmed &&
        formNameMatches !== null &&
        getOwnerDisplayName(editingListing.advertiserName) !== 'Propietario'
          ? formNameMatches
          : undefined,
      priceMatchesListing:
        resolvedAdExists && formPriceMatches !== null ? formPriceMatches : undefined,
      listingPriceAtCheck: editingListing.price,
      newPriceSeen: validNewPrice,
      templateSent: resolvedAdExists ? (formTemplateSent ?? hasWhatsAppProof) : false,
      proofCount: normalizedProofs.length,
      proofIds: normalizedProofs.map((p) => p.id),
      notes: formNotes.trim(),
      verifierObservations: sanitizeVerifierObservations(formVerifierObservations),
      source: 'local',
    };

    // Build listingPatch to replace wrong or missing phone / owner name / price / URL on the listing itself
    const listingPatch: Partial<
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
    > = {};
    if (resolvedAdExists) {
      const currentPhoneDigits = (editingListing.phoneFull || '').replace(/\D/g, '');
      const nextPhoneDigits = cleanPhone.replace(/\D/g, '');
      if (
        formPhoneConfirmed &&
        cleanPhone &&
        nextPhoneDigits &&
        nextPhoneDigits !== currentPhoneDigits
      ) {
        listingPatch.phoneFull = cleanPhone;
        listingPatch.phoneMasked = maskPhoneForBadge(cleanPhone);
      }

      const nextOwnerName = formNameConfirmed ? formSeenName.trim() : '';
      const currentOwnerRaw = (editingListing.advertiserName || '').trim();
      if (
        nextOwnerName &&
        nextOwnerName.toLowerCase() !== 'propietario' &&
        nextOwnerName.toLowerCase() !== currentOwnerRaw.toLowerCase()
      ) {
        listingPatch.advertiserName = nextOwnerName;
      }

      if (
        typeof parsedNewPrice === 'number' &&
        Number.isFinite(parsedNewPrice) &&
        parsedNewPrice > 0 &&
        parsedNewPrice !== editingListing.price
      ) {
        const rounded = Math.round(parsedNewPrice * 100) / 100;
        listingPatch.previousPrice = editingListing.price;
        listingPatch.price = rounded;
      }
    }
    const safeUrlPatch = normalizeSafeListingUrl(formCheckedUrl);
    if (safeUrlPatch && safeUrlPatch !== editingListing.listingUrl) {
      listingPatch.listingUrl = safeUrlPatch;
    }
    const hasPatch = Object.keys(listingPatch).length > 0;
    if (hasPatch) {
      listingPatch.updatedAt = nowIso;
    }

    setIsSaving(true);
    try {
      await onSaveVerification(record, newProofs, hasPatch ? listingPatch : undefined);
      await deleteVerificationDraft(editingListing.id);
      closeFullModal();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Error al guardar la verificación.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-3 py-5 sm:px-5">
      {/* Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e2e8f0] pb-4">
        <div className="min-w-0">
          <button
            type="button"
            onClick={onBackToSearch}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4f6278] hover:text-[#06143d]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Volver al buscador</span>
          </button>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-[#06143d] sm:text-2xl">
              <ShieldCheck className="h-6 w-6 text-[#0b7a4b]" />
              Panel de Verificador
            </h1>
            {onOpenHelp && (
              <SectionHelpButton
                tourId="verificador"
                onClick={onOpenHelp}
                label="Ver recorrido de ayuda para Verificador"
                compact
              />
            )}
          </div>
          <p className="mt-1 text-sm font-bold text-[#0b7a4b]">
            Hola Verificador {currentUserName || currentUserEmail}
          </p>
          <p className="mt-0.5 text-xs text-[#64748b]">
            Registra tu jornada, abre cada anuncio guardando fecha/hora exacta y
            adjunta capturas demostrando URL, reloj del ordenador, nombre y
            teléfono del anunciante.
          </p>
        </div>

        {/* Active Shift Control */}
        <div
          className={`flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 ${
            activeSession
              ? 'border-[#86efac] bg-[#f0fdf4]'
              : 'border-[#d6dee8] bg-white'
          }`}
        >
          {activeSession ? (
            <>
              <div className="text-xs">
                <p className="flex items-center gap-1.5 font-extrabold text-[#15803d]">
                  <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[#16a34a]" />
                  Jornada activa · <span className="font-mono tabular-nums">{elapsedFormatted}</span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#166534] tabular-nums">
                  Inicio: {formatExactTimestampEs(activeSession.startedAt)} ·{' '}
                  {activeSession.adsOpenedCount} abiertos ·{' '}
                  {activeSession.adsVerifiedCount} verificados
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEndNotes('');
                  setShowEndModal(true);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#dc2626] px-3.5 text-xs font-extrabold text-white hover:bg-[#b91c1c]"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Finalizar jornada</span>
              </button>
            </>
          ) : (
            <>
              <div className="text-xs">
                <p className="font-bold text-[#06143d]">Sin jornada iniciada</p>
                <p className="text-[11px] text-[#64748b]">
                  Pulsa para registrar tu fecha y hora de entrada
                </p>
              </div>
              <button
                type="button"
                onClick={onStartSession}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0b7a4b] px-4 text-xs font-extrabold text-white hover:bg-[#09623d]"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Iniciar jornada</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Persistent Storage & Cloud Sync Status Banner */}
      {cloudSyncStatus && (
        <div
          className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
            cloudSyncStatus.ok
              ? 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]'
              : 'border-[#fde68a] bg-[#fffbeb] text-[#92400e]'
          }`}
        >
          <div className="flex items-start gap-2">
            {cloudSyncStatus.ok ? (
              <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-[#16a34a]" />
            ) : (
              <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-[#d97706]" />
            )}
            <div>
              <p className="font-extrabold">
                {cloudSyncStatus.ok
                  ? 'Guardado automático activo: dispositivo (IndexedDB) + nube (Firebase)'
                  : 'Guardado seguro en este navegador (IndexedDB) · Nube pendiente'}
              </p>
              {!cloudSyncStatus.ok && cloudSyncStatus.message && (
                <p className="mt-0.5 text-[11px]">{cloudSyncStatus.message}</p>
              )}
              {emailActionMsg && (
                <p className="mt-0.5 text-[11px] font-bold text-[#0b7a4b]">
                  {emailActionMsg}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {cloudSyncStatus.ok && onSyncAllToCloud && (
              <button
                type="button"
                disabled={isSyncingAll}
                onClick={() => {
                  setIsSyncingAll(true);
                  void onSyncAllToCloud().finally(() => setIsSyncingAll(false));
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#86efac] bg-white px-3 text-[11px] font-bold text-[#15803d] hover:bg-[#dcfce7] disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncingAll ? 'animate-spin' : ''}`} />
                <span>{isSyncingAll ? 'Sincronizando...' : 'Subir pendientes a la nube'}</span>
              </button>
            )}
            {cloudSyncStatus.reason === 'email_unverified' && onSendVerificationEmail && (
              <button
                type="button"
                disabled={emailActionBusy}
                onClick={() => {
                  setEmailActionBusy(true);
                  setEmailActionMsg('');
                  void onSendVerificationEmail()
                    .then(() =>
                      setEmailActionMsg('Te hemos enviado el correo de verificación. Revisa tu bandeja y luego pulsa «Ya verifiqué».')
                    )
                    .catch((err) =>
                      setEmailActionMsg(
                        err instanceof Error ? err.message : 'No se pudo enviar el correo.'
                      )
                    )
                    .finally(() => setEmailActionBusy(false));
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d97706] px-3 text-[11px] font-bold text-white hover:bg-[#b45309] disabled:opacity-60"
              >
                Enviar correo de verificación
              </button>
            )}
            {cloudSyncStatus.reason === 'signed_out' && onConnectFirebase && (
              <button
                type="button"
                disabled={emailActionBusy}
                onClick={() => {
                  setEmailActionBusy(true);
                  setEmailActionMsg('');
                  void onConnectFirebase()
                    .catch((err) =>
                      setEmailActionMsg(
                        err instanceof Error
                          ? err.message
                          : 'No se pudo abrir el inicio de sesión de Google.'
                      )
                    )
                    .finally(() => setEmailActionBusy(false));
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#06143d] px-3 text-[11px] font-bold text-white hover:bg-[#102766] disabled:opacity-60"
              >
                <Cloud className="h-3.5 w-3.5" />
                <span>{emailActionBusy ? 'Abriendo...' : 'Conectar con Google (Firebase)'}</span>
              </button>
            )}
            {cloudSyncStatus.reason === 'email_unverified' && onRefreshEmailVerified && (
              <button
                type="button"
                disabled={emailActionBusy}
                onClick={() => {
                  setEmailActionBusy(true);
                  setEmailActionMsg('');
                  void onRefreshEmailVerified()
                    .finally(() => setEmailActionBusy(false));
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#fcd34d] bg-white px-3 text-[11px] font-bold text-[#92400e] hover:bg-[#fef3c7] disabled:opacity-60"
              >
                Ya verifiqué mi correo
              </button>
            )}
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-lg border border-[#e2e8f0] bg-white px-3.5 py-3">
          <p className="text-[11px] font-semibold text-[#64748b]">Verificados</p>
          <p className="mt-1 text-xl font-extrabold text-[#06143d] tabular-nums">
            {summary.total}
          </p>
        </div>
        <div className="rounded-lg border border-[#e2e8f0] bg-white px-3.5 py-3">
          <p className="text-[11px] font-semibold text-[#0b7a4b]">Publicados</p>
          <p className="mt-1 text-xl font-extrabold text-[#0b7a4b] tabular-nums">
            {summary.published}
          </p>
        </div>
        <div className="rounded-lg border border-[#e2e8f0] bg-white px-3.5 py-3">
          <p className="text-[11px] font-semibold text-[#b91c1c]">No disponibles</p>
          <p className="mt-1 text-xl font-extrabold text-[#b91c1c] tabular-nums">
            {summary.unavailable}
          </p>
        </div>
        <div className="rounded-lg border border-[#e2e8f0] bg-white px-3.5 py-3">
          <p className="text-[11px] font-semibold text-[#b45309]">Sin contacto</p>
          <p className="mt-1 text-xl font-extrabold text-[#b45309] tabular-nums">
            {summary.noContact}
          </p>
        </div>
        <div className="col-span-2 rounded-lg border border-[#e2e8f0] bg-white px-3.5 py-3 sm:col-span-1">
          <p className="text-[11px] font-semibold text-[#64748b]">Capturas prueba</p>
          <p className="mt-1 text-xl font-extrabold text-[#0073b7] tabular-nums">
            {summary.proofs}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-5 flex flex-wrap gap-1 rounded-lg bg-[#e9edf3] p-1">
        {(
          [
            { id: 'listado', label: `1. Listado maestro — TODOS (${filteredListings.length})` },
            { id: 'verificadas', label: `2. Histórico de verificados (${verifiedList.length})` },
            { id: 'jornadas', label: `3. Histórico de jornadas (${visibleSessions.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`h-9 rounded-md px-3.5 text-xs font-bold transition-colors ${
              tab === t.id
                ? 'bg-white text-[#06143d] shadow-sm'
                : 'text-[#4f6278] hover:text-[#06143d]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="mt-4 rounded-xl border border-[#e2e8f0] bg-white">
        {tab === 'listado' && (
          <div>
            <div className="flex flex-wrap items-center gap-2 border-b border-[#e2e8f0] p-4">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#94a3b8]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por ref, ciudad, calle, teléfono o ref. portal..."
                  className="h-9 w-full rounded-lg border border-[#d6dee8] pl-9 pr-3 text-xs text-[#06143d] focus:border-[#06143d] focus:outline-none"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'all' | 'pendiente' | VerificationStatus)
                }
                className="h-9 rounded-lg border border-[#d6dee8] bg-white px-3 text-xs font-semibold text-[#06143d]"
              >
                <option value="all">Todos los estados</option>
                <option value="pendiente">Pendientes de verificar</option>
                <option value="publicado">Publicados y activos</option>
                <option value="no_disponible">No disponibles / retirados</option>
                <option value="sin_contacto">Sin contacto / teléfono</option>
                <option value="dudoso">En revisión</option>
              </select>
            </div>

            <div className="divide-y divide-[#f1f5f9]">
              {filteredListings.slice(0, visibleCount).map((listing) => {
                const ver = verifications[listing.id];
                const clickedAt = adClickTimestamps[listing.id] || ver?.clickedAdAt;
                const rastreaRef = formatRastreaReference(listing);
                const portalRef =
                  ver?.portalRef ||
                  extractPortalRefFromUrl(listing.listingUrl, listing.reference);
                const ownerName = getOwnerDisplayName(listing.advertiserName);
                const safeUrl = normalizeSafeListingUrl(listing.listingUrl);

                return (
                  <div
                    key={listing.id}
                    className="flex flex-col gap-3 p-4 transition-colors hover:bg-[#f8fafc] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-1 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[#fff0ee] px-2 py-0.5 text-[11px] font-bold text-[#ff4d36]">
                          {listing.type}
                        </span>
                        <strong className="font-mono text-[#06143d]">
                          Ref. {rastreaRef}
                        </strong>
                        {portalRef && (
                          <span className="font-mono text-[11px] text-[#475569]">
                            Portal: {portalRef}
                          </span>
                        )}
                        <span className="font-extrabold text-[#06143d] tabular-nums">
                          {listing.price} €/mes
                        </span>
                        {ver && (
                          <span
                            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-bold ${
                              ver.status === 'publicado'
                                ? 'border-[#9ae0be] bg-[#e6f7ef] text-[#0b7a4b]'
                                : ver.status === 'no_disponible'
                                ? 'border-[#fecaca] bg-[#fef2f2] text-[#b91c1c]'
                                : 'border-[#fde68a] bg-[#fffbeb] text-[#b45309]'
                            }`}
                          >
                            {ver.status === 'publicado' ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : ver.status === 'no_disponible' ? (
                              <XCircle className="h-3 w-3" />
                            ) : (
                              <AlertTriangle className="h-3 w-3" />
                            )}
                            {VERIFICATION_STATUS_LABELS[ver.status]} · {ver.proofCount} captura
                            {ver.proofCount === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>

                      <p className="text-[#334155]">
                        <strong>{listing.neighborhood || listing.city}</strong>, {listing.city}{' '}
                        {listing.street ? `· ${listing.street}` : ''}
                      </p>

                      <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#64748b] tabular-nums">
                        <span>
                          Anunciante: <strong className="text-[#06143d]">{ownerName || 'No indicado'}</strong>
                        </span>
                        <span>
                          Tel: <strong className="font-mono text-[#06143d]">{listing.phoneFull || '—'}</strong>
                        </span>
                        {clickedAt && (
                          <span className="text-[#0369a1]">
                            Abierto: {formatExactTimestampEs(clickedAt)}
                          </span>
                        )}
                        {ver && (
                          <span className="text-[#0b7a4b]">
                            Verificado: {formatExactTimestampEs(ver.verifiedAt)}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {safeUrl ? (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            const targets = buildVerifierLaunchTargets(
                              listing,
                              VERIFIER_DEFAULT_WHATSAPP_MESSAGE
                            );
                            const waBlocked = openVerifierWhatsAppTab(targets.waUrl);
                            window.setTimeout(() => {
                              handleOpenQuickVerification(listing, {
                                waBlocked,
                                waUrl: targets.waUrl,
                                message: targets.message,
                              });
                            }, 60);
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0b7a4b] px-3.5 text-xs font-extrabold text-white transition-colors hover:bg-[#09623d]"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Verificar</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenQuickVerification(listing)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0b7a4b] px-3.5 text-xs font-extrabold text-white transition-colors hover:bg-[#09623d]"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Verificar</span>
                        </button>
                      )}

                      {safeUrl ? (
                        <button
                          type="button"
                          onClick={() => handleOpenAdClick(listing)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0073b7] px-3 text-xs font-extrabold text-white hover:bg-[#005f96]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Ver fotos / Entrar</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#94a3b8]">Sin URL</span>
                      )}

                      <button
                        type="button"
                        onClick={() => openVerificationModal(listing)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#06143d] bg-white px-3 text-xs font-bold text-[#06143d] hover:bg-[#f4f6f9]"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>{ver ? 'Editar verificación' : 'Completa'}</span>
                      </button>

                      {ver && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenProofModal(ver, `${listing.type} en ${listing.city} · Ref. ${rastreaRef}`)
                          }
                          className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#9ae0be] bg-[#e6f7ef] px-2.5 text-xs font-bold text-[#0b7a4b] hover:bg-[#d1fae5]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Ver informe</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredListings.length === 0 && (
                <p className="p-8 text-center text-sm text-[#64748b]">
                  No hay anuncios que coincidan con ese filtro.
                </p>
              )}
            </div>

            {filteredListings.length > visibleCount && (
              <div className="border-t border-[#e2e8f0] p-4 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 40)}
                  className="h-9 rounded-lg border border-[#d6dee8] bg-white px-5 text-xs font-bold text-[#06143d] hover:bg-[#f4f6f9]"
                >
                  Mostrar más (quedan {filteredListings.length - visibleCount})
                </button>
              </div>
            )}
          </div>
        )}

        {tab === 'verificadas' && (
          <div className="overflow-x-auto">
            {verifiedList.length === 0 ? (
              <p className="p-10 text-center text-sm text-[#64748b]">
                Todavía no hay anuncios verificados registrados.
              </p>
            ) : (
              <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e2e8f0] bg-[#f8fafc] text-[11px] font-bold text-[#475569]">
                    <th className="px-4 py-2.5">Ref. / Portal</th>
                    <th className="px-3 py-2.5">Estado</th>
                    <th className="px-3 py-2.5">Verificador</th>
                    <th className="px-3 py-2.5">Entró al anuncio</th>
                    <th className="px-3 py-2.5">Guardó prueba</th>
                    <th className="px-3 py-2.5 text-center">Tiempo</th>
                    <th className="px-3 py-2.5">Contacto / Tel.</th>
                    <th className="px-3 py-2.5 text-center">Capturas</th>
                    <th className="px-4 py-2.5 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1f5f9]">
                  {verifiedList.map((v) => (
                    <tr key={v.id} className="hover:bg-[#f8fafc]">
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-[#06143d]">
                          {v.rastreaReference || v.listingId}
                        </p>
                        <p className="text-[11px] text-[#64748b]">
                          {v.portal} · {v.portalRef || '—'}
                        </p>
                      </td>
                      <td className="px-3 py-3 font-bold">
                        <span
                          className={
                            v.status === 'publicado'
                              ? 'text-[#0b7a4b]'
                              : v.status === 'no_disponible'
                              ? 'text-[#b91c1c]'
                              : 'text-[#b45309]'
                          }
                        >
                          {VERIFICATION_STATUS_LABELS[v.status]}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-[#334155]">{v.verifierName}</td>
                      <td className="px-3 py-3 text-[#0369a1] tabular-nums">
                        {formatExactTimestampEs(v.clickedAdAt)}
                      </td>
                      <td className="px-3 py-3 text-[#06143d] tabular-nums">
                        {formatExactTimestampEs(v.verifiedAt)}
                      </td>
                      <td className="px-3 py-3 text-center font-mono font-bold text-[#0369a1] tabular-nums">
                        {formatStopwatchMs(v.verificationDurationMs)}
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-semibold text-[#06143d]">
                          {v.advertiserNameConfirmed ? v.seenAdvertiserName || 'Sí' : 'Sin nombre'}
                        </p>
                        <p className="font-mono text-[11px] text-[#64748b]">
                          {v.phoneConfirmed ? v.seenPhoneMasked || 'Confirmado' : 'Sin teléfono'}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-center font-bold text-[#06143d] tabular-nums">
                        {v.proofCount}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenProofModal(v)}
                          className="h-7 rounded border border-[#9ae0be] bg-[#e6f7ef] px-2.5 text-[11px] font-bold text-[#0b7a4b] hover:bg-[#d1fae5]"
                        >
                          Ver informe
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === 'jornadas' && (
          <div className="overflow-x-auto">
            {visibleSessions.length === 0 ? (
              <p className="p-10 text-center text-sm text-[#64748b]">
                Todavía no hay jornadas de verificación registradas.
              </p>
            ) : (
              <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e2e8f0] bg-[#f8fafc] text-[11px] font-bold text-[#475569]">
                    <th className="px-4 py-2.5">Verificador</th>
                    <th className="px-3 py-2.5">Entrada (fecha/hora)</th>
                    <th className="px-3 py-2.5">Salida (fecha/hora)</th>
                    <th className="px-3 py-2.5">Duración</th>
                    <th className="px-3 py-2.5 text-center">Anuncios abiertos</th>
                    <th className="px-3 py-2.5 text-center">Verificados</th>
                    <th className="px-4 py-2.5">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1f5f9]">
                  {visibleSessions.map((s) => (
                    <tr key={s.id} className="hover:bg-[#f8fafc]">
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#06143d]">{s.verifierName}</p>
                        <p className="text-[11px] text-[#64748b]">{s.verifierEmail}</p>
                      </td>
                      <td className="px-3 py-3 text-[#06143d] tabular-nums">
                        {formatExactTimestampEs(s.startedAt)}
                      </td>
                      <td className="px-3 py-3 text-[#475569] tabular-nums">
                        {s.endedAt ? formatExactTimestampEs(s.endedAt) : 'En curso'}
                      </td>
                      <td className="px-3 py-3 font-semibold text-[#06143d] tabular-nums">
                        {formatDurationMs(getSessionDurationMs(s, nowTick))}
                      </td>
                      <td className="px-3 py-3 text-center font-semibold text-[#0369a1] tabular-nums">
                        {s.adsOpenedCount}
                      </td>
                      <td className="px-3 py-3 text-center font-extrabold text-[#0b7a4b] tabular-nums">
                        {s.adsVerifiedCount}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-bold ${
                            s.status === 'activa' ? 'text-[#0b7a4b]' : 'text-[#64748b]'
                          }`}
                        >
                          {s.status === 'activa' ? 'Activa' : 'Finalizada'}
                        </span>
                        {s.notes && (
                          <p className="mt-0.5 max-w-[200px] truncate text-[11px] text-[#64748b]">
                            {s.notes}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* Verification Form Modal */}
      {editingListing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#06143d]/60 p-3 backdrop-blur-[1px] sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Registrar verificación de anuncio"
          onPaste={handlePaste}
        >
          <div className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#d6dee8] bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-[#e2e8f0] bg-white px-5 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[11px] font-extrabold tracking-wide text-[#0b7a4b] uppercase">
                    Registro de verificación con prueba
                  </p>
                  <span className="inline-flex items-center gap-1 rounded border border-[#bae6fd] bg-[#f0f9ff] px-2 py-0.5 font-mono text-[11px] font-extrabold text-[#0369a1] tabular-nums">
                    <Clock className="h-3 w-3" />
                    {formatStopwatchMs(
                      formAccumulatedMs +
                        (formOpenedEpochMs > 0 ? Math.max(0, nowTick - formOpenedEpochMs) : 0)
                    )}
                  </span>
                  {lastAutoSavedAt && (
                    <span className="text-[10px] font-semibold text-[#0b7a4b] tabular-nums">
                      · Autoguardado{' '}
                      {new Date(lastAutoSavedAt).toLocaleTimeString('es-ES', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  )}
                  {draftRestored && (
                    <span className="rounded bg-[#ecfdf5] px-1.5 py-0.5 text-[10px] font-bold text-[#047857]">
                      Borrador recuperado
                    </span>
                  )}
                </div>
                <h2 className="mt-0.5 truncate font-display text-lg font-extrabold text-[#06143d]">
                  {editingListing.type} en {editingListing.city} · Ref.{' '}
                  {formatRastreaReference(editingListing)}
                </h2>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="submit"
                  form="full-verification-form"
                  disabled={isSaving || isUploading}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0b7a4b] px-4 text-xs font-extrabold text-white shadow-sm hover:bg-[#09623d] disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{isSaving ? 'Guardando...' : 'Finalizar'}</span>
                </button>
                <button
                  type="button"
                  onClick={closeFullModal}
                  aria-label="Cerrar"
                  className="rounded-lg p-1.5 text-[#64748b] hover:bg-[#f4f6f9]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <form id="full-verification-form" onSubmit={handleSaveForm} className="space-y-4 p-5">
              {/* Hidden shared file pickers triggered by Adjuntar buttons */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf,.pdf"
                multiple
                onChange={handleFileChange}
                className="sr-only"
              />
              <input
                ref={pdfFileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                multiple
                onChange={(e) => {
                  if (e.target.files) {
                    void processFiles(e.target.files, 'pagina_completa_pdf');
                  }
                }}
                className="sr-only"
              />
              {/* 1. FIRST: Load PNG screenshot of the listing webpage */}
              {(() => {
                const fullPageProofs = formProofs.filter(isFullPageScreenshotProof);
                const isFullOver = draggingSlot === 'completa';
                const isFullUploading = uploadingSlot === 'completa';
                return (
                  <div
                    onClick={() => focusSlotInput('completa')}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setDraggingSlot('completa');
                      setActivePasteSlot('completa');
                    }}
                    onDragLeave={() => setDraggingSlot(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setDraggingSlot(null);
                      if (e.dataTransfer?.files) {
                        void processFiles(e.dataTransfer.files, 'completa');
                      }
                    }}
                    className={`rounded-xl border-2 border-dashed p-3.5 transition-colors ${
                      isFullOver
                        ? 'border-[#0b7a4b] bg-[#ecfdf5]'
                        : fullPageProofs.length > 0
                        ? 'border-[#86efac] bg-[#f0fdf4]'
                        : 'border-[#0073b7] bg-[#f0f9ff]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#06143d]">
                          <ImagePlus className="h-4 w-4 shrink-0 text-[#0073b7]" />
                          <span>1. Cargar PNG de la pantalla de la web del anuncio</span>
                          <span className="text-[10px] font-extrabold tracking-wide text-[#0073b7] uppercase">
                            · Obligatorio
                          </span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#475569]">
                          Haz pantallazo de la web del anuncio mientras carga WhatsApp, arrastra el <strong>.png / .jpg</strong>, pega con <strong>Ctrl+V</strong> o pulsa adjuntar.
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleClipboardButtonPaste('completa');
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#06143d] px-3 text-xs font-bold text-white hover:bg-[#102766] disabled:opacity-60"
                        >
                          <ClipboardPaste className="h-3.5 w-3.5" />
                          <span>Pegar</span>
                        </button>
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={(e) => {
                            e.stopPropagation();
                            triggerProofUpload('completa');
                          }}
                          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#0073b7] px-3.5 text-xs font-extrabold text-white transition-colors hover:bg-[#005f96] disabled:opacity-60"
                        >
                          <ImagePlus className="h-3.5 w-3.5" />
                          <span>{isFullUploading ? 'Cargando...' : 'Adjuntar PNG'}</span>
                        </button>
                      </div>
                    </div>

                    <input
                      ref={(el) => {
                        slotInputRefs.current.completa = el;
                      }}
                      type="text"
                      value=""
                      onChange={() => {}}
                      onFocus={() => setActivePasteSlot('completa')}
                      onPaste={(e) => handlePasteIntoSlot(e, 'completa')}
                      placeholder="Cursor aquí · Ctrl+V / Pegar PNG de la pantalla de la web del anuncio"
                      aria-label="Pegar PNG de la pantalla de la web del anuncio"
                      className="mt-2 h-9 w-full cursor-text rounded-lg border border-[#7dd3fc] bg-white px-3 text-center text-[11px] font-semibold text-[#06143d] placeholder:text-[#64748b] focus:border-[#0073b7] focus:outline-none"
                    />

                    {fullPageProofs.length > 0 && (
                      <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {fullPageProofs.map((sp) => (
                          <div
                            key={sp.id}
                            className="relative aspect-video overflow-hidden rounded-lg border border-[#86efac] bg-white"
                          >
                            {isPdfProofDataUrl(sp.dataUrl) ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDownloadProofPdf(sp);
                                }}
                                className="flex h-full w-full items-center justify-center bg-[#fef2f2] px-2 text-xs font-bold text-[#b91c1c]"
                              >
                                <FileText className="mr-1 h-4 w-4 shrink-0" />
                                <span className="truncate">{sp.caption || 'PDF'}</span>
                              </button>
                            ) : (
                              <img
                                src={sp.dataUrl}
                                alt="Pantalla de la web del anuncio"
                                className="h-full w-full object-contain"
                              />
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setFormProofs((prev) => prev.filter((p) => p.id !== sp.id));
                                if (editingListing) {
                                  onDeleteProof(editingListing.id, sp.id);
                                }
                              }}
                              aria-label="Eliminar imagen"
                              className="absolute top-1 right-1 rounded bg-[#dc2626] p-0.5 text-white hover:bg-[#b91c1c]"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Auto timestamps */}
              <div className="grid gap-2 rounded-lg border border-[#bae6fd] bg-[#f0f9ff] p-3 text-xs sm:grid-cols-2">
                <div className="flex items-center gap-2 text-[#0c4a6e]">
                  <CalendarClock className="h-4 w-4 shrink-0" />
                  <div>
                    <p className="text-[10px] font-semibold uppercase">
                      Inicio jornada
                    </p>
                    <p className="font-extrabold tabular-nums">
                      {activeSession
                        ? formatExactTimestampEs(activeSession.startedAt)
                        : 'Se iniciará al guardar'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-[#0c4a6e]">
                  <Clock className="h-4 w-4 shrink-0" />
                  <div>
                    <p className="text-[10px] font-semibold uppercase">
                      Hora clic «Entrar al anuncio»
                    </p>
                    <p className="font-extrabold tabular-nums">
                      {formatExactTimestampEs(formClickedAt)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Screenshot requirements reminder */}
              <div className="rounded-lg border border-[#fde68a] bg-[#fffbeb] px-3.5 py-2.5 text-xs text-[#92400e]">
                <p className="font-extrabold">
                  Qué debe verse en el pantallazo de prueba:
                </p>
                <p className="mt-1 leading-relaxed">
                  1) <strong>URL del anuncio abierta arriba</strong> · 2){' '}
                  <strong>Fecha y hora de tu ordenador abajo</strong> · 3){' '}
                  <strong>Baja hasta donde pone quién anuncia</strong> (nombre si
                  tiene y <strong>teléfono</strong>) · 4){' '}
                  <strong>Referencia del portal</strong>.
                </p>
              </div>

              {/* Result & Portal Ref */}
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-bold text-[#06143d]">
                    Resultado de la verificación
                  </span>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as VerificationStatus)}
                    className="mt-1 h-9 w-full rounded-lg border border-[#d6dee8] bg-white px-2.5 text-xs font-semibold text-[#06143d]"
                  >
                    <option value="publicado">Publicado y activo</option>
                    <option value="no_disponible">No disponible / retirado</option>
                    <option value="sin_contacto">Sin teléfono / contacto oculto</option>
                    <option value="dudoso">Pendiente de revisión</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-bold text-[#06143d]">
                    Referencia del anuncio en el portal
                  </span>
                  <input
                    type="text"
                    value={formPortalRef}
                    onChange={(e) => setFormPortalRef(e.target.value)}
                    placeholder="Ej.: ID-104928374"
                    className="mt-1 h-9 w-full rounded-lg border border-[#d6dee8] px-3 font-mono text-xs text-[#06143d]"
                  />
                </label>

                <div className="sm:col-span-2">
                  <label className="block">
                    <span className="text-xs font-bold text-[#06143d]">
                      URL del anuncio comprobada
                    </span>
                    <div className="mt-1 flex flex-wrap gap-2 sm:flex-nowrap">
                      <input
                        type="url"
                        value={formCheckedUrl}
                        onChange={(e) => setFormCheckedUrl(e.target.value)}
                        placeholder="https://..."
                        className="h-9 min-w-0 flex-1 rounded-lg border border-[#d6dee8] px-3 font-mono text-xs text-[#06143d]"
                      />
                      {(() => {
                        const safeTargetUrl = normalizeSafeListingUrl(
                          formCheckedUrl || editingListing.listingUrl
                        );
                        return safeTargetUrl ? (
                          <a
                            href={safeTargetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => onRecordAdClick(editingListing)}
                            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0073b7] px-3.5 text-xs font-extrabold text-white transition-colors hover:bg-[#005f96]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>Ir al anuncio</span>
                          </a>
                        ) : null;
                      })()}
                    </div>
                  </label>
                </div>

                {(() => {
                  const waProofs = formProofs.filter((p) => p.kind === 'whatsapp_conversacion');
                  const isWaOver = draggingSlot === 'whatsapp_conversacion';
                  const isWaUploading = uploadingSlot === 'whatsapp_conversacion';
                  return (
                    <div
                      onClick={() => focusSlotInput('whatsapp_conversacion')}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setDraggingSlot('whatsapp_conversacion');
                        setActivePasteSlot('whatsapp_conversacion');
                      }}
                      onDragLeave={() => setDraggingSlot(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setDraggingSlot(null);
                        if (e.dataTransfer?.files) {
                          void processFiles(e.dataTransfer.files, 'whatsapp_conversacion');
                        }
                      }}
                      className={`sm:col-span-2 rounded-xl border-2 border-dashed p-3 transition-colors ${
                        isWaOver
                          ? 'border-[#0b7a4b] bg-[#ecfdf5]'
                          : waProofs.length > 0
                          ? 'border-[#86efac] bg-[#f0fdf4]'
                          : 'border-[#86efac] bg-[#f0fdf4]/50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#06143d]">
                            <ClipboardPaste className="h-4 w-4 shrink-0 text-[#0b7a4b]" />
                            <span>2. Pantallazo de WhatsApp</span>
                            <span className="text-[10px] font-extrabold tracking-wide text-[#0b7a4b] uppercase">
                              · Obligatorio
                            </span>
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#475569]">
                            Pega con <strong>Ctrl+V</strong>, arrastra o adjunta la captura de la conversación de WhatsApp.
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isUploading}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleClipboardButtonPaste('whatsapp_conversacion');
                            }}
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#0b7a4b] px-3 text-xs font-extrabold text-white hover:bg-[#09623d] disabled:opacity-60"
                          >
                            <ClipboardPaste className="h-3.5 w-3.5" />
                            <span>{isWaUploading ? 'Cargando...' : 'Pegar'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isUploading}
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerProofUpload('whatsapp_conversacion');
                            }}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#86efac] bg-white px-3 text-xs font-bold text-[#065f46] hover:bg-[#dcfce7] disabled:opacity-60"
                          >
                            <ImagePlus className="h-3.5 w-3.5" />
                            <span>Adjuntar</span>
                          </button>
                        </div>
                      </div>

                      <input
                        ref={(el) => {
                          slotInputRefs.current.whatsapp_conversacion = el;
                        }}
                        type="text"
                        value=""
                        onChange={() => {}}
                        onFocus={() => setActivePasteSlot('whatsapp_conversacion')}
                        onPaste={(e) => handlePasteIntoSlot(e, 'whatsapp_conversacion')}
                        placeholder="Cursor aquí · Ctrl+V / Pegar pantallazo de WhatsApp"
                        aria-label="Pegar pantallazo de WhatsApp"
                        className="mt-2 h-8 w-full cursor-text rounded-lg border border-[#cbd5e1] bg-white px-3 text-center text-[11px] font-semibold text-[#06143d] placeholder:text-[#64748b] focus:border-[#0b7a4b] focus:outline-none"
                      />

                      {waProofs.length > 0 && (
                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {waProofs.map((sp) => (
                            <div
                              key={sp.id}
                              className="relative aspect-video overflow-hidden rounded-md border border-[#86efac] bg-slate-100"
                            >
                              <img
                                src={sp.dataUrl}
                                alt="Pantallazo de WhatsApp"
                                className="h-full w-full object-contain"
                              />
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setFormProofs((prev) => prev.filter((p) => p.id !== sp.id));
                                  if (editingListing) {
                                    onDeleteProof(editingListing.id, sp.id);
                                  }
                                }}
                                aria-label="Eliminar pantallazo de WhatsApp"
                                className="absolute top-1 right-1 rounded bg-[#dc2626] p-0.5 text-white shadow hover:bg-[#b91c1c]"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* 3 Dedicated Paste + Attach Screenshot Cells */}
              <div className="space-y-2 rounded-xl border border-[#bae6fd] bg-[#f0f9ff]/60 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-extrabold tracking-wide text-[#06143d] uppercase">
                    Celdas rápidas de pantallazos (pegar con Ctrl+V o adjuntar)
                  </p>
                  <span className="text-[11px] font-semibold text-[#0369a1]">
                    {formProofs.length}/15 capturas
                  </span>
                </div>

                {pasteNotice && (
                  <p
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                      pasteNotice.startsWith('Captura cargada')
                        ? 'border-[#86efac] bg-[#f0fdf4] text-[#166534]'
                        : 'border-[#fcd34d] bg-[#fffbeb] text-[#92400e]'
                    }`}
                  >
                    {pasteNotice}
                  </p>
                )}

                <div className="grid gap-2.5 sm:grid-cols-3">
                  {(
                    [
                      {
                        kind: (formAdExists === false
                          ? 'anuncio_retirado'
                          : 'completa') as VerificationProofKind,
                        title: 'Verificar URL anuncio',
                        hint:
                          formAdExists === false
                            ? 'Captura del anuncio retirado'
                            : 'URL arriba + fecha y hora',
                        accent: 'border-[#06143d]',
                        btnBg: 'bg-[#06143d] hover:bg-[#102766]',
                        match: (p: VerificationProofImage) =>
                          p.kind === 'completa' || p.kind === 'anuncio_retirado',
                      },
                      {
                        kind: 'foto_inmueble' as VerificationProofKind,
                        title: 'Pantallazo fotos',
                        hint: 'Opcional (si quieres añadir fotos)',
                        accent: 'border-[#0073b7]',
                        btnBg: 'bg-[#0073b7] hover:bg-[#005f96]',
                        match: (p: VerificationProofImage) => p.kind === 'foto_inmueble',
                      },
                      {
                        kind: 'contacto_y_telefono' as VerificationProofKind,
                        title: 'Pantallazo nombre y tel.',
                        hint: 'Nombre y teléfono visibles',
                        accent: 'border-[#0b7a4b]',
                        btnBg: 'bg-[#0b7a4b] hover:bg-[#09623d]',
                        match: (p: VerificationProofImage) =>
                          p.kind === 'contacto_y_telefono',
                      },
                    ] as const
                  ).map((slot) => {
                    const slotProofs = formProofs.filter(slot.match);
                    const isFocused = activePasteSlot === slot.kind;
                    const isOver = draggingSlot === slot.kind;
                    const isSlotUploading = uploadingSlot === slot.kind;
                    return (
                      <div
                        key={slot.kind}
                        onClick={() => focusSlotInput(slot.kind)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setDraggingSlot(slot.kind);
                          setActivePasteSlot(slot.kind);
                        }}
                        onDragLeave={() => setDraggingSlot(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setDraggingSlot(null);
                          if (e.dataTransfer?.files) {
                            void processFiles(e.dataTransfer.files, slot.kind);
                          }
                        }}
                        className={`flex flex-col justify-between rounded-xl border-2 border-dashed bg-white p-2.5 transition-all ${
                          isOver
                            ? 'border-[#0b7a4b] bg-[#ecfdf5]'
                            : isFocused
                            ? `${slot.accent} ring-2 ring-[#06143d]/10`
                            : 'border-[#cbd5e1] hover:border-[#94a3b8]'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-1.5">
                            <div className="min-w-0">
                              <p className="text-[11px] font-extrabold text-[#06143d]">
                                {slot.title}
                              </p>
                              <p className="text-[10px] text-[#64748b]">{slot.hint}</p>
                            </div>
                            <span
                              className={`shrink-0 text-[10px] font-extrabold tabular-nums ${
                                slotProofs.length > 0
                                  ? 'text-[#0b7a4b]'
                                  : 'text-[#b45309]'
                              }`}
                            >
                              {isSlotUploading
                                ? 'Cargando...'
                                : slotProofs.length > 0
                                ? `Cargado (${slotProofs.length})`
                                : 'Pend.'}
                            </span>
                          </div>

                          {/* Real focusable input so blinking cursor, Ctrl+V and right-click Pegar always work */}
                          <input
                            ref={(el) => {
                              slotInputRefs.current[slot.kind] = el;
                            }}
                            type="text"
                            value=""
                            onChange={() => {
                              // Keep input clean; only image paste is handled
                            }}
                            onFocus={() => setActivePasteSlot(slot.kind)}
                            onPaste={(e) => handlePasteIntoSlot(e, slot.kind)}
                            placeholder="Cursor aquí · Ctrl+V / Pegar"
                            aria-label={`Pegar pantallazo en ${slot.title}`}
                            className="mt-2 h-9 w-full cursor-text rounded-lg border border-[#cbd5e1] bg-[#f8fafc] px-2.5 text-center text-[11px] font-semibold text-[#06143d] placeholder:text-[#64748b] focus:border-[#06143d] focus:bg-white focus:outline-none"
                          />

                          {slotProofs.length > 0 && (
                            <div className="mt-2 grid grid-cols-2 gap-1.5">
                              {slotProofs.map((sp) => (
                                <div
                                  key={sp.id}
                                  className="relative aspect-video overflow-hidden rounded-md border border-[#86efac] bg-slate-100"
                                >
                                  <img
                                    src={sp.dataUrl}
                                    alt={slot.title}
                                    className="h-full w-full object-contain"
                                  />
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setFormProofs((prev) =>
                                        prev.filter((p) => p.id !== sp.id)
                                      );
                                      if (editingListing) {
                                        onDeleteProof(editingListing.id, sp.id);
                                      }
                                    }}
                                    aria-label="Eliminar captura"
                                    className="absolute top-1 right-1 rounded bg-[#dc2626] p-0.5 text-white shadow hover:bg-[#b91c1c]"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="mt-2 flex gap-1.5">
                          <button
                            type="button"
                            disabled={isUploading}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleClipboardButtonPaste(slot.kind);
                            }}
                            className={`inline-flex h-7 flex-1 items-center justify-center gap-1 rounded-md px-2 text-[10px] font-bold text-white disabled:opacity-60 ${slot.btnBg}`}
                          >
                            <ClipboardPaste className="h-3 w-3" />
                            <span>Pegar</span>
                          </button>
                          <button
                            type="button"
                            disabled={isUploading}
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerProofUpload(slot.kind);
                            }}
                            className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded-md border border-[#d6dee8] bg-white px-2 text-[10px] font-bold text-[#06143d] hover:bg-[#f4f6f9] disabled:opacity-60"
                          >
                            <ImagePlus className="h-3 w-3" />
                            <span>Adjuntar</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Guided SI/NO Verification Checklist */}
              {(() => {
                const listingOwner = getOwnerDisplayName(editingListing.advertiserName);
                const listingPhone = (editingListing.phoneFull || '')
                  .replace(/^(?:\+34|0034)\s*/, '')
                  .trim();
                const waText = VERIFIER_DEFAULT_WHATSAPP_MESSAGE;
                const waWebUrl = buildVerifierWhatsAppUrl(
                  formSeenPhone || listingPhone || '',
                  waText
                );

                const renderInlinePasteDropZone = (
                  kind: VerificationProofKind,
                  placeholder: string,
                  btnClass: string,
                  borderAccent: string
                ) => {
                  const items = formProofs.filter((p) =>
                    kind === 'completa' || kind === 'anuncio_retirado'
                      ? p.kind === 'completa' || p.kind === 'anuncio_retirado'
                      : p.kind === kind
                  );
                  const isOver = draggingInlineSlot === kind;
                  const isBusy = uploadingSlot === kind;
                  return (
                    <div
                      onClick={() => focusSlotInput(kind, true)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setDraggingInlineSlot(kind);
                        setActivePasteSlot(kind);
                      }}
                      onDragLeave={() => setDraggingInlineSlot(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setDraggingInlineSlot(null);
                        if (e.dataTransfer?.files) {
                          void processFiles(e.dataTransfer.files, kind);
                        }
                      }}
                      className={`mt-2.5 rounded-xl border-2 border-dashed p-3 transition-colors ${
                        isOver
                          ? 'border-[#0b7a4b] bg-[#ecfdf5]'
                          : `${borderAccent} bg-[#f8fafc]`
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          ref={(el) => {
                            inlineInputRefs.current[kind] = el;
                          }}
                          type="text"
                          value=""
                          onChange={() => {
                            // Only image paste handled
                          }}
                          onFocus={() => setActivePasteSlot(kind)}
                          onPaste={(e) => handlePasteIntoSlot(e, kind)}
                          placeholder={placeholder}
                          aria-label={placeholder}
                          className="h-9 min-w-[210px] flex-1 cursor-text rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs font-semibold text-[#06143d] placeholder:text-[#64748b] focus:border-[#06143d] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleClipboardButtonPaste(kind, true);
                          }}
                          className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold text-white disabled:opacity-60 ${btnClass}`}
                        >
                          <ClipboardPaste className="h-3.5 w-3.5" />
                          <span>Pegar</span>
                        </button>
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={(e) => {
                            e.stopPropagation();
                            triggerProofUpload(kind);
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs font-bold text-[#06143d] hover:bg-[#f1f5f9] disabled:opacity-60"
                        >
                          <ImagePlus className="h-3.5 w-3.5" />
                          <span>Adjuntar</span>
                        </button>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#64748b]">
                          Arrastra tu captura aquí, pon el cursor en la celda y pulsa{' '}
                          <strong className="text-[#06143d]">Ctrl+V</strong> o clic derecho →{' '}
                          <strong className="text-[#06143d]">Pegar</strong>.
                        </span>
                        <span
                          className={`font-bold tabular-nums ${
                            items.length > 0 ? 'text-[#0b7a4b]' : 'text-[#b45309]'
                          }`}
                        >
                          {isBusy
                            ? 'Cargando...'
                            : items.length > 0
                            ? `${items.length} cargada${items.length === 1 ? '' : 's'}`
                            : 'Pendiente'}
                        </span>
                      </div>

                      {items.length > 0 && (
                        <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {items.map((img) => (
                            <div
                              key={img.id}
                              className="relative aspect-video overflow-hidden rounded-lg border border-[#86efac] bg-white"
                            >
                              {isPdfProofDataUrl(img.dataUrl) ? (
                                <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[#fef2f2] px-2 text-center text-[#b91c1c]">
                                  <FileText className="h-5 w-5 shrink-0" />
                                  <span className="max-w-full truncate text-[10px] font-bold">
                                    {img.caption || 'Archivo PDF'}
                                  </span>
                                </div>
                              ) : (
                                <img
                                  src={img.dataUrl}
                                  alt="Captura cargada"
                                  className="h-full w-full object-contain"
                                />
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setFormProofs((prev) =>
                                    prev.filter((p) => p.id !== img.id)
                                  );
                                  if (editingListing) {
                                    onDeleteProof(editingListing.id, img.id);
                                  }
                                }}
                                aria-label="Eliminar captura"
                                className="absolute top-1 right-1 rounded bg-[#dc2626] p-1 text-white shadow hover:bg-[#b91c1c]"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                };

                return (
                  <div className="space-y-2.5">
                    <p className="text-xs font-extrabold tracking-wide text-[#06143d] uppercase">
                      2. Checklist de verificación (SÍ / NO)
                    </p>

                    {/* Q1: Exists */}
                    <div className="rounded-xl border border-[#dce3ec] bg-[#f8fafc] p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0 flex-1 text-xs">
                          <p className="font-extrabold text-[#06143d]">
                            1. ¿Existe / existió el anuncio en el portal?
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#64748b]">
                            Adjunta, arrastra o pega al menos 1 pantallazo demostrando URL arriba, fecha/hora abajo y estado del anuncio.
                          </p>
                        </div>
                        {renderYesNo(formAdExists, (val) => {
                          setFormAdExists(val);
                          if (!val) setFormStatus('no_disponible');
                          else if (formStatus === 'no_disponible') setFormStatus('publicado');
                        })}
                      </div>
                      {renderInlinePasteDropZone(
                        formAdExists === false ? 'anuncio_retirado' : 'completa',
                        formAdExists === false
                          ? 'Cursor aquí · Ctrl+V pantallazo (no existe)'
                          : 'Cursor aquí · Ctrl+V pantallazo del anuncio',
                        'bg-[#06143d] hover:bg-[#102766]',
                        'border-[#cbd5e1]'
                      )}
                    </div>

                    {formAdExists !== false && (
                      <>
                        {/* Q2: Has photos */}
                        <div className="rounded-xl border border-[#dce3ec] bg-white p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0 flex-1 text-xs">
                              <p className="font-extrabold text-[#06143d]">
                                2. ¿Tiene fotos el anuncio?
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#64748b]">
                                Opcional: si lo deseas, añade, arrastra o pega algún pantallazo de las fotos del inmueble.
                              </p>
                            </div>
                            {renderYesNo(formHasPhotos, (val) => setFormHasPhotos(val))}
                          </div>
                          {formHasPhotos === true &&
                            renderInlinePasteDropZone(
                              'foto_inmueble',
                              'Cursor aquí · Ctrl+V pantallazo de fotos',
                              'bg-[#0073b7] hover:bg-[#005f96]',
                              'border-[#7dd3fc]'
                            )}
                        </div>

                        {/* Q3 & Q4: Phone exists & matches */}
                        <div className="space-y-3 rounded-xl border border-[#dce3ec] bg-white p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0 flex-1 text-xs">
                              <p className="font-extrabold text-[#06143d]">
                                3. ¿Tiene teléfono el anuncio?
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#64748b]">
                                En nuestro listado:{' '}
                                <strong className="font-mono text-[#06143d]">
                                  {listingPhone || 'No registrado'}
                                </strong>
                              </p>
                            </div>
                            {renderYesNo(formPhoneConfirmed, (val) => {
                              setFormPhoneConfirmed(val);
                              if (!val) {
                                setFormPhoneMatches(null);
                                setFormStatus('sin_contacto');
                              } else if (formStatus === 'sin_contacto') {
                                setFormStatus('publicado');
                              }
                            })}
                          </div>

                          {formPhoneConfirmed && (
                            <div className="space-y-2 border-t border-[#e2e8f0] pt-2.5">
                              {listingPhone ? (
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-xs font-bold text-[#06143d]">
                                    ¿Coincide el teléfono con el de nuestro listado?
                                  </p>
                                  {renderYesNo(formPhoneMatches, (val) => {
                                    setFormPhoneMatches(val);
                                    if (val) setFormSeenPhone(listingPhone);
                                  })}
                                </div>
                              ) : null}
                              <label className="block">
                                <span
                                  className={`text-[11px] font-bold ${
                                    !listingPhone || formPhoneMatches === false
                                      ? 'text-[#b45309]'
                                      : 'text-[#475569]'
                                  }`}
                                >
                                  {!listingPhone
                                    ? 'Teléfono correcto (añadir al anuncio) *'
                                    : formPhoneMatches === false
                                    ? 'Teléfono correcto (sustituye al anterior) *'
                                    : 'Teléfono del anuncio (edita si cambia y se sustituirá)'}
                                </span>
                                <input
                                  type="text"
                                  value={formSeenPhone}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    setFormSeenPhone(v);
                                    if (
                                      listingPhone &&
                                      v.replace(/\D/g, '') !== listingPhone.replace(/\D/g, '') &&
                                      formPhoneMatches === true
                                    ) {
                                      setFormPhoneMatches(false);
                                    }
                                  }}
                                  placeholder="Escribe el teléfono correcto visto en el portal..."
                                  className={`mt-1 h-9 w-full rounded-lg border px-3 font-mono text-xs text-[#06143d] ${
                                    !listingPhone || formPhoneMatches === false
                                      ? 'border-[#f59e0b] bg-[#fffbeb] font-semibold'
                                      : 'border-[#d6dee8] bg-[#f8fafc]'
                                  }`}
                                />
                              </label>
                            </div>
                          )}
                        </div>

                        {/* Q5 & Q6: Owner name exists & matches */}
                        {(() => {
                          const hasOurRealOwnerName = Boolean(
                            listingOwner && listingOwner !== 'Propietario'
                          );
                          return (
                            <div className="space-y-3 rounded-xl border border-[#dce3ec] bg-white p-3.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="min-w-0 flex-1 text-xs">
                                  <p className="font-extrabold text-[#06143d]">
                                    4. ¿Tiene puesto el anuncio el nombre del propietario?
                                  </p>
                                  <p className="mt-0.5 text-[11px] text-[#64748b]">
                                    En nuestro anuncio:{' '}
                                    <strong
                                      className={
                                        hasOurRealOwnerName
                                          ? 'text-[#06143d]'
                                          : 'text-[#b45309]'
                                      }
                                    >
                                      {hasOurRealOwnerName
                                        ? listingOwner
                                        : 'Sin nombre registrado'}
                                    </strong>
                                  </p>
                                </div>
                                {renderYesNo(formNameConfirmed, (val) => {
                                  setFormNameConfirmed(val);
                                  if (!val) {
                                    setFormNameMatches(null);
                                    setFormSeenName('');
                                  }
                                })}
                              </div>

                              {formNameConfirmed && !hasOurRealOwnerName && (
                                <label className="block border-t border-[#e2e8f0] pt-2.5">
                                  <span className="text-xs font-bold text-[#b45309]">
                                    Añadir nombre del propietario visto en el anuncio *
                                  </span>
                                  <input
                                    type="text"
                                    value={formSeenName}
                                    onChange={(e) => setFormSeenName(e.target.value)}
                                    placeholder="Escribe el nombre del propietario..."
                                    className="mt-1 h-9 w-full rounded-lg border border-[#f59e0b] bg-[#fffbeb] px-3 text-xs font-semibold text-[#06143d] placeholder:text-[#92400e]/60"
                                  />
                                </label>
                              )}

                              {formNameConfirmed && hasOurRealOwnerName && (
                                <div className="space-y-2 border-t border-[#e2e8f0] pt-2.5">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-xs font-bold text-[#06143d]">
                                      ¿Coincide con el nombre de nuestro anuncio?
                                    </p>
                                    {renderYesNo(formNameMatches, (val) => {
                                      setFormNameMatches(val);
                                      if (val) setFormSeenName(listingOwner);
                                    })}
                                  </div>
                                  <label className="block">
                                    <span
                                      className={`text-[11px] font-bold ${
                                        formNameMatches === false
                                          ? 'text-[#b45309]'
                                          : 'text-[#475569]'
                                      }`}
                                    >
                                      {formNameMatches === false
                                        ? 'Nombre correcto (sustituye al anterior) *'
                                        : 'Nombre del propietario (edita si cambia y se sustituirá)'}
                                    </span>
                                    <input
                                      type="text"
                                      value={formSeenName}
                                      onChange={(e) => {
                                        const v = e.target.value;
                                        setFormSeenName(v);
                                        if (
                                          v.trim().toLowerCase() !== listingOwner.trim().toLowerCase() &&
                                          formNameMatches === true
                                        ) {
                                          setFormNameMatches(false);
                                        }
                                      }}
                                      placeholder="Escribe el nombre correcto visto en el portal..."
                                      className={`mt-1 h-9 w-full rounded-lg border px-3 text-xs text-[#06143d] ${
                                        formNameMatches === false
                                          ? 'border-[#f59e0b] bg-[#fffbeb] font-semibold'
                                          : 'border-[#d6dee8] bg-[#f8fafc]'
                                      }`}
                                    />
                                  </label>
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {/* Q7: Price matches */}
                        <div className="space-y-2.5 rounded-xl border border-[#dce3ec] bg-white p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0 flex-1 text-xs">
                              <p className="font-extrabold text-[#06143d]">
                                5. ¿Coincide / coincidió el precio con el publicado por el propietario?
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#64748b]">
                                Precio en nuestro listado:{' '}
                                <strong className="text-[#06143d] tabular-nums">
                                  {editingListing.price} €/mes
                                </strong>
                              </p>
                            </div>
                            {renderYesNo(formPriceMatches, (val) => {
                              setFormPriceMatches(val);
                              if (val) setFormNewPrice('');
                            })}
                          </div>
                          <label className="block border-t border-[#e2e8f0] pt-2.5">
                            <span
                              className={`text-[11px] font-bold ${
                                formPriceMatches === false
                                  ? 'text-[#b45309]'
                                  : 'text-[#475569]'
                              }`}
                            >
                              {formPriceMatches === false
                                ? 'Nuevo precio correcto (€/mes, sustituye al anterior) *'
                                : 'Precio correcto (€/mes, edita si cambia y se sustituirá)'}
                            </span>
                            <input
                              type="number"
                              min="1"
                              max="100000"
                              step="any"
                              value={formNewPrice}
                              onChange={(e) => {
                                const v = e.target.value;
                                setFormNewPrice(v);
                                const num = Number(v.replace(',', '.').trim());
                                if (
                                  v.trim() &&
                                  Number.isFinite(num) &&
                                  num > 0 &&
                                  num !== editingListing.price &&
                                  formPriceMatches === true
                                ) {
                                  setFormPriceMatches(false);
                                }
                              }}
                              placeholder={`Actual: ${editingListing.price} €/mes`}
                              className={`mt-1 h-9 w-full rounded-lg border px-3 font-mono text-xs font-bold text-[#06143d] ${
                                formPriceMatches === false
                                  ? 'border-[#f59e0b] bg-[#fffbeb]'
                                  : 'border-[#d6dee8] bg-[#f8fafc]'
                              }`}
                            />
                          </label>
                        </div>

                        {/* Q8: WhatsApp Template Sent */}
                        <div className="space-y-2.5 rounded-xl border border-[#9ae0be] bg-[#ecfdf5] p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0 flex-1 text-xs">
                              <p className="flex items-center gap-1.5 font-extrabold text-[#065f46]">
                                <MessageCircle className="h-4 w-4 shrink-0" />
                                <span>
                                  6. ¿Has enviado plantilla «Hola, ¿se puede visitar? ¿Es particular?»?
                                </span>
                              </p>
                            </div>
                            {renderYesNo(formTemplateSent, (val) => {
                              setFormTemplateSent(val);
                              setFormWhatsappChecked(val);
                            })}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {waWebUrl && (
                              <a
                                href={waWebUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#25D366] px-3 text-xs font-extrabold text-white transition-colors hover:bg-[#1da851]"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                <span>Abrir WhatsApp Web</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                          {renderInlinePasteDropZone(
                            'whatsapp_conversacion',
                            'Cursor aquí · Ctrl+V pantallazo WhatsApp',
                            'bg-[#0b7a4b] hover:bg-[#09623d]',
                            'border-[#86efac]'
                          )}

                          <div className="grid gap-2 text-xs sm:grid-cols-2">
                            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#9ae0be] bg-white px-3 py-2">
                              <input
                                type="checkbox"
                                checked={formConfirmedParticular}
                                onChange={(e) => setFormConfirmedParticular(e.target.checked)}
                                className="h-4 w-4 accent-[#0b7a4b]"
                              />
                              <span className="font-semibold text-[#065f46]">
                                Confirmado: es particular
                              </span>
                            </label>
                            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#9ae0be] bg-white px-3 py-2">
                              <input
                                type="checkbox"
                                checked={formVisitsAllowed}
                                onChange={(e) => setFormVisitsAllowed(e.target.checked)}
                                className="h-4 w-4 accent-[#0b7a4b]"
                              />
                              <span className="font-semibold text-[#065f46]">
                                Confirmado: se puede visitar
                              </span>
                            </label>
                          </div>
                        </div>

                      </>
                    )}
                  </div>
                );
              })()}

              {/* Compact Gallery of Already Loaded Captures (only when at least 1 screenshot exists) */}
              {formProofs.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#06143d]">
                      Capturas cargadas ({formProofs.length}/15)
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {formProofs.map((proof, idx) => (
                      <div
                        key={proof.id}
                        className="rounded-xl border border-[#dce3ec] bg-white p-2.5"
                      >
                        <div className="relative aspect-video overflow-hidden rounded-lg bg-slate-100">
                          {isPdfProofDataUrl(proof.dataUrl) ? (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#fef2f2] px-3 text-center">
                              <FileText className="h-9 w-9 text-[#dc2626]" />
                              <div className="max-w-full">
                                <p className="truncate text-xs font-extrabold text-[#991b1b]">
                                  {proof.caption || 'Pantalla completa (PDF)'}
                                </p>
                                <p className="text-[10px] font-semibold text-[#b91c1c]">
                                  Archivo PDF · {Math.round((proof.sizeBytes || 0) / 1024)} KB
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDownloadProofPdf(proof)}
                                className="inline-flex h-7 items-center gap-1 rounded-md bg-[#dc2626] px-2.5 text-[10px] font-bold text-white hover:bg-[#b91c1c]"
                              >
                                <Download className="h-3 w-3" />
                                <span>Descargar PDF</span>
                              </button>
                            </div>
                          ) : (
                            <img
                              src={proof.dataUrl}
                              alt={`Captura ${idx + 1}`}
                              className="h-full w-full object-contain"
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setFormProofs((prev) => prev.filter((p) => p.id !== proof.id));
                              if (editingListing) {
                                onDeleteProof(editingListing.id, proof.id);
                              }
                            }}
                            aria-label="Eliminar captura"
                            className="absolute top-1.5 right-1.5 rounded-md bg-[#dc2626] p-1 text-white shadow hover:bg-[#b91c1c]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="mt-2 space-y-1.5">
                          <select
                            value={proof.kind}
                            onChange={(e) => {
                              const nextKind = e.target.value as VerificationProofKind;
                              setFormProofs((prev) =>
                                prev.map((p) =>
                                  p.id === proof.id ? { ...p, kind: nextKind } : p
                                )
                              );
                            }}
                            className="h-8 w-full rounded border border-[#d6dee8] bg-white px-2 text-[11px] font-semibold text-[#06143d]"
                          >
                            {Object.entries(VERIFICATION_PROOF_KIND_LABELS).map(
                              ([k, label]) => (
                                <option key={k} value={k}>
                                  {label}
                                </option>
                              )
                            )}
                          </select>
                          <input
                            type="text"
                            value={proof.caption}
                            onChange={(e) => {
                              const val = e.target.value;
                              setFormProofs((prev) =>
                                prev.map((p) =>
                                  p.id === proof.id ? { ...p, caption: val } : p
                                )
                              );
                            }}
                            placeholder="Nota opcional de la captura..."
                            className="h-8 w-full rounded border border-[#d6dee8] px-2 text-[11px] text-[#06143d]"
                          />
                          <p className="text-[10px] text-[#64748b] tabular-nums">
                            {isPdfProofDataUrl(proof.dataUrl)
                              ? `Archivo PDF · ${Math.round((proof.sizeBytes || 0) / 1024)} KB`
                              : `${proof.width}×${proof.height}px · ${Math.round((proof.sizeBytes || 0) / 1024)} KB`}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid gap-2.5 rounded-xl border border-[#d6dee8] bg-[#f8fafc] p-3 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#06143d]">
                    ¿Se puede contactar por WhatsApp?
                  </span>
                  <div className="inline-flex gap-1">
                    <button
                      type="button"
                      onClick={() => setFormWhatsappContactable(true)}
                      className={`h-7 rounded-md border px-2.5 text-[11px] font-extrabold transition-colors ${
                        formWhatsappContactable === true
                          ? 'border-[#0b7a4b] bg-[#0b7a4b] text-white'
                          : 'border-[#cbd5e1] bg-white text-[#475569] hover:bg-[#ecfdf5]'
                      }`}
                    >
                      SÍ
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormWhatsappContactable(false)}
                      className={`h-7 rounded-md border px-2.5 text-[11px] font-extrabold transition-colors ${
                        formWhatsappContactable === false
                          ? 'border-[#dc2626] bg-[#dc2626] text-white'
                          : 'border-[#cbd5e1] bg-white text-[#475569] hover:bg-[#fef2f2]'
                      }`}
                    >
                      NO
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#06143d]">
                    ¿El propietario responde?
                  </span>
                  <div className="inline-flex gap-1">
                    <button
                      type="button"
                      onClick={() => setFormOwnerReplied(true)}
                      className={`h-7 rounded-md border px-2.5 text-[11px] font-extrabold transition-colors ${
                        formOwnerReplied === true
                          ? 'border-[#0073b7] bg-[#0073b7] text-white'
                          : 'border-[#cbd5e1] bg-white text-[#475569] hover:bg-[#eff6ff]'
                      }`}
                    >
                      SÍ
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormOwnerReplied(false)}
                      className={`h-7 rounded-md border px-2.5 text-[11px] font-extrabold transition-colors ${
                        formOwnerReplied === false
                          ? 'border-[#dc2626] bg-[#dc2626] text-white'
                          : 'border-[#cbd5e1] bg-white text-[#475569] hover:bg-[#fef2f2]'
                      }`}
                    >
                      NO
                    </button>
                  </div>
                </div>
              </div>

              <VerifierObservationsEditor
                idPrefix="full-verifier-obs"
                mode="full"
                label="Observaciones completas (aparecen en el anuncio y en el informe)"
                value={formVerifierObservations}
                onChange={setFormVerifierObservations}
              />

              <label className="block">
                <span className="text-xs font-bold text-[#06143d]">
                  Notas internas del verificador (opcional)
                </span>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Ej.: Anuncio activo con teléfono particular y nombre Marta visible..."
                  className="mt-1 w-full rounded-lg border border-[#d6dee8] px-3 py-2 text-xs text-[#06143d]"
                />
              </label>

              {formError && (
                <p className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs font-semibold text-[#b91c1c]">
                  {formError}
                </p>
              )}

              <div className="sticky bottom-0 z-20 -mx-5 -mb-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] bg-white px-5 py-3 shadow-[0_-4px_12px_rgba(6,20,61,0.06)]">
                <span className="text-[11px] font-bold text-[#0b7a4b] tabular-nums">
                  {formProofs.length > 0
                    ? `${formProofs.length} captura${formProofs.length === 1 ? '' : 's'} cargada${formProofs.length === 1 ? '' : 's'}`
                    : 'Sin capturas cargadas aún'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={closeFullModal}
                    className="h-9 rounded-lg border border-[#d6dee8] bg-white px-4 text-xs font-bold text-[#475569] hover:bg-[#f4f6f9]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving || isUploading}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0b7a4b] px-5 text-xs font-extrabold text-white hover:bg-[#09623d] disabled:opacity-60"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>{isSaving ? 'Guardando...' : 'Guardar verificación y finalizar'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* End Shift Confirmation Modal */}
      {showEndModal && activeSession && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#06143d]/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Finalizar jornada de verificación"
        >
          <div className="w-full max-w-md rounded-xl border border-[#d6dee8] bg-white p-5 shadow-2xl">
            <h3 className="font-display text-base font-extrabold text-[#06143d]">
              Finalizar jornada de trabajo
            </h3>
            <p className="mt-1 text-xs text-[#64748b] tabular-nums">
              Inicio: {formatExactTimestampEs(activeSession.startedAt)} · Tiempo:{' '}
              <strong className="text-[#06143d]">{elapsedFormatted}</strong>
            </p>
            <p className="mt-1 text-xs text-[#64748b] tabular-nums">
              Anuncios abiertos: <strong>{activeSession.adsOpenedCount}</strong> ·
              Verificados: <strong>{activeSession.adsVerifiedCount}</strong>
            </p>
            <label className="mt-3 block">
              <span className="text-xs font-bold text-[#06143d]">
                Resumen / notas de cierre (opcional)
              </span>
              <textarea
                rows={2}
                value={endNotes}
                onChange={(e) => setEndNotes(e.target.value)}
                placeholder="Ej.: Revisados los nuevos de Valencia capital..."
                className="mt-1 w-full rounded-lg border border-[#d6dee8] px-3 py-2 text-xs text-[#06143d]"
              />
            </label>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowEndModal(false)}
                className="h-9 rounded-lg border border-[#d6dee8] px-4 text-xs font-bold text-[#475569]"
              >
                Seguir trabajando
              </button>
              <button
                type="button"
                onClick={() => {
                  onEndSession(activeSession.id, endNotes.trim());
                  setShowEndModal(false);
                }}
                className="h-9 rounded-lg bg-[#dc2626] px-4 text-xs font-extrabold text-white hover:bg-[#b91c1c]"
              >
                Cerrar jornada
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Verification Modal (abbreviated fast flow) */}
      {quickListing && (() => {
        const quickElapsedMs =
          quickStartEpochMs > 0 ? Math.max(0, nowTick - quickStartEpochMs) : 0;
        const quickSafeUrl = normalizeSafeListingUrl(quickListing.listingUrl);
        const quickWaUrl = buildQuickWaUrl(quickListing, quickWhatsAppText);
        const quickFullProofs = quickProofs.filter((p) => p.kind !== 'whatsapp_conversacion');
        const quickWaProofs = quickProofs.filter((p) => isWhatsAppSentProof(p));
        const quickWaReplyProofs = quickProofs.filter((p) => isWhatsAppReplyProof(p));

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#06143d]/70 p-3 backdrop-blur-[1px] sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-label="Verificación rápida del anuncio"
          >
            <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#d6dee8] bg-white shadow-2xl">
              {/* Header with Live Stopwatch */}
              <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-[#e2e8f0] bg-white px-5 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold tracking-wide text-[#0b7a4b] uppercase">
                      <Zap className="h-4 w-4" />
                      Verificación rápida
                    </span>
                    <span
                      className="inline-flex items-center gap-1 rounded border border-[#bae6fd] bg-[#f0f9ff] px-2 py-0.5 font-mono text-xs font-extrabold text-[#0369a1] tabular-nums"
                      title="Cronómetro activo desde que pulsaste Verificación rápida"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      {formatStopwatchMs(quickElapsedMs)}
                    </span>
                  </div>
                  <h2 className="mt-1 truncate font-display text-lg font-extrabold text-[#06143d]">
                    {quickListing.type} en {quickListing.city} · Ref.{' '}
                    {formatRastreaReference(quickListing)}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748b]">
                    {quickListing.neighborhood || quickListing.city} ·{' '}
                    <strong className="text-[#06143d]">{quickListing.price} €/mes</strong> ·{' '}
                    Tel: <strong className="font-mono text-[#06143d]">{quickListing.phoneFull || '—'}</strong>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="submit"
                    form="quick-verification-form"
                    disabled={quickSaving || quickUploading}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0b7a4b] px-4 text-xs font-extrabold text-white shadow-sm hover:bg-[#09623d] disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{quickSaving ? 'Guardando...' : 'Finalizar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={closeQuickModal}
                    aria-label="Cerrar verificación rápida"
                    className="rounded-lg p-1.5 text-[#64748b] hover:bg-[#f4f6f9] hover:text-[#06143d]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <form id="quick-verification-form" onSubmit={handleSaveQuickVerification} className="space-y-4 p-5">
                <input
                  ref={quickFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files) void processQuickFiles(e.target.files, 'fullpage');
                  }}
                />
                <input
                  ref={quickWaFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files) void processQuickFiles(e.target.files, 'whatsapp');
                  }}
                />
                <input
                  ref={quickWaReplyFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files) void processQuickFiles(e.target.files, 'whatsapp_reply');
                  }}
                />

                {/* 1. FIRST: Load PNG screenshot of the listing webpage */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setQuickDragOver(true);
                  }}
                  onDragLeave={() => setQuickDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setQuickDragOver(false);
                    if (e.dataTransfer?.files) {
                      void processQuickFiles(e.dataTransfer.files, 'fullpage');
                    }
                  }}
                  className={`rounded-xl border-2 border-dashed p-4 transition-colors ${
                    quickDragOver
                      ? 'border-[#0b7a4b] bg-[#ecfdf5]'
                      : quickFullProofs.length > 0
                      ? 'border-[#86efac] bg-[#f0fdf4]'
                      : 'border-[#0073b7] bg-[#f0f9ff]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#06143d]">
                        <ImagePlus className="h-4 w-4 shrink-0 text-[#0073b7]" />
                        <span>1. Cargar PNG de la pantalla de la web del anuncio</span>
                        <span className="text-[10px] font-extrabold text-[#0073b7] uppercase">
                          · Obligatorio
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#475569]">
                        Haz pantallazo de la web del anuncio mientras carga WhatsApp, arrastra el <strong>.png / .jpg</strong>, pega con <strong>Ctrl+V</strong> o pulsa adjuntar.
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={quickUploading}
                        onClick={() => void handleQuickClipboardButton('fullpage')}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#06143d] px-3 text-xs font-bold text-white hover:bg-[#102766] disabled:opacity-60"
                      >
                        <ClipboardPaste className="h-3.5 w-3.5" />
                        <span>Pegar</span>
                      </button>
                      <button
                        type="button"
                        disabled={quickUploading}
                        onClick={() => quickFileInputRef.current?.click()}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#0073b7] px-3 text-xs font-extrabold text-white hover:bg-[#005f96] disabled:opacity-60"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>{quickUploading ? 'Cargando...' : 'Adjuntar PNG'}</span>
                      </button>
                    </div>
                  </div>

                  <input
                    ref={quickPasteInputRef}
                    type="text"
                    value=""
                    onChange={() => {}}
                    onPaste={(e) => handleQuickPaste(e, 'fullpage')}
                    placeholder="Cursor aquí · Ctrl+V o arrastra imagen PNG / JPG"
                    aria-label="Pegar imagen PNG de la pantalla de la web del anuncio"
                    className="mt-2.5 h-9 w-full cursor-text rounded-lg border border-[#7dd3fc] bg-white px-3 text-center text-[11px] font-semibold text-[#06143d] placeholder:text-[#64748b] focus:border-[#0073b7] focus:outline-none"
                  />

                  {quickFullProofs.length > 0 && (
                    <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {quickFullProofs.map((sp) => (
                        <div
                          key={sp.id}
                          className="relative aspect-video overflow-hidden rounded-lg border border-[#86efac] bg-white"
                        >
                          <img
                            src={sp.dataUrl}
                            alt="Pantalla de la web del anuncio"
                            className="h-full w-full object-contain"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setQuickProofs((prev) => prev.filter((p) => p.id !== sp.id))
                            }
                            aria-label="Eliminar imagen"
                            className="absolute top-1 right-1 rounded bg-[#dc2626] p-0.5 text-white hover:bg-[#b91c1c]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick Direct Links Bar (in case popup blocker blocked one tab) */}
                {quickWaBlocked && quickWaUrl && (
                  <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border-2 border-[#25D366] bg-[#dcfce7] px-3.5 py-2.5 text-xs">
                    <div className="min-w-0 flex-1 space-y-0.5 text-[#065f46]">
                      <p className="font-extrabold">
                        Chrome bloqueó la 2ª pestaña (WhatsApp).
                      </p>
                      <p className="text-[11px] font-semibold">
                        Pulsa el botón verde, o activa <strong>Permitir siempre ventanas emergentes</strong> en el icono de la barra de direcciones de Chrome.
                      </p>
                    </div>
                    <a
                      href={quickWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setQuickWaBlocked(false)}
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#25D366] px-3.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#1da851]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Abrir WhatsApp ahora</span>
                    </a>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
                  {quickSafeUrl && (
                    <a
                      href={quickSafeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0073b7] px-3.5 text-xs font-extrabold text-white hover:bg-[#005f96]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Abrir anuncio</span>
                    </a>
                  )}
                  {quickWaUrl && (
                    <a
                      href={quickWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setQuickWaBlocked(false)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#25D366] px-3.5 text-xs font-extrabold text-white hover:bg-[#1da851]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Abrir WhatsApp Web</span>
                    </a>
                  )}
                  {quickSafeUrl && quickWaUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuickWaBlocked(false);
                        openVerifierTabs(
                          buildVerifierLaunchTargets(quickListing, quickWhatsAppText),
                          {
                            delayMs: VERIFIER_SECOND_TAB_DELAY_MS,
                            onWaResult: (blocked) => notifyVerifierWaResult(quickListing.id, blocked),
                          }
                        );
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#0b7a4b] bg-white px-3 text-xs font-extrabold text-[#0b7a4b] hover:bg-[#ecfdf5]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Abrir ambas</span>
                    </button>
                  )}
                  <select
                    aria-label="Resultado rápido"
                    value={quickStatus}
                    onChange={(e) => setQuickStatus(e.target.value as VerificationStatus)}
                    className="ml-auto h-9 rounded-lg border border-[#d6dee8] bg-white px-2.5 text-xs font-bold text-[#06143d]"
                  >
                    <option value="publicado">Publicado y activo</option>
                    <option value="no_disponible">No disponible</option>
                    <option value="sin_contacto">Sin contacto</option>
                    <option value="dudoso">Pendiente revisión</option>
                  </select>
                </div>

                {/* Generated WhatsApp message (editable + 1-click copy) */}
                <div className="rounded-xl border border-[#9ae0be] bg-[#ecfdf5]/70 p-3">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-[#065f46]">
                      Mensaje de WhatsApp para el propietario
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(quickWhatsAppText).then(() => {
                          setQuickWaCopied(true);
                          window.setTimeout(() => setQuickWaCopied(false), 1800);
                        });
                      }}
                      className="h-6 rounded border border-[#86efac] bg-white px-2 text-[10px] font-bold text-[#065f46] hover:bg-[#dcfce7]"
                    >
                      {quickWaCopied ? '¡Copiado!' : 'Copiar texto'}
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={quickWhatsAppText}
                    onChange={(e) => setQuickWhatsAppText(e.target.value)}
                    className="w-full rounded-lg border border-[#86efac] bg-white px-3 py-2 text-xs text-[#06143d] focus:border-[#0b7a4b] focus:outline-none"
                  />
                </div>

                {/* Step 2: Did you send the WhatsApp "Hola"? + optional screenshot */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setQuickWaDragOver(true);
                  }}
                  onDragLeave={() => setQuickWaDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setQuickWaDragOver(false);
                    if (e.dataTransfer?.files) {
                      void processQuickFiles(e.dataTransfer.files, 'whatsapp');
                    }
                  }}
                  className={`rounded-xl border-2 border-dashed p-3.5 transition-colors ${
                    quickWaDragOver
                      ? 'border-[#0b7a4b] bg-[#ecfdf5]'
                      : 'border-[#86efac] bg-[#f0fdf4]/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#065f46]">
                        2. ¿Has enviado el WhatsApp de «Hola»?{' '}
                        <span className="text-[10px] uppercase">· Obligatorio</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#475569]">
                        Opcional: puedes pegar o arrastrar la captura del WhatsApp aquí debajo.
                      </p>
                    </div>
                    <div className="inline-flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setQuickWhatsAppSent(true)}
                        className={`h-8 min-w-[54px] rounded-lg border px-3 text-xs font-extrabold transition-colors ${
                          quickWhatsAppSent === true
                            ? 'border-[#0b7a4b] bg-[#0b7a4b] text-white'
                            : 'border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#ecfdf5]'
                        }`}
                      >
                        SÍ
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickWhatsAppSent(false)}
                        className={`h-8 min-w-[54px] rounded-lg border px-3 text-xs font-extrabold transition-colors ${
                          quickWhatsAppSent === false
                            ? 'border-[#dc2626] bg-[#dc2626] text-white'
                            : 'border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#fef2f2]'
                        }`}
                      >
                        NO
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <input
                      ref={quickWaPasteInputRef}
                      type="text"
                      value=""
                      onChange={() => {}}
                      onPaste={(e) => handleQuickPaste(e, 'whatsapp')}
                      placeholder="Opcional: Ctrl+V captura de WhatsApp"
                      aria-label="Pegar captura opcional de WhatsApp"
                      className="h-8 min-w-0 flex-1 cursor-text rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-center text-[11px] text-[#06143d] placeholder:text-[#64748b] focus:border-[#0b7a4b] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={quickUploading}
                      onClick={() => quickWaFileInputRef.current?.click()}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[#86efac] bg-white px-2.5 text-[11px] font-bold text-[#065f46] hover:bg-[#dcfce7]"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>Adjuntar WA</span>
                    </button>
                  </div>

                  {quickWaProofs.length > 0 && (
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {quickWaProofs.map((sp) => (
                        <div
                          key={sp.id}
                          className="relative aspect-video overflow-hidden rounded-md border border-[#86efac] bg-white"
                        >
                          <img
                            src={sp.dataUrl}
                            alt="WhatsApp"
                            className="h-full w-full object-contain"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setQuickProofs((prev) => prev.filter((p) => p.id !== sp.id))
                            }
                            aria-label="Eliminar captura"
                            className="absolute top-1 right-1 rounded bg-[#dc2626] p-0.5 text-white"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Step 3: Optional WhatsApp screenshot when the owner replied */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setQuickWaReplyDragOver(true);
                  }}
                  onDragLeave={() => setQuickWaReplyDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setQuickWaReplyDragOver(false);
                    if (e.dataTransfer?.files) {
                      void processQuickFiles(e.dataTransfer.files, 'whatsapp_reply');
                    }
                  }}
                  className={`rounded-xl border-2 border-dashed p-3.5 transition-colors ${
                    quickWaReplyDragOver
                      ? 'border-[#0b7a4b] bg-[#ecfdf5]'
                      : quickWaReplyProofs.length > 0
                      ? 'border-[#25D366] bg-[#dcfce7]/60'
                      : 'border-[#cbd5e1] bg-[#f8fafc]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#06143d]">
                        <MessageCircle className="h-4 w-4 shrink-0 text-[#25D366]" />
                        <span>3. Pantallazo de WhatsApp · Respuesta del propietario</span>
                        <span className="text-[10px] font-bold text-[#64748b] uppercase">
                          · Opcional
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#475569]">
                        Si el propietario ya te ha respondido, añade aquí el 2º pantallazo (saldrá en el informe con fecha y hora).
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={quickUploading}
                        onClick={() => void handleQuickClipboardButton('whatsapp_reply')}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#06143d] px-3 text-xs font-bold text-white hover:bg-[#102766] disabled:opacity-60"
                      >
                        <ClipboardPaste className="h-3.5 w-3.5" />
                        <span>Pegar</span>
                      </button>
                      <button
                        type="button"
                        disabled={quickUploading}
                        onClick={() => quickWaReplyFileInputRef.current?.click()}
                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[#86efac] bg-white px-2.5 text-[11px] font-bold text-[#065f46] hover:bg-[#dcfce7] disabled:opacity-60"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>Adjuntar respuesta</span>
                      </button>
                    </div>
                  </div>

                  <input
                    ref={quickWaReplyPasteInputRef}
                    type="text"
                    value=""
                    onChange={() => {}}
                    onPaste={(e) => handleQuickPaste(e, 'whatsapp_reply')}
                    placeholder="Opcional: Ctrl+V captura de la respuesta del propietario"
                    aria-label="Pegar captura de la respuesta del propietario por WhatsApp"
                    className="mt-2.5 h-8 w-full cursor-text rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-center text-[11px] text-[#06143d] placeholder:text-[#64748b] focus:border-[#0b7a4b] focus:outline-none"
                  />

                  {quickWaReplyProofs.length > 0 && (
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {quickWaReplyProofs.map((sp) => (
                        <div
                          key={sp.id}
                          className="relative aspect-video overflow-hidden rounded-md border border-[#25D366] bg-white"
                        >
                          <img
                            src={sp.dataUrl}
                            alt="Respuesta de WhatsApp del propietario"
                            className="h-full w-full object-contain"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setQuickProofs((prev) => prev.filter((p) => p.id !== sp.id))
                            }
                            aria-label="Eliminar captura de respuesta"
                            className="absolute top-1 right-1 rounded bg-[#dc2626] p-0.5 text-white"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick contact flags */}
                <div className="grid gap-2.5 rounded-xl border border-[#d6dee8] bg-[#f8fafc] p-3 sm:grid-cols-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#06143d]">
                      ¿Contactable por WhatsApp?
                    </span>
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => setQuickWhatsappContactable(true)}
                        className={`h-7 rounded-md border px-2.5 text-[11px] font-extrabold transition-colors ${
                          quickWhatsappContactable === true
                            ? 'border-[#0b7a4b] bg-[#0b7a4b] text-white'
                            : 'border-[#cbd5e1] bg-white text-[#475569] hover:bg-[#ecfdf5]'
                        }`}
                      >
                        SÍ
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickWhatsappContactable(false)}
                        className={`h-7 rounded-md border px-2.5 text-[11px] font-extrabold transition-colors ${
                          quickWhatsappContactable === false
                            ? 'border-[#dc2626] bg-[#dc2626] text-white'
                            : 'border-[#cbd5e1] bg-white text-[#475569] hover:bg-[#fef2f2]'
                        }`}
                      >
                        NO
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#06143d]">
                      ¿El propietario responde?
                    </span>
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => setQuickOwnerReplied(true)}
                        className={`h-7 rounded-md border px-2.5 text-[11px] font-extrabold transition-colors ${
                          quickOwnerReplied === true
                            ? 'border-[#0073b7] bg-[#0073b7] text-white'
                            : 'border-[#cbd5e1] bg-white text-[#475569] hover:bg-[#eff6ff]'
                        }`}
                      >
                        SÍ
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickOwnerReplied(false)}
                        className={`h-7 rounded-md border px-2.5 text-[11px] font-extrabold transition-colors ${
                          quickOwnerReplied === false
                            ? 'border-[#dc2626] bg-[#dc2626] text-white'
                            : 'border-[#cbd5e1] bg-white text-[#475569] hover:bg-[#fef2f2]'
                        }`}
                      >
                        NO
                      </button>
                    </div>
                  </div>
                </div>

                {/* Public observations cell (shown on listing card & description modal) */}
                <VerifierObservationsEditor
                  idPrefix="quick-verifier-obs"
                  value={quickVerifierObservations}
                  onChange={setQuickVerifierObservations}
                />

                {quickNotice && (
                  <p className="rounded-lg border border-[#86efac] bg-[#f0fdf4] px-3 py-2 text-xs font-semibold text-[#166534]">
                    {quickNotice}
                  </p>
                )}

                {quickError && (
                  <p className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs font-bold text-[#b91c1c]">
                    {quickError}
                  </p>
                )}

                {/* Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] pt-4">
                  <span className="font-mono text-xs font-bold text-[#475569] tabular-nums">
                    Tiempo medido: {formatStopwatchMs(quickElapsedMs)}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={closeQuickModal}
                      className="h-9 rounded-lg border border-[#d6dee8] bg-white px-4 text-xs font-bold text-[#475569] hover:bg-[#f4f6f9]"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={quickSaving || quickUploading}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0b7a4b] px-5 text-xs font-extrabold text-white hover:bg-[#09623d] disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        {quickSaving
                          ? 'Guardando...'
                          : `Finalizar y guardar (${formatStopwatchMs(quickElapsedMs)})`}
                      </span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
