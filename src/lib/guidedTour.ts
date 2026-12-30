import { AppView, UserPlan, UserRole } from '../types';

export type TourPlanContext = 'guest' | 'freemium' | 'premium';

export type TourRoleContext =
  | 'guest'
  | 'freemium'
  | 'premium'
  | 'verificador'
  | 'distribuidor'
  | 'afiliado'
  | 'admin';

export type TourId =
  | 'filtros'
  | 'anuncio'
  | 'agenda'
  | 'tienda'
  | 'carrito'
  | 'pago'
  | 'cuenta'
  | 'verificador'
  | 'crm';

export interface TourPrices {
  singleListing: number;
  access1d: number;
  access7d: number;
  access15d: number;
  access30d: number;
  access60d: number;
  visitConcierge: number;
  visitPerAppointment: number;
}

export const DEFAULT_TOUR_PRICES: TourPrices = {
  singleListing: 0.99,
  access1d: 3,
  access7d: 5,
  access15d: 7,
  access30d: 9,
  access60d: 10,
  visitConcierge: 95,
  visitPerAppointment: 10,
};

export function formatTourPrice(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (Math.abs(safe - Math.round(safe)) < 0.001) {
    return `${Math.round(safe)} €`;
  }
  return `${safe.toFixed(2).replace('.', ',')} €`;
}

export type TourActionSignalKey =
  | 'operation'
  | 'propertyType'
  | 'province'
  | 'city'
  | 'neighborhood'
  | 'price'
  | 'date'
  | 'hideStatus'
  | 'verification'
  | 'directSearch'
  | 'apply';

export interface TourFilterSignals {
  operation: string;
  propertyType: string;
  province: string;
  city: string;
  neighborhood: string;
  price: string;
  date: string;
  hideStatus: string;
  verification: string;
  directSearch: string;
  apply: string;
  counts?: {
    operation: number;
    propertyType: number;
    province: number;
    city: number;
    neighborhood: number;
  };
}

export interface TourDefinition {
  id: TourId;
  label: string;
  shortLabel: string;
  description: string;
}

export interface GuidedTourStep {
  id: string;
  tourId: TourId;
  badge: string;
  title: string;
  summary: string;
  howTo: string;
  bullets: string[];
  targetSelector?: string;
  ensureView?: AppView;
  openMobileFilters?: boolean;
  ensureDesktopFiltersOpen?: boolean;
  ensureCartOpen?: boolean;
  autoExpandOffers?: boolean;
  scrollAlign?: 'start' | 'center' | 'end';
  preferPlacement?: 'right' | 'left' | 'bottom-bar' | 'left-gutter';
  actionLabel?: string;
  actionView?: AppView;
  signalKey?: TourActionSignalKey;
  autoAdvanceMode?: 'on-change' | 'multi-prompt' | 'on-click';
  advanceHint?: string;
  autoPlayMs?: number;
}

export interface SavedTourState {
  tourId?: TourId;
  stepIndex: number;
  minimized: boolean;
}

/** Standard ordered walkthrough for client accounts (Freemium / Guest / Premium). */
export const FULL_TOUR_ORDER: readonly TourId[] = [
  'filtros',
  'anuncio',
  'agenda',
  'tienda',
  'carrito',
  'pago',
  'cuenta',
];

export const TOUR_ROLE_LABELS: Record<TourRoleContext, string> = {
  guest: 'Vista previa',
  freemium: 'Freemium',
  premium: 'Premium',
  verificador: 'Verificador',
  distribuidor: 'Distribuidor',
  afiliado: 'Afiliado',
  admin: 'Admin',
};

export function resolveTourRole(input: {
  isAuthenticated?: boolean;
  isEffectiveAdmin?: boolean;
  role?: UserRole | null;
  plan?: UserPlan | TourPlanContext;
  isFreemiumRestricted?: boolean;
}): TourRoleContext {
  if (!input.isAuthenticated) return 'guest';
  if (input.isEffectiveAdmin) return 'admin';
  if (input.role === 'verificador' || input.role === 'captador') return 'verificador';
  if (input.role === 'distribuidor') return 'distribuidor';
  if (input.role === 'afiliado') return 'afiliado';
  if (input.isFreemiumRestricted || input.plan === 'freemium') return 'freemium';
  return 'premium';
}

export function getFullTourOrderForRole(role: TourRoleContext): readonly TourId[] {
  switch (role) {
    case 'admin':
      return [
        'filtros',
        'anuncio',
        'agenda',
        'tienda',
        'carrito',
        'pago',
        'cuenta',
        'verificador',
        'crm',
      ];
    case 'verificador':
      return ['filtros', 'anuncio', 'verificador', 'agenda', 'cuenta'];
    case 'distribuidor':
    case 'afiliado':
      return ['filtros', 'anuncio', 'agenda', 'crm', 'cuenta'];
    case 'guest':
    case 'freemium':
    case 'premium':
    default:
      return FULL_TOUR_ORDER;
  }
}

const BASE_TOUR_DEFINITIONS: Record<TourId, TourDefinition> = {
  filtros: {
    id: 'filtros',
    label: 'Filtros y Mapa',
    shortLabel: 'Filtros',
    description: 'Paso a paso desde Tipo de operación (Alquiler/Venta) hasta la vista Mapa.',
  },
  anuncio: {
    id: 'anuncio',
    label: 'Panel Anuncios',
    shortLabel: 'Anuncios',
    description: 'Dirección con portal (Premium), Ver mapa, fotos, informe, contacto y estados.',
  },
  agenda: {
    id: 'agenda',
    label: 'Agenda de visitas',
    shortLabel: 'Agenda',
    description: 'Calendario mensual, nuevas visitas y avisos de horario.',
  },
  tienda: {
    id: 'tienda',
    label: 'Tienda',
    shortLabel: 'Tienda',
    description: 'Contacto suelto y pases de pago único sin renovaciones.',
  },
  carrito: {
    id: 'carrito',
    label: 'Carrito',
    shortLabel: 'Carrito',
    description: 'Artículos, cantidades, desglose de IVA y paso a pago.',
  },
  pago: {
    id: 'pago',
    label: 'Pago y tarjeta',
    shortLabel: 'Pago',
    description: 'Cómo pagar con tarjeta, PayPal o Bizum y completar la factura.',
  },
  cuenta: {
    id: 'cuenta',
    label: 'Mi cuenta',
    shortLabel: 'Mi cuenta',
    description: 'Perfil, facturas, listas privadas de seguimiento y contacto.',
  },
  verificador: {
    id: 'verificador',
    label: 'Panel Verificador',
    shortLabel: 'Verificador',
    description: 'Auditoría de anuncios, capturas de prueba y observaciones.',
  },
  crm: {
    id: 'crm',
    label: 'CRM',
    shortLabel: 'CRM',
    description: 'Gestión de red comercial, usuarios, verificadores y ajustes.',
  },
};

export const TOUR_CATALOG: readonly TourDefinition[] = FULL_TOUR_ORDER.map(
  (id) => BASE_TOUR_DEFINITIONS[id]
);

export function getTourCatalogForRole(role: TourRoleContext): TourDefinition[] {
  const isPartner =
    role === 'verificador' || role === 'distribuidor' || role === 'afiliado';
  return getFullTourOrderForRole(role).map((id) => {
    const def = BASE_TOUR_DEFINITIONS[id];
    if (id === 'cuenta' && isPartner) {
      return {
        ...def,
        description: 'Perfil, cobros y comisiones, listas privadas y contacto.',
      };
    }
    if (id === 'crm' && role === 'admin') {
      return {
        ...def,
        shortLabel: 'CRM Admin',
        description: 'Jerarquía, verificadores, usuarios y control de Créditos.',
      };
    }
    return def;
  });
}

export function resolveContextualTourId(
  view: AppView,
  opts?: { cartDrawerOpen?: boolean; checkoutModalOpen?: boolean }
): TourId {
  if (opts?.checkoutModalOpen) return 'pago';
  if (opts?.cartDrawerOpen) return 'carrito';
  switch (view) {
    case 'tienda':
      return 'tienda';
    case 'visitas':
      return 'agenda';
    case 'verificador':
      return 'verificador';
    case 'crm':
      return 'crm';
    case 'perfil':
    case 'facturas':
    case 'favoritos':
    case 'contactados':
    case 'no-contesta':
    case 'descartados':
    case 'no-disponibles':
    case 'me-rechaza':
    case 'alquilados':
    case 'contactar':
    case 'faq-app':
      return 'cuenta';
    case 'buscar':
    default:
      return 'filtros';
  }
}

export function getTourStorageKey(userId?: string | null): string {
  const clean = (userId || '').trim() || 'guest';
  return `rastreapisos_tour_seen_v2:${clean}`;
}

export function getTourStateStorageKey(userId?: string | null): string {
  const clean = (userId || '').trim() || 'guest';
  return `rastreapisos_tour_state_v1:${clean}`;
}

export function hasSeenTour(userId?: string | null): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return true;
    return window.localStorage.getItem(getTourStorageKey(userId)) === '1';
  } catch {
    return true;
  }
}

export function markTourSeen(userId?: string | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(getTourStorageKey(userId), '1');
  } catch {
    // ignore storage errors
  }
}

const VALID_TOUR_IDS = new Set<string>([
  'filtros',
  'anuncio',
  'agenda',
  'tienda',
  'carrito',
  'pago',
  'cuenta',
  'verificador',
  'crm',
]);

export function parseSavedTourState(raw: string | null): SavedTourState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SavedTourState>;
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof parsed.stepIndex !== 'number' ||
      !Number.isFinite(parsed.stepIndex) ||
      typeof parsed.minimized !== 'boolean'
    ) {
      return null;
    }
    return {
      tourId:
        typeof parsed.tourId === 'string' && VALID_TOUR_IDS.has(parsed.tourId)
          ? (parsed.tourId as TourId)
          : undefined,
      stepIndex: Math.max(0, Math.floor(parsed.stepIndex)),
      minimized: parsed.minimized,
    };
  } catch {
    return null;
  }
}

export function loadSavedTourState(
  userId?: string | null
): SavedTourState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return parseSavedTourState(
      window.localStorage.getItem(getTourStateStorageKey(userId))
    );
  } catch {
    return null;
  }
}

export function saveTourState(
  userId: string | null | undefined,
  state: SavedTourState
): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(
      getTourStateStorageKey(userId),
      JSON.stringify({
        tourId: state.tourId,
        stepIndex: Math.max(0, Math.floor(state.stepIndex)),
        minimized: Boolean(state.minimized),
      })
    );
  } catch {
    // ignore storage errors
  }
}

export function clearSavedTourState(userId?: string | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(getTourStateStorageKey(userId));
  } catch {
    // ignore storage errors
  }
}

export type TourStripeMode = 'live' | 'test' | 'unconfigured';

export interface TourOptions {
  plan: TourPlanContext;
  role?: TourRoleContext;
  canAccessVerifier?: boolean;
  canAccessCrm?: boolean;
  unlockCredits?: number;
  creditsEnabled?: boolean;
  isAuthenticated?: boolean;
  freeWelcomeAvailable?: boolean;
  stripeMode?: TourStripeMode;
  prices?: Partial<TourPrices>;
}

export type TourPlaybackSpeed = 'slow' | 'normal' | 'fast';

export interface TourSpeedOption {
  id: TourPlaybackSpeed;
  label: string;
  title: string;
  factor: number;
}

export const TOUR_SPEED_OPTIONS: readonly TourSpeedOption[] = [
  { id: 'slow', label: '0.6×', title: 'Lento (ideal para explicar)', factor: 1.65 },
  { id: 'normal', label: '1×', title: 'Velocidad normal', factor: 1 },
  { id: 'fast', label: '1.6×', title: 'Rápido', factor: 0.625 },
];

export function computeStepDurationMs(
  baseMs: number,
  speed: TourPlaybackSpeed
): number {
  const safeBase = Number.isFinite(baseMs) && baseMs > 0 ? baseMs : 3800;
  const clamped = Math.min(12000, Math.max(1200, safeBase));
  const opt =
    TOUR_SPEED_OPTIONS.find((item) => item.id === speed) ??
    TOUR_SPEED_OPTIONS[1];
  return Math.round(clamped * opt.factor);
}

const COLLAPSIBLE_FILTER_IDS = new Set<string>([
  'filter-operation',
  'filter-property-type',
  'filter-province',
  'filter-city',
  'filter-neighborhood',
  'filter-price',
  'filter-date',
]);

export function extractTourFilterId(selector?: string): string | null {
  if (!selector) return null;
  const match = selector.match(/\[data-tour="(filter-[a-z-]+)"\]/);
  if (!match) return null;
  return COLLAPSIBLE_FILTER_IDS.has(match[1]) ? match[1] : null;
}

export interface TourRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** Avoids redundant setState renders when measured spotlight bounds match. */
export function hasSpotlightRectChanged(
  prev: TourRect | null,
  next: TourRect | null
): boolean {
  if (prev === next) return false;
  if (!prev || !next) return true;
  return (
    Math.round(prev.top) !== Math.round(next.top) ||
    Math.round(prev.left) !== Math.round(next.left) ||
    Math.round(prev.width) !== Math.round(next.width) ||
    Math.round(prev.height) !== Math.round(next.height)
  );
}

export type TourCardPlacement = 'right' | 'left' | 'top' | 'bottom';

export interface TourCardLayoutInput {
  viewportWidth: number;
  viewportHeight: number;
  headerBottom: number;
  targetRect: TourRect | null;
  preferPlacement?: 'right' | 'left' | 'bottom-bar' | 'left-gutter';
  /** Measured or estimated card height in px for side/docked clamping. */
  cardHeight?: number;
  /** Whether the user is viewing a full-page/wide target with no side gutter needed. */
  isFullPageTarget?: boolean;
}

export interface TourCardLayoutResult {
  placement: TourCardPlacement;
  /** Use compact horizontal docked strip (keeps >=65% of screen open for the target). */
  isCompactDock: boolean;
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
  width: number;
  maxHeight: number;
  /** Pixels reserved at top (below header) or bottom by the tour card for safe scrolling. */
  reservedTop: number;
  reservedBottom: number;
}

/**
 * Pure layout solver guaranteeing the guided tour card never covers the
 * spotlighted target on Desktop, Tablet, or Mobile viewports.
 */
export function computeTourCardLayout(
  input: TourCardLayoutInput
): TourCardLayoutResult {
  const vw = Math.max(320, Math.round(input.viewportWidth));
  const vh = Math.max(420, Math.round(input.viewportHeight));
  const headerBottom = Math.max(48, Math.min(Math.round(vh * 0.35), Math.round(input.headerBottom)));
  const margin = vw < 640 ? 8 : 14;
  const gap = vw < 640 ? 10 : 16;
  const target = input.targetRect;
  const isMobile = vw < 640;
  const isTablet = vw >= 640 && vw < 1024;

  // Helper to dock compactly at top or bottom with strict height cap so the target stays visible
  const dockVertical = (placement: 'top' | 'bottom'): TourCardLayoutResult => {
    const usableHeight = Math.max(150, vh - headerBottom - margin * 2);
    const maxDockRatio = isMobile ? 0.38 : isTablet ? 0.32 : 0.28;
    const hardCap = isMobile ? 250 : isTablet ? 240 : 215;
    const maxHeight = Math.max(
      Math.min(165, usableHeight),
      Math.min(hardCap, Math.round(usableHeight * maxDockRatio))
    );
    const width = Math.min(isMobile ? vw - margin * 2 : isTablet ? vw - margin * 2 : 760, vw - margin * 2);
    const left = Math.round((vw - width) / 2);
    const reserved = maxHeight + gap;

    if (placement === 'top') {
      return {
        placement: 'top',
        isCompactDock: true,
        top: headerBottom + margin,
        left,
        width,
        maxHeight,
        reservedTop: reserved,
        reservedBottom: 0,
      };
    }
    return {
      placement: 'bottom',
      isCompactDock: true,
      bottom: margin,
      left,
      width,
      maxHeight,
      reservedTop: 0,
      reservedBottom: reserved,
    };
  };

  if (!target || input.isFullPageTarget) {
    return dockVertical('bottom');
  }

  // Available free space around the spotlighted element
  const spaceRight = Math.max(0, vw - (target.left + target.width) - gap - margin);
  const spaceLeft = Math.max(0, target.left - gap - margin);
  const spaceAbove = Math.max(0, target.top - headerBottom - gap - margin);
  const spaceBelow = Math.max(0, vh - (target.top + target.height) - gap - margin);

  // On desktop (>= 1024px) try zero-overlap side placement first!
  // Allow up to 460px width so text wraps less and all step buttons stay visible with zero scroll.
  const minSideWidth = 280;
  const maxSideWidth = 460;

  if (!isMobile && !isTablet) {
    const pickRight = (): TourCardLayoutResult | null => {
      if (spaceRight < minSideWidth) return null;
      const width = Math.min(maxSideWidth, Math.floor(spaceRight));
      const left = Math.min(vw - width - margin, Math.round(target.left + target.width + gap));
      const maxHeight = Math.max(200, vh - headerBottom - margin * 2);
      const estH = Math.min(maxHeight, input.cardHeight ?? 340);
      const top = Math.max(
        headerBottom + margin,
        Math.min(vh - estH - margin, Math.round(target.top))
      );
      return {
        placement: 'right',
        isCompactDock: false,
        top,
        left,
        width,
        maxHeight,
        reservedTop: 0,
        reservedBottom: 0,
      };
    };

    const pickLeft = (): TourCardLayoutResult | null => {
      if (spaceLeft < minSideWidth) return null;
      const width = Math.min(maxSideWidth, Math.floor(spaceLeft));
      const left = Math.max(margin, Math.round(target.left - gap - width));
      const maxHeight = Math.max(200, vh - headerBottom - margin * 2);
      const estH = Math.min(maxHeight, input.cardHeight ?? 340);
      const top = Math.max(
        headerBottom + margin,
        Math.min(vh - estH - margin, Math.round(target.top))
      );
      return {
        placement: 'left',
        isCompactDock: false,
        top,
        left,
        width,
        maxHeight,
        reservedTop: 0,
        reservedBottom: 0,
      };
    };

    const prefer = input.preferPlacement;
    if (prefer === 'right') {
      const right = pickRight();
      if (right) return right;
      const left = pickLeft();
      if (left) return left;
    } else if (prefer === 'left' || prefer === 'left-gutter') {
      const left = pickLeft();
      if (left) return left;
      const right = pickRight();
      if (right) return right;
    } else {
      // For wide targets (like listing-card on desktop with sidebar open),
      // prefer whichever side gutter fits with zero overlap before docking vertically.
      const tryLeftFirst = spaceLeft >= spaceRight;
      const primary = tryLeftFirst ? pickLeft() : pickRight();
      if (primary) return primary;
      const secondary = tryLeftFirst ? pickRight() : pickLeft();
      if (secondary) return secondary;
    }
  }

  // Fallback (all Mobile, all Tablet, and Desktop targets with no side gutter):
  // Dock compactly on the vertical side with MORE free space so the target is unobstructed.
  const targetCenterY = target.top + target.height / 2;
  const safeMidY = headerBottom + (vh - headerBottom) / 2;
  if (spaceAbove > spaceBelow + 24) {
    return dockVertical('top');
  }
  if (spaceBelow > spaceAbove + 24) {
    return dockVertical('bottom');
  }
  return targetCenterY > safeMidY ? dockVertical('top') : dockVertical('bottom');
}

/**
 * Computes the minimal vertical scroll delta (px) needed to place a target rect
 * inside the safe viewport band not obscured by the sticky header or docked tour bar.
 */
export function computeSafeScrollDelta(input: {
  targetTop: number;
  targetHeight: number;
  viewportHeight: number;
  headerBottom: number;
  reservedTop: number;
  reservedBottom: number;
  align?: 'start' | 'center' | 'end';
}): number {
  const safeTop = input.headerBottom + input.reservedTop + 12;
  const safeBottom = input.viewportHeight - input.reservedBottom - 12;
  const safeHeight = Math.max(80, safeBottom - safeTop);
  const targetBottom = input.targetTop + input.targetHeight;

  // Already comfortably inside the safe visible band -> do not scroll!
  if (input.targetTop >= safeTop && targetBottom <= safeBottom) {
    return 0;
  }

  // Target taller than the safe band -> align its top to safeTop so headline & main info show
  if (input.targetHeight >= safeHeight || input.align === 'start') {
    return Math.round(input.targetTop - safeTop);
  }

  if (input.align === 'end') {
    return Math.round(targetBottom - safeBottom);
  }

  // Center inside the safe visible band
  const desiredTop = safeTop + (safeHeight - input.targetHeight) / 2;
  return Math.round(input.targetTop - desiredTop);
}

function effectiveRoleFromOpts(opts: TourOptions): TourRoleContext {
  if (opts.role) return opts.role;
  if (opts.plan === 'guest') return 'guest';
  if (opts.plan === 'freemium') return 'freemium';
  return 'premium';
}

function renumberBadges(steps: GuidedTourStep[], sectionLabel: string): GuidedTourStep[] {
  const total = steps.length;
  return steps.map((step, idx) => ({
    ...step,
    badge: `${sectionLabel} · ${idx + 1}/${total}`,
  }));
}

export function getGuidedTourStepsForId(
  tourId: TourId,
  opts: TourOptions
): GuidedTourStep[] {
  const role = effectiveRoleFromOpts(opts);
  const showCredits = opts.creditsEnabled === true;
  const credits = Math.max(0, Math.floor(opts.unlockCredits || 0));
  const prices: TourPrices = { ...DEFAULT_TOUR_PRICES, ...(opts.prices || {}) };
  const pSingle = formatTourPrice(prices.singleListing);
  const p1d = formatTourPrice(prices.access1d);
  const p7d = formatTourPrice(prices.access7d);
  const p15d = formatTourPrice(prices.access15d);
  const p30d = formatTourPrice(prices.access30d);
  const p60d = formatTourPrice(prices.access60d);
  const pConcierge = formatTourPrice(prices.visitConcierge);
  const pPerAppointment = formatTourPrice(prices.visitPerAppointment);

  const isLockedBuyer = role === 'guest' || role === 'freemium';
  const isPartner =
    role === 'verificador' || role === 'distribuidor' || role === 'afiliado';
  const hasFullReportAccess =
    role === 'premium' || role === 'admin' || role === 'verificador';

  switch (tourId) {
    case 'filtros':
      return renumberBadges(
        [
          {
            id: 'filtros-operacion',
            tourId: 'filtros',
            badge: '',
            title: 'Tipo de operación (Alquiler o Venta)',
            summary:
              'Empieza aquí eligiendo si buscas vivienda en alquiler, habitación o inmueble en venta.',
            howTo: 'El desplegable se abre automáticamente: marca una o varias opciones y sigue.',
            bullets: [
              'Puedes filtrar por Alquiler, Venta o combinar ambas a la vez.',
              'El contador entre paréntesis indica cuántos anuncios hay en cada categoría.',
              'Los rangos de precio y medias se adaptan automáticamente si eliges Venta.',
            ],
            targetSelector: '[data-tour="filter-operation"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            signalKey: 'operation',
            autoAdvanceMode: 'multi-prompt',
            advanceHint: 'Elige una o varias operaciones y pulsa «Siguiente».',
            autoPlayMs: 3600,
          },
          {
            id: 'filtros-tipo-inmueble',
            tourId: 'filtros',
            badge: '',
            title: 'Tipo de inmueble',
            summary:
              'Elige uno o varios tipos: Habitación, Piso, Estudio, Apartamento, Ático, Dúplex...',
            howTo: 'Se despliega solo para que veas todas las opciones y puedas escribir para buscar.',
            bullets: [
              'Puedes marcar varios tipos a la vez o pulsar «Marcar todos».',
              'Cada opción muestra el número exacto de anuncios disponibles.',
            ],
            targetSelector: '[data-tour="filter-property-type"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            signalKey: 'propertyType',
            autoAdvanceMode: 'multi-prompt',
            advanceHint: 'Marca uno o varios inmuebles y continúa.',
            autoPlayMs: 3600,
          },
          {
            id: 'filtros-provincia',
            tourId: 'filtros',
            badge: '',
            title: 'Elige tu Provincia',
            summary:
              'Selecciona la provincia donde buscas. Al elegirla pasamos automáticamente a Localidad.',
            howTo: 'Con el desplegable abierto, escribe el nombre o márcala directamente.',
            bullets: [
              'Solo aparecen provincias con anuncios activos.',
              'Al seleccionarla, el recorrido avanza solo al siguiente paso.',
            ],
            targetSelector: '[data-tour="filter-province"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            signalKey: 'province',
            autoAdvanceMode: 'on-change',
            advanceHint: 'Al elegir una provincia avanzamos solos a Localidad.',
            autoPlayMs: 3600,
          },
          {
            id: 'filtros-localidad',
            tourId: 'filtros',
            badge: '',
            title: 'Elige una o varias Localidades',
            summary:
              'Marca una ciudad o combina varias localidades cercanas para no perder oportunidades.',
            howTo: 'El desplegable se abre solo; marca todas las que te interesen y pulsa «Siguiente».',
            bullets: [
              'Las opciones se filtran según la provincia elegida.',
              'Puedes usar «Quitar marcas» para empezar de nuevo.',
            ],
            targetSelector: '[data-tour="filter-city"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            signalKey: 'city',
            autoAdvanceMode: 'multi-prompt',
            advanceHint: 'Marca una o varias localidades y pulsa «Siguiente».',
            autoPlayMs: 3800,
          },
          {
            id: 'filtros-barrio',
            tourId: 'filtros',
            badge: '',
            title: 'Afina por Barrio / zona',
            summary:
              'Si ya sabes dónde quieres vivir, marca uno o varios barrios concretos de tu ciudad.',
            howTo: 'Déjalo vacío para ver toda la ciudad o selecciona tus zonas preferidas.',
            bullets: [
              'Ideal para buscar cerca del trabajo, transporte o universidad.',
              'Puedes combinar tantos barrios como necesites.',
            ],
            targetSelector: '[data-tour="filter-neighborhood"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            signalKey: 'neighborhood',
            autoAdvanceMode: 'multi-prompt',
            advanceHint: 'Opcional: elige barrios o pulsa «Siguiente».',
            autoPlayMs: 3500,
          },
          {
            id: 'filtros-precio',
            tourId: 'filtros',
            badge: '',
            title: 'Rango de Precio (Mín / Máx)',
            summary:
              'Define tu mínimo y máximo mensual. Luego verás cada precio coloreado según la media de tu búsqueda.',
            howTo: 'Se despliega automáticamente para que fijes tu tope de presupuesto.',
            bullets: [
              'Verde = por debajo de la media · Azul = en la media · Naranja = por encima.',
              'La media del listado se recalcula según tus filtros activos.',
            ],
            targetSelector: '[data-tour="filter-price"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            signalKey: 'price',
            autoAdvanceMode: 'on-change',
            advanceHint: 'Al cambiar el precio avanzamos al siguiente filtro.',
            autoPlayMs: 3500,
          },
          {
            id: 'filtros-fecha',
            tourId: 'filtros',
            badge: '',
            title: 'Fecha de publicación',
            summary:
              'Prioriza los anuncios más recientes eligiendo una fecha desde y/o hasta.',
            howTo: 'Con el desplegable abierto elige el rango de fechas que quieres consultar.',
            bullets: [
              'Contactar primero a los anuncios recién publicados multiplica tus opciones.',
              'Puedes limpiar cada fecha en cualquier momento con el botón X.',
            ],
            targetSelector: '[data-tour="filter-date"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            signalKey: 'date',
            autoAdvanceMode: 'on-change',
            advanceHint: 'Elige una fecha o pulsa «Siguiente».',
            autoPlayMs: 3400,
          },
          {
            id: 'filtros-ocultar-contactados',
            tourId: 'filtros',
            badge: '',
            title: 'Ocultar YA HE CONTACTADO',
            summary:
              'Al marcar esta casilla desaparecen del listado los pisos que ya marcaste como contactados (fondo negro).',
            howTo: 'Márcala para centrarte solo en anuncios nuevos a los que aún no has escrito.',
            bullets: [
              'El número de la derecha te indica cuántos tienes contactados.',
              'Siempre puedes volver a verlos en Mi cuenta → Contactados.',
            ],
            targetSelector: '[data-tour="filter-hide-contacted"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            autoPlayMs: 3200,
          },
          {
            id: 'filtros-ocultar-no-contesta',
            tourId: 'filtros',
            badge: '',
            title: 'Ocultar NO CONTESTA',
            summary:
              'Esconde temporalmente los anuncios donde llamaste o escribiste y no te cogieron (fondo amarillo).',
            howTo: 'Desmárcala cuando quieras volver a reintentar la llamada más tarde.',
            bullets: [
              'Los conservas guardados en Mi cuenta → No contesta.',
              'Te ayuda a despejar el listado mientras buscas novedades.',
            ],
            targetSelector: '[data-tour="filter-hide-no-answer"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            autoPlayMs: 3200,
          },
          {
            id: 'filtros-ocultar-descartados',
            tourId: 'filtros',
            badge: '',
            title: 'Ocultar DESCARTAR',
            summary:
              'Quita de la vista los inmuebles que marcaste como descartados (fondo gris oscuro).',
            howTo: 'Actívala para no repetir pisos que ya sabes que no te encajan.',
            bullets: [
              'Si cambias de opinión, los tienes en Mi cuenta → Descartados.',
            ],
            targetSelector: '[data-tour="filter-hide-discarded"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            autoPlayMs: 3200,
          },
          {
            id: 'filtros-ocultar-no-disponible',
            tourId: 'filtros',
            badge: '',
            title: 'Ocultar NO DISPONIBLE',
            summary:
              'Oculta los pisos que marcaste como no disponibles (fondo morado).',
            howTo: 'Así tu búsqueda muestra solo viviendas activas.',
            bullets: [
              'Puedes revisar este historial en Mi cuenta → No disponibles.',
            ],
            targetSelector: '[data-tour="filter-hide-unavailable"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            autoPlayMs: 3200,
          },
          {
            id: 'filtros-ocultar-me-rechaza',
            tourId: 'filtros',
            badge: '',
            title: 'Ocultar ME RECHAZA',
            summary:
              'Esconde los anuncios en los que el propietario te rechazó por perfil o condiciones (fondo rojo).',
            howTo: 'Márcala para ahorrar tiempo y no volver a escribirles.',
            bullets: [
              'Quedan archivados en Mi cuenta → Me rechaza.',
            ],
            targetSelector: '[data-tour="filter-hide-rejected"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            autoPlayMs: 3200,
          },
          {
            id: 'filtros-solo-favoritos',
            tourId: 'filtros',
            badge: '',
            title: 'SOLO FAVORITOS',
            summary:
              'Muestra únicamente los anuncios que guardaste pulsando el corazón (tarjeta arcoíris).',
            howTo: 'Perfecto para comparar tus pisos preferidos antes de llamar o agendar.',
            bullets: [
              'También tienes un acceso directo en Mi cuenta → Favoritos.',
            ],
            targetSelector: '[data-tour="filter-only-favorites"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            autoPlayMs: 3300,
          },
          {
            id: 'filtros-solo-verificados',
            tourId: 'filtros',
            badge: '',
            title: 'ANUNCIO VERIFICADO',
            summary:
              'Muestra únicamente pisos ya revisados y comprobados por nuestro equipo de verificadores.',
            howTo: 'Actívala si quieres ir directo a los anuncios con sello verde e informe.',
            bullets: [
              'Cada anuncio verificado incluye fecha de revisión y capturas.',
            ],
            targetSelector: '[data-tour="filter-only-verified"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            autoPlayMs: 3300,
          },
          {
            id: 'filtros-solo-whatsapp',
            tourId: 'filtros',
            badge: '',
            title: 'CONTACTABLE POR WHATSAPP',
            summary:
              'Filtra solo propietarios que permiten escribir por WhatsApp directamente.',
            howTo: 'Úsala si prefieres enviar tu presentación por chat antes de llamar.',
            bullets: [
              'Ideal para combinarla con el botón «CHATEAR» de cada tarjeta.',
            ],
            targetSelector: '[data-tour="filter-only-whatsapp"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            autoPlayMs: 3300,
          },
          {
            id: 'filtros-propietario-responde',
            tourId: 'filtros',
            badge: '',
            title: 'EL PROPIETARIO RESPONDE',
            summary:
              'Deja visibles solo los anuncios donde hemos comprobado que el dueño contesta de verdad.',
            howTo: 'Te evita perder tiempo con anuncios antiguos o propietarios inactivos.',
            bullets: [
              'Combínala con «ANUNCIO VERIFICADO» para la máxima tasa de respuesta.',
            ],
            targetSelector: '[data-tour="filter-only-replies"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            autoPlayMs: 3300,
          },
          {
            id: 'filtros-telefonos-repetidos',
            tourId: 'filtros',
            badge: '',
            title: 'Anuncios por teléfono (repetidos)',
            summary:
              'Detecta propietarios que publican varios anuncios con el mismo número de teléfono.',
            howTo: 'Elige si ver solo teléfonos con 1 anuncio, 2 o más, o detectar posibles profesionales.',
            bullets: [
              'Muy útil para priorizar particulares con un único inmueble.',
            ],
            targetSelector: '[data-tour="filter-owner-repeat"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            autoPlayMs: 3500,
          },
          {
            id: 'filtros-busqueda-telefono',
            tourId: 'filtros',
            badge: '',
            title: 'Búsqueda directa por Teléfono',
            summary:
              'Escribe el teléfono del propietario (completo o parte de él) para encontrar todos sus anuncios al instante.',
            howTo: 'Omite el resto de filtros y pulsa Enter o «Aplicar».',
            bullets: [
              'Perfecto si viste un número y quieres comprobar si sigue en RastreaPisos.',
            ],
            targetSelector: '[data-tour="filter-direct-phone"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            autoPlayMs: 3400,
          },
          {
            id: 'filtros-busqueda-referencia',
            tourId: 'filtros',
            badge: '',
            title: 'Búsqueda directa por Referencia RP',
            summary:
              'Introduce el código único del anuncio (ej.: RP-0610) para abrir exactamente ese piso.',
            howTo: 'También funciona aunque el resto de filtros estuvieran distintos.',
            bullets: [
              'Copia la referencia desde la tarjeta del anuncio, tu agenda o soporte.',
            ],
            targetSelector: '[data-tour="filter-direct-ref"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            autoPlayMs: 3400,
          },
          {
            id: 'filtros-boton-aplicar',
            tourId: 'filtros',
            badge: '',
            title: 'Botón Aplicar (rojo)',
            summary:
              'Ejecuta todos los filtros que has elegido y actualiza inmediatamente el listado de anuncios.',
            howTo: 'Púlsalo tras cambiar tus criterios para ver el total exacto.',
            bullets: [
              'En móvil también cierra el panel de filtros para mostrarte los resultados.',
            ],
            targetSelector: '[data-tour="filters-apply"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'right',
            signalKey: 'apply',
            autoAdvanceMode: 'on-change',
            advanceHint: 'Pulsa «Aplicar» o «Siguiente» para continuar.',
            autoPlayMs: 3400,
          },
          {
            id: 'filtros-boton-ocultar',
            tourId: 'filtros',
            badge: '',
            title: 'Botón Ocultar (azul)',
            summary:
              'Pliega la barra lateral de filtros para que las tarjetas de anuncios ocupen todo el ancho de la pantalla.',
            howTo: 'Cuando quieras volver a filtrar, pulsa «Mostrar filtros» arriba.',
            bullets: [
              'No borra ninguno de los filtros que ya tienes aplicados.',
            ],
            targetSelector: '[data-tour="filters-hide"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'right',
            autoPlayMs: 3200,
          },
          {
            id: 'filtros-boton-limpiar',
            tourId: 'filtros',
            badge: '',
            title: 'Botón Limpiar (blanco)',
            summary:
              'Borra todos los filtros activos de un solo clic para volver a ver el listado completo desde cero.',
            howTo: 'Úsalo si quieres empezar una búsqueda nueva o ampliar tu zona.',
            bullets: [
              'Pulsa «Siguiente» y pasamos a revisar cada parte de un Anuncio.',
            ],
            targetSelector: '[data-tour="filters-clear"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'right',
            autoPlayMs: 3400,
          },
          {
            id: 'filtros-vista-mapa',
            tourId: 'filtros',
            badge: '',
            title: 'Cambiar entre Lista y Mapa interactivo',
            summary:
              'Alterna entre la lista de tarjetas y el mapa interactivo con el total exacto de resultados filtrados.',
            howTo: 'El mapa se centra siempre en la localidad con más resultados (ej.: València). Pulsa cada círculo con número para ampliar y dividir la zona.',
            bullets: [
              'Zoom alejado = círculos por localidades · Zoom medio = barrios · Zoom cercano = pines con precio.',
              'Los círculos con la marca azul «V» incluyen inmuebles en Venta.',
              'Pulsa un precio para abrir la vista previa y después «Ver anuncio completo».',
            ],
            targetSelector: '[data-tour="view-mode-toggle"]',
            ensureView: 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 4400,
          },
        ],
        'Filtros'
      );

    case 'anuncio': {
      const unlockActionText =
        role === 'freemium'
          ? `desbloquear ese contacto (${pSingle}) o activar un pase (${p1d}, ${p7d}...)`
          : role === 'guest'
          ? `iniciar sesión y desbloquear ese contacto (${pSingle}) o activar un pase`
          : 'tener plan Premium activo';
      const showFreeGift = role === 'freemium' && opts.freeWelcomeAvailable === true;

      const steps: GuidedTourStep[] = [
        {
          id: 'anuncio-tipo',
          tourId: 'anuncio',
          badge: '',
          title: 'Tipo de inmueble y etiqueta Venta / Alquiler',
          summary:
            'Indica de un vistazo si el anuncio es un Piso, Habitación, Estudio, Apartamento o Ático, y si está en Venta o Alquiler.',
          howTo: 'Los inmuebles en venta muestran además la insignia azul «VENTA» y omiten «/ mes» en el precio.',
          bullets: [
            'En RastreaPisos solo se muestran anuncios de particulares.',
          ],
          targetSelector: '[data-tour="listing-type-badge"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3000,
        },
        {
          id: 'anuncio-favorito',
          tourId: 'anuncio',
          badge: '',
          title: 'Corazón de Favoritos (fondo arcoíris)',
          summary:
            'Guarda este anuncio en tu lista privada de Favoritos para localizarlo rápido cuando quieras.',
          howTo: 'Al marcarlo, el fondo de la tarjeta cambia a arcoíris (si no tiene otro estado marcado).',
          bullets: [
            'Puedes filtrar solo tus favoritos desde Filtros → SOLO FAVORITOS.',
            'También los ves agrupados en Mi cuenta → Favoritos.',
          ],
          targetSelector: '[data-tour="listing-favorite-btn"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3400,
        },
        {
          id: 'anuncio-titulo',
          tourId: 'anuncio',
          badge: '',
          title: 'Título del anuncio',
          summary:
            'Resume el inmueble y la zona principal tal como aparece en la publicación.',
          howTo: 'Léelo junto al barrio y los metros para decidir si abrir la descripción completa.',
          bullets: [
            'Te permite distinguir rápidamente pisos similares en la misma calle o zona.',
          ],
          targetSelector: '[data-tour="listing-title"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3000,
        },
        {
          id: 'anuncio-precio-color',
          tourId: 'anuncio',
          badge: '',
          title: 'Precio y por qué es de ese color',
          summary:
            'El color del precio te dice al instante si está barato, en la media o caro respecto a los anuncios filtrados.',
          howTo: 'Verde = más barato que la media · Azul = en la media · Naranja = por encima de la media.',
          bullets: [
            'Los precios en verde suelen volar antes: conviene contactar cuanto antes.',
            'Al cambiar tus filtros, el color se recalcula según tu nueva búsqueda.',
          ],
          targetSelector: '[data-tour="listing-price-row"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3800,
        },
        {
          id: 'anuncio-precio-porcentaje',
          tourId: 'anuncio',
          badge: '',
          title: 'Porcentaje caro o barato vs. la media',
          summary:
            'Muestra en porcentaje cuánto se desvía este alquiler respecto al precio medio actual de la zona o filtro.',
          howTo: 'Por ejemplo: un porcentaje negativo indica ahorro frente a la media; positivo indica más caro.',
          bullets: [
            'Te ayuda a detectar gangas reales sin hacer cálculos mentales.',
          ],
          targetSelector: '[data-tour="listing-price-percent"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3600,
        },
        {
          id: 'anuncio-m2',
          tourId: 'anuncio',
          badge: '',
          title: 'Metros cuadrados (m²)',
          summary:
            'Superficie aproximada del inmueble en metros cuadrados.',
          howTo: 'Compárala con el precio para valorar si merece la pena la relación calidad-precio.',
          bullets: [
            'Si un anuncio no incluye este dato en origen, se omite automáticamente.',
          ],
          targetSelector: '[data-tour="listing-area"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 2800,
        },
        {
          id: 'anuncio-habitaciones',
          tourId: 'anuncio',
          badge: '',
          title: 'Habitaciones',
          summary:
            'Indica el número total de habitaciones de la vivienda.',
          howTo: 'Úsalo para confirmar si encaja con el espacio que necesitas o para compartir.',
          bullets: [
            'En alquiler de habitación suele indicar el tamaño del piso donde se encuentra.',
          ],
          targetSelector: '[data-tour="listing-rooms"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 2800,
        },
        {
          id: 'anuncio-banos',
          tourId: 'anuncio',
          badge: '',
          title: 'Baños',
          summary:
            'Número de baños disponibles en el inmueble.',
          howTo: 'Muy práctico cuando compartes piso o vives en familia.',
          bullets: [
            'Aparece junto a los metros y habitaciones en cada tarjeta.',
          ],
          targetSelector: '[data-tour="listing-bathrooms"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 2800,
        },
        {
          id: 'anuncio-calidades',
          tourId: 'anuncio',
          badge: '',
          title: 'Calidades del inmueble',
          summary:
            'Cada anuncio muestra sus propias calidades según lo que indica el propietario: amueblado, terraza, aire acondicionado, calefacción, parking, etc.',
          howTo: 'No todos los pisos tienen las mismas etiquetas: aquí solo ves las confirmadas en este anuncio.',
          bullets: [
            'Lee también «Ver Descripción» para comprobar gastos incluidos o requisitos.',
          ],
          targetSelector: '[data-tour="listing-qualities"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3600,
        },
        {
          id: 'anuncio-ascensor',
          tourId: 'anuncio',
          badge: '',
          title: '¿Tiene Ascensor o Sin ascensor?',
          summary:
            'Este indicador te muestra claramente en cada anuncio si el edificio cuenta con ascensor o si no tiene ascensor.',
          howTo: 'Cada piso muestra el suyo: revísalo antes de agendar visita si lo necesitas.',
          bullets: [
            'Te ahorra llamadas innecesarias en fincas sin ascensor.',
          ],
          targetSelector: '[data-tour="listing-elevator"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3400,
        },
        {
          id: 'anuncio-fecha-antiguedad',
          tourId: 'anuncio',
          badge: '',
          title: 'Fecha de publicación y antigüedad',
          summary:
            'Muestra exactamente cuándo se publicó el anuncio y cuántos días lleva activo («Hace X días»).',
          howTo: 'Cuanto más reciente sea, menos gente habrá llamado todavía.',
          bullets: [
            'Puedes ordenar o filtrar por fecha desde Filtros → Fecha de publicación.',
          ],
          targetSelector: '[data-tour="listing-published-date"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3400,
        },
        {
          id: 'anuncio-disponibilidad',
          tourId: 'anuncio',
          badge: '',
          title: 'Porcentaje de que siga disponible',
          summary:
            'Estimación automática de probabilidad de que el piso siga libre calculada según la antigüedad del anuncio.',
          howTo: 'Los anuncios de hoy tienen mayor porcentaje; con el paso de los días baja progresivamente.',
          bullets: [
            'Es una ayuda orientativa para priorizar a quién llamar primero.',
            'En anuncios verificados puedes confirmar la respuesta real en el informe.',
          ],
          targetSelector: '[data-tour="listing-availability"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3700,
        },
        {
          id: 'anuncio-referencia',
          tourId: 'anuncio',
          badge: '',
          title: 'Referencia RastreaPisos',
          summary:
            'Cada anuncio tiene un código único (ej.: RP-0610) para localizarlo en segundos desde Filtros o al hablar con soporte.',
          howTo: 'Anótalo o pégalo en Filtros → Referencia RastreaPisos para volver directo a este inmueble.',
          bullets: [
            'Te permite identificar el piso aunque cambie de posición en el listado.',
            'También aparece en tu agenda de visitas y en tus pedidos.',
          ],
          targetSelector: '[data-tour="listing-reference"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3500,
        },
        {
          id: 'anuncio-direccion-mapa',
          tourId: 'anuncio',
          badge: '',
          title: 'Dirección, portal (Premium) y botón «Ver mapa»',
          summary:
            'Aquí ves la calle del inmueble. Si el anuncio incluye número de patio/portal, los usuarios Premium lo ven directamente junto a la dirección.',
          howTo: 'Pulsa «Ver mapa» al lado de la dirección para abrir una cajita con la ubicación del anuncio sobre el mapa.',
          bullets: [
            'Con plan Premium ves el número de portal exacto cuando está disponible.',
            'Desde la cajita del mapa puedes pulsar «Ver en el mapa» para saltar al mapa general centrado en ese piso.',
          ],
          targetSelector: '[data-tour="listing-address"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 4200,
        },
        {
          id: 'anuncio-descripcion',
          tourId: 'anuncio',
          badge: '',
          title: 'Botón Ver Descripción',
          summary:
            'Abre el texto completo del anuncio con condiciones, estancia, gastos incluidos y observaciones del propietario o verificador.',
          howTo: isLockedBuyer
            ? `Si está capado, para descaparlo solo tienes que ${unlockActionText}.`
            : 'Pulsa «Ver Descripción» antes de llamar para ir bien preparado.',
          bullets: [
            'Revisa fianza, duración mínima y requisitos antes de contactar.',
            'Si el piso está verificado, verás también las notas de nuestro equipo.',
          ],
          targetSelector: '[data-tour="listing-description-btn"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3800,
        },
        {
          id: 'anuncio-agendar',
          tourId: 'anuncio',
          badge: '',
          title: 'Botón Agendar visita → Agenda',
          summary:
            'Cuando acuerdes una cita con el propietario, guarda aquí el día y la hora para que no se te pase y aparezca en tu calendario.',
          howTo: isLockedBuyer
            ? `Si aparece capado, para descaparlo debes ${unlockActionText}.`
            : 'Añade fecha, hora y notas; se sincroniza al instante con Mi agenda.',
          bullets: [
            'Evitas solapar dos visitas a la misma hora.',
            'Puedes marcarla como pendiente, confirmada o realizada.',
          ],
          targetSelector: '[data-tour="listing-schedule-btn"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3800,
        },
        {
          id: 'anuncio-fotos',
          tourId: 'anuncio',
          badge: '',
          title: 'Botón Ver fotos reales del anuncio original',
          summary:
            'La imagen dibujada que ves en la tarjeta es orientativa. Al entrar en el anuncio original podrás comprobar si tiene fotos o no y cómo es el inmueble con las imágenes subidas directamente por el propietario.',
          howTo: isLockedBuyer
            ? `Si está bloqueado, para descaparlo solo necesitas ${unlockActionText}.`
            : 'Toca «VER FOTOS REALES DEL ANUNCIO ORIGINAL» para abrirlo en una pestaña nueva.',
          bullets: [
            'Así ves las fotos reales que subió el dueño directamente.',
            'También compruebas al instante si el anuncio sigue publicado.',
          ],
          targetSelector: '[data-tour="listing-photo-btn"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'left-gutter',
          autoPlayMs: 4200,
        },
        {
          id: 'anuncio-verificado',
          tourId: 'anuncio',
          badge: '',
          title: 'Etiqueta VERIFICADO',
          summary:
            'El sello verde confirma que nuestro equipo de verificadores ha comprobado el anuncio manualmente (contacto, disponibilidad y si es particular).',
          howTo: 'Prioriza los pisos con esta etiqueta para ahorrar tiempo y evitar anuncios caducados.',
          bullets: [
            'Puedes filtrar solo verificados desde Filtros → ANUNCIO VERIFICADO.',
            'Al estar verificado, además puedes abrir su informe detallado.',
          ],
          targetSelector: '[data-tour="listing-verified-badge"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3700,
        },
        {
          id: 'anuncio-informe',
          tourId: 'anuncio',
          badge: '',
          title: hasFullReportAccess
            ? 'Botón Ver informe de verificación'
            : 'Botón Ver informe (Premium)',
          summary: hasFullReportAccess
            ? 'Abre el informe completo con capturas del anuncio, prueba de WhatsApp, observaciones y fecha exacta de comprobación.'
            : `En anuncios verificados, este botón guarda las capturas e informe completo. Para descaparlo, desbloquea este contacto (${pSingle}) o activa un pase desde ${p1d}.`,
          howTo: hasFullReportAccess
            ? 'Pulsa «Ver informe» cuando aparezca en la tarjeta.'
            : 'Con un pase activo ves todos los informes sin límite.',
          bullets: [
            'Muestra fecha, hora, si responde por WhatsApp y notas del verificador.',
            'Te permite saber cómo está el piso antes de llamar.',
          ],
          targetSelector: '[data-tour="listing-report-btn"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3800,
        },
        {
          id: 'anuncio-propietario-nombre',
          tourId: 'anuncio',
          badge: '',
          title: 'Nombre del propietario/a',
          summary:
            'Si el propietario lo indica en su anuncio, verás su nombre aquí junto al icono correspondiente y el aviso si repite varios anuncios con el mismo teléfono.',
          howTo: 'Así puedes dirigirte a él o ella por su nombre desde el primer mensaje.',
          bullets: [
            'Si detectamos varios pisos del mismo número, verás el contador.',
          ],
          targetSelector: '[data-tour="listing-owner-name"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3500,
        },
        {
          id: 'anuncio-telefono',
          tourId: 'anuncio',
          badge: '',
          title: 'Teléfono del propietario',
          summary: hasFullReportAccess
            ? 'Aquí ves el teléfono real completo listo para llamar al propietario directamente.'
            : 'El teléfono aparece capado con «X» para proteger los datos reales de particulares en cuentas sin acceso activo.',
          howTo: hasFullReportAccess
            ? 'Toca el número para iniciar la llamada desde tu móvil.'
            : `Para descaparlo, ${unlockActionText}.`,
          bullets: [
            'Una vez desbloqueado, el teléfono queda visible para ti sin caducar en ese contacto.',
            'Con un pase de días ves TODOS los teléfonos de todo el portal.',
          ],
          targetSelector: '[data-tour="listing-owner-phone"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3900,
        },
        {
          id: 'anuncio-contactar',
          tourId: 'anuncio',
          badge: '',
          title: 'Botón CONTACTAR',
          summary:
            'Abre el anuncio original para que puedas llamar o enviar un mensaje desde la publicación oficial del propietario.',
          howTo: isLockedBuyer
            ? `Si está capado, para descaparlo solo necesitas ${unlockActionText}.`
            : 'Púlsalo cuando quieras acceder directamente al anuncio original.',
          bullets: [
            'Al volver puedes marcar la casilla «Ya he contactado» para no repetir.',
          ],
          targetSelector: '[data-tour="listing-contact-btn"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3600,
        },
        {
          id: 'anuncio-chatear',
          tourId: 'anuncio',
          badge: '',
          title: 'Botón CHATEAR (WhatsApp)',
          summary: showCredits
            ? `Lanza WhatsApp directo al propietario con un mensaje de presentación listo para enviar. Saldo actual: ${credits} ${credits === 1 ? 'crédito' : 'créditos'}.`
            : 'Lanza WhatsApp directo con el propietario y un mensaje de presentación listo para enviar en segundos.',
          howTo: isLockedBuyer
            ? `Si está capado, para descaparlo solo tienes que ${unlockActionText}.`
            : 'Personaliza el mensaje si quieres y envíalo al instante.',
          bullets: [
            'Los mensajes que envías se contabilizan en el cuadro de mensajes de la derecha.',
          ],
          targetSelector: '[data-tour="listing-chat-btn"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3700,
        },
        {
          id: 'anuncio-check-contactado',
          tourId: 'anuncio',
          badge: '',
          title: 'Check: Ya he contactado → Fondo NEGRO',
          summary:
            'Cuando ya has llamado o escrito al propietario, marca esta casilla para llevar tu control.',
          howTo: 'Al marcarlo, el fondo de todo el anuncio se pone en NEGRO para destacarlo claramente en el listado.',
          bullets: [
            'Se guarda en tu lista privada Mi cuenta → Contactados.',
            'Puedes ocultarlos cuando quieras desde Filtros.',
          ],
          targetSelector: '[data-tour="listing-check-contacted"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3500,
        },
        {
          id: 'anuncio-check-no-contesta',
          tourId: 'anuncio',
          badge: '',
          title: 'Check: No contesta → Fondo AMARILLO',
          summary:
            'Úsalo cuando has llamado o escrito y todavía no te han respondido.',
          howTo: 'Al marcarlo, el fondo del anuncio cambia a AMARILLO para que recuerdes reintentarlo.',
          bullets: [
            'Se guarda en Mi cuenta → No contesta.',
            'También puedes ocultarlos temporalmente desde Filtros.',
          ],
          targetSelector: '[data-tour="listing-check-no-answer"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3400,
        },
        {
          id: 'anuncio-check-descartar',
          tourId: 'anuncio',
          badge: '',
          title: 'Check: Descartar → Fondo GRIS OSCURO',
          summary:
            'Marca esta casilla si el piso no encaja con lo que buscas (ubicación, precio o condiciones).',
          howTo: 'Al marcarlo, el fondo de la tarjeta se pone en GRIS OSCURO.',
          bullets: [
            'Se guarda en Mi cuenta → Descartados.',
            'Oculta los descartados en Filtros para limpiar tu búsqueda.',
          ],
          targetSelector: '[data-tour="listing-check-discarded"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3400,
        },
        {
          id: 'anuncio-check-no-disponible',
          tourId: 'anuncio',
          badge: '',
          title: 'Check: No disponible → Fondo MORADO',
          summary:
            'Úsalo cuando el propietario te dice que ya no está disponible o está reservado temporalmente.',
          howTo: 'Al marcarlo, el fondo del anuncio cambia a MORADO.',
          bullets: [
            'Se guarda en Mi cuenta → No disponibles.',
            'Puedes ocultarlos desde Filtros para ver solo viviendas libres.',
          ],
          targetSelector: '[data-tour="listing-check-unavailable"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3400,
        },
        {
          id: 'anuncio-check-me-rechaza',
          tourId: 'anuncio',
          badge: '',
          title: 'Check: Me rechaza → Fondo ROJO',
          summary:
            'Marca este estado si el propietario no acepta tu perfil o condiciones (ej. mascotas, estancia, contrato).',
          howTo: 'Al marcarlo, el fondo de la tarjeta se pone en ROJO para que lo veas al instante.',
          bullets: [
            'Se archiva en Mi cuenta → Me rechaza.',
            'Puedes ocultarlo en Filtros para no volver a llamarle.',
          ],
          targetSelector: '[data-tour="listing-check-rejected"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3400,
        },
        {
          id: 'anuncio-check-alquilado',
          tourId: 'anuncio',
          badge: '',
          title: 'Check: Alquilado → Se oculta del listado',
          summary:
            'Cuando el propietario te confirma que ya está alquilado, márcalo aquí para sacarlo de tu vista.',
          howTo: 'El anuncio se oculta automáticamente del listado principal y pasa a Mi cuenta → Alquilados.',
          bullets: [
            'Así no pierdes tiempo con pisos que ya se han cerrado.',
            'Si te equivocas, puedes recuperarlo desde Mi cuenta → Alquilados.',
          ],
          targetSelector: '[data-tour="listing-check-rented"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3600,
        },
        ...(role === 'premium' || role === 'admin'
          ? [
              {
                id: 'anuncio-guia-anti-estafa',
                tourId: 'anuncio' as TourId,
                badge: '',
                title: 'Guía Premium: Alquilar sin que te estafen',
                summary:
                  'Exclusiva para usuarios Premium. Detecta en segundos anuncios falsos, reservas trampa y cobros adelantados antes de enviar un euro.',
                howTo:
                  'Púlsala para ver señales rojas, mensajes listos para copiar y descargarla con el logo de RastreaPisos.',
                bullets: [
                  'Incluye checklist interactivo guardado en tu navegador.',
                  'Puedes descargarla o guardarla en PDF con marca de agua de RastreaPisos.',
                ],
                targetSelector: '[data-tour="listing-guide-anti-estafa"]',
                ensureView: 'buscar' as AppView,
                openMobileFilters: false,
                ensureCartOpen: false,
                scrollAlign: 'center' as const,
                preferPlacement: 'left-gutter' as const,
                autoPlayMs: 4000,
              },
              {
                id: 'anuncio-guia-documentos',
                tourId: 'anuncio' as TourId,
                badge: '',
                title: 'Guía Premium: Documentos que pide el propietario',
                summary:
                  'Exclusiva para usuarios Premium. Te enseña a preparar tu Carpeta de Inquilino en PDF según seas trabajador, autónomo, estudiante o extranjero.',
                howTo:
                  'Incluye trucos para proteger tu DNI con marca de agua y un botón para descargarla o imprimirla en PDF.',
                bullets: [
                  'Adelántate al resto de candidatos enviando todo en un solo archivo.',
                ],
                targetSelector: '[data-tour="listing-guide-documentos"]',
                ensureView: 'buscar' as AppView,
                openMobileFilters: false,
                ensureCartOpen: false,
                scrollAlign: 'center' as const,
                preferPlacement: 'left-gutter' as const,
                autoPlayMs: 4000,
              },
              {
                id: 'anuncio-guia-encontrar-habitacion',
                tourId: 'anuncio' as TourId,
                badge: '',
                title: 'Guía Premium: Encontrar habitación ¡sin morir en el intento!',
                summary:
                  'Exclusiva para usuarios Premium. Plan práctico en 4 pasos para conseguir visitas rápido incluso en zonas con mucha demanda.',
                howTo:
                  'Abre la guía para copiar plantillas de primer mensaje y seguimiento tras 24 horas o descargarla con el logo de RastreaPisos.',
                bullets: [
                  'Te explica cómo destacar desde el primer WhatsApp y evitar errores típicos.',
                ],
                targetSelector: '[data-tour="listing-guide-encontrar-habitacion"]',
                ensureView: 'buscar' as AppView,
                openMobileFilters: false,
                ensureCartOpen: false,
                scrollAlign: 'center' as const,
                preferPlacement: 'left-gutter' as const,
                autoPlayMs: 4000,
              },
              {
                id: 'anuncio-guia-motivos-rechazo',
                tourId: 'anuncio' as TourId,
                badge: '',
                title: 'Guía Premium: Por qué no alquilan y soluciones',
                summary:
                  'Exclusiva para usuarios Premium. Muestra los miedos reales de los propietarios particulares y la solución exacta para cada objeción.',
                howTo:
                  'Incluye comparativa «Problema → Solución», frase lista para responder y descarga directa con el logo de RastreaPisos.',
                bullets: [
                  'Convierte dudas sobre contrato o estancia en confianza inmediata.',
                ],
                targetSelector: '[data-tour="listing-guide-motivos-rechazo"]',
                ensureView: 'buscar' as AppView,
                openMobileFilters: false,
                ensureCartOpen: false,
                scrollAlign: 'center' as const,
                preferPlacement: 'left-gutter' as const,
                autoPlayMs: 4000,
              },
              {
                id: 'anuncio-guia-cuanto-ganar',
                tourId: 'anuncio' as TourId,
                badge: '',
                title: 'Guía Premium: ¿Cuánto tienes que ganar?',
                summary:
                  'Exclusiva para usuarios Premium. Incluye calculadora rápida de solvencia (35 % y 40 %), tabla por precio y soluciones si vas justo.',
                howTo:
                  'Introduce el alquiler y tus ingresos netos (o la suma de pareja/compañeros) para saber al instante si pasas el filtro del seguro o propietario.',
                bullets: [
                  'Incluye el truco de las 14 pagas prorrateadas y mensajes para ofrecer aval.',
                ],
                targetSelector: '[data-tour="listing-guide-cuanto-ganar"]',
                ensureView: 'buscar' as AppView,
                openMobileFilters: false,
                ensureCartOpen: false,
                scrollAlign: 'center' as const,
                preferPlacement: 'left-gutter' as const,
                autoPlayMs: 4200,
              },
            ]
          : []),
        {
          id: 'anuncio-cuadrado-mensajes',
          tourId: 'anuncio',
          badge: '',
          title: 'Cuadrado de mensajes enviados (0)',
          summary:
            'Al principio aparece en 0 porque todavía NO tienes ningún mensaje enviado en este anuncio. Desde aquí podrás elegir los mejores mensajes preparados para chatear con el propietario/a directamente.',
          howTo: 'Toca este cuadro para ver y escoger plantillas recomendadas (TOP 1, 2, 3) y lanzarlas directo a WhatsApp.',
          bullets: [
            'Te ahorra pensar qué escribir y mejora la respuesta del propietario.',
            'Cada mensaje que envías queda registrado en este contador.',
          ],
          targetSelector: '[data-tour="listing-messages-box"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'left-gutter',
          autoPlayMs: 4200,
        },
      ];

      if (isLockedBuyer || role === 'admin') {
        steps.push(
          {
            id: 'anuncio-desbloqueo',
            tourId: 'anuncio',
            badge: '',
            title:
              role === 'admin'
                ? `Botón «Este contacto · ${pSingle}» (vista cliente)`
                : showFreeGift
                ? `1er contacto GRATIS · luego ${pSingle} o pase`
                : `Botón «Este contacto · ${pSingle}»`,
            summary: showFreeGift
              ? `¡Te regalamos tu primer contacto GRATIS! Pulsa «Desbloquear mi 1er contacto GRATIS» para comprobar un teléfono real. Después podrás abrir otros por ${pSingle}, aunque te sale mucho más a cuenta pasar al desplegable de demás planes.`
              : `Te permite comprar y desbloquear únicamente este contacto por ${pSingle} (pago único). Si vas a contactar varios pisos, te recomendamos pasar al siguiente botón desplegable con los demás planes porque te sale mucho más a cuenta.`,
            howTo: `Pases disponibles: 1 día (${p1d}), 7 días (${p7d}), 15 días (${p15d}), 30 días (${p30d}) y 60 días (${p60d}).`,
            bullets: [
              showFreeGift
                ? 'Tu contacto de bienvenida se guarda para siempre en tu cuenta.'
                : 'Al pulsar se añade al carrito con IVA incluido y factura automática.',
              'En el siguiente paso desplegamos el menú de planes para que compares ahorro.',
            ],
            targetSelector: showFreeGift
              ? '[data-tour="listing-buy-bar"]'
              : '[data-tour="listing-buy-single-btn"]',
            ensureView: 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 4400,
          },
          {
            id: 'anuncio-ofertas-desplegable',
            tourId: 'anuncio',
            badge: '',
            title: `Botón «Desde ${p1d} · Ver ofertas» (¡más a cuenta!)`,
            summary: `Hemos abierto el desplegable de planes para que veas todas las opciones: por muy poco más que ${pSingle} tienes acceso ILIMITADO a TODOS los teléfonos, descripciones, fotos e informes sin renovaciones.`,
            howTo: `Elige entre 1 día (${p1d}), 7 días (${p7d}), 15 días (${p15d}), 30 días (${p30d}) o 60 días (${p60d}, mejor valor).`,
            bullets: [
              'Pago único sin suscripciones ni cobros sorpresa al terminar.',
              'Sale mucho más rentable en cuanto necesitas ver más de 3 pisos.',
            ],
            targetSelector: '[data-tour="listing-offers-panel"]',
            ensureView: 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            autoExpandOffers: true,
            scrollAlign: 'center',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 4600,
          }
        );
      }

      return renumberBadges(steps, 'Anuncios');
    }

    case 'agenda':
      return renumberBadges(
        [
          {
            id: 'agenda-nueva',
            tourId: 'agenda',
            badge: '',
            title: 'Tu botón Nueva visita',
            summary:
              'Desde aquí creas una visita manualmente aunque no venga de una tarjeta del listado.',
            howTo: 'Pulsa «Nueva visita» para elegir día, hora, dirección y notas.',
            bullets: [
              'También puedes agendar directo desde cada anuncio.',
              'Las citas quedan ordenadas por fecha y hora.',
            ],
            targetSelector: '[data-tour="visits-new-btn"]',
            ensureView: 'visitas',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3600,
          },
          {
            id: 'agenda-calendario',
            tourId: 'agenda',
            badge: '',
            title: 'Calendario mensual de visitas',
            summary:
              'Ve de un vistazo todas tus visitas del mes, cambia de estado (pendiente, confirmada, realizada) y añádelas a Google Calendar o descarga .ics.',
            howTo: 'Pulsa cualquier día marcado para revisar sus citas.',
            bullets: [
              'Te avisamos si dos visitas coinciden en horario.',
              isPartner
                ? 'Ideal para organizar tu jornada y citas.'
                : 'Ahora pasamos a ver la Tienda virtual.',
            ],
            targetSelector: '[data-tour="visits-calendar-grid"]',
            ensureView: 'visitas',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 4000,
          },
        ],
        'Agenda'
      );

    case 'tienda': {
      const storeSteps: GuidedTourStep[] = [
        {
          id: 'tienda-portada',
          tourId: 'tienda',
          badge: '',
          title: 'Tienda virtual · Pago único',
          summary: showCredits
            ? `Compra un contacto suelto (${pSingle}), bonos de créditos sin suscripción mensual o un pase de acceso ilimitado.`
            : `Compra un contacto suelto (${pSingle}) o activa un pase de acceso ilimitado sin suscripción ni renovaciones automáticas.`,
          howTo: 'Todos los precios incluyen IVA y emiten factura al instante.',
          bullets: [
            'Sin permanencia ni cobros sorpresa.',
            'Acceso inmediato al confirmar el pago.',
          ],
          targetSelector: '[data-tour="store-credits-banner"]',
          ensureView: 'tienda',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'start',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3600,
        },
        {
          id: 'tienda-packs-verificados',
          tourId: 'tienda',
          badge: '',
          title: 'Packs de anuncios verificados del día',
          summary:
            'Si hoy hay anuncios verificados disponibles por provincia, aquí aparecen en packs listos para añadir al carrito.',
          howTo: 'Te llevas anuncios recién comprobados por nuestro equipo.',
          bullets: [
            'Solo aparece cuando hay verificaciones activas en la jornada.',
          ],
          targetSelector: '[data-tour="store-verified-packs"]',
          ensureView: 'tienda',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3600,
        },
      ];

      if (showCredits) {
        storeSteps.push(
          {
            id: 'tienda-pack-5',
            tourId: 'tienda',
            badge: '',
            title: 'Bono de 5 créditos',
            summary:
              'Pack de 5 desbloqueos individuales sin fecha de caducidad ni suscripción.',
            howTo: 'Pulsa «Añadir al carrito» si solo quieres abrir 5 contactos concretos.',
            bullets: ['Cada crédito abre un teléfono, descripción, fotos e informe.'],
            targetSelector: '[data-tour="store-product-pack_5"]',
            ensureView: 'tienda',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3400,
          },
          {
            id: 'tienda-pack-15',
            tourId: 'tienda',
            badge: '',
            title: 'Bono de 15 créditos',
            summary:
              'Pack ahorro de 15 desbloqueos individuales para usar a tu ritmo.',
            howTo: 'Pulsa «Añadir al carrito» para sumarlo a tu pedido.',
            bullets: ['Ideal si buscas sin prisa y prefieres gastar crédito a crédito.'],
            targetSelector: '[data-tour="store-product-pack_15"]',
            ensureView: 'tienda',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3400,
          }
        );
      }

      storeSteps.push(
        {
          id: 'tienda-pase-1d',
          tourId: 'tienda',
          badge: '',
          title: `Pase 1 día · ${p1d}`,
          summary: `Acceso ilimitado durante 24 horas a todos los teléfonos, descripciones, fotos e informes por ${p1d}.`,
          howTo: 'Perfecto para hacer una búsqueda intensiva hoy mismo y llamar a todo lo que te encaje.',
          bullets: ['Pago único sin renovación automática.'],
          targetSelector: '[data-tour="store-product-access_1d"]',
          ensureView: 'tienda',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3400,
        },
        {
          id: 'tienda-pase-7d',
          tourId: 'tienda',
          badge: '',
          title: `Pase 7 días · ${p7d}`,
          summary: `Una semana completa de acceso ilimitado a todos los anuncios de particulares por ${p7d}.`,
          howTo: 'Muy recomendable si quieres seguir las novedades de toda la semana.',
          bullets: ['Sale mucho más a cuenta que pagar contactos sueltos.'],
          targetSelector: '[data-tour="store-product-access_7d"]',
          ensureView: 'tienda',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3400,
        },
        {
          id: 'tienda-pase-15d',
          tourId: 'tienda',
          badge: '',
          title: `Pase 15 días · ${p15d}`,
          summary: `Dos semanas completas de acceso total por ${p15d} para buscar piso con margen y sin prisas.`,
          howTo: 'Pulsa «Añadir al carrito» para elegir este pase.',
          bullets: ['Incluye teléfonos, informes de verificación y agenda de visitas.'],
          targetSelector: '[data-tour="store-product-access_15d"]',
          ensureView: 'tienda',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3400,
        },
        {
          id: 'tienda-pase-30d',
          tourId: 'tienda',
          badge: '',
          title: `Pase 30 días · ${p30d}`,
          summary: `Un mes entero de acceso ilimitado por ${p30d}, pago único y sin permanencia.`,
          howTo: 'Una de las opciones preferidas para mudanzas con fecha abierta.',
          bullets: ['Sin suscripciones: al pasar los 30 días no se vuelve a cobrar nada.'],
          targetSelector: '[data-tour="store-product-access_30d"]',
          ensureView: 'tienda',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3400,
        },
        {
          id: 'tienda-pase-60d',
          tourId: 'tienda',
          badge: '',
          title: `Pase 60 días · ${p60d} (mejor valor)`,
          summary: `Dos meses completos de acceso total por solo ${p60d}: la mejor relación duración-precio de toda la tienda.`,
          howTo: 'Pulsa «Añadir al carrito» si quieres buscar piso con total tranquilidad.',
          bullets: ['Equivale a céntimos al día y sin ningún cobro recurrente.'],
          targetSelector: '[data-tour="store-product-access_60d"]',
          ensureView: 'tienda',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3600,
        },
        {
          id: 'tienda-visitas-concierge',
          tourId: 'tienda',
          badge: '',
          title: `Servicio «Te ponemos visitas» · ${pConcierge}`,
          summary: `Nuestro equipo llama por ti a los propietarios y coordina las visitas según tus horarios y preferencias.`,
          howTo: 'Ideal si no tienes tiempo para llamar uno a uno.',
          bullets: ['Las citas confirmadas se van añadiendo a tu agenda.'],
          targetSelector: '[data-tour="store-product-visit_concierge"]',
          ensureView: 'tienda',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3600,
        },
        {
          id: 'tienda-visita-cita',
          tourId: 'tienda',
          badge: '',
          title: `Por cita concertada · ${pPerAppointment}/cita`,
          summary: `Paga únicamente ${pPerAppointment} por cada visita real que te confirmemos con un propietario.`,
          howTo: 'Pulsa «Añadir al carrito» si prefieres pagar solo por cita cerrada.',
          bullets: ['Transparencia total y seguimiento en Mi agenda.'],
          targetSelector: '[data-tour="store-product-visit_per_appointment"]',
          ensureView: 'tienda',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3600,
        },
        {
          id: 'tienda-individuales',
          tourId: 'tienda',
          badge: '',
          title: `Anuncios individuales a la carta (${pSingle})`,
          summary:
            'Aquí ves anuncios sueltos listos para añadir al carrito si solo te interesa desbloquear una vivienda concreta.',
          howTo: 'Recuerda: en cuanto quieras ver varios pisos, un pase por días te sale más barato.',
          bullets: ['Cada compra suelta desbloquea ese contacto para siempre en tu cuenta.'],
          targetSelector: '[data-tour="store-individual-section"]',
          ensureView: 'tienda',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3600,
        },
        {
          id: 'tienda-diferido',
          tourId: 'tienda',
          badge: '',
          title: 'Servicio en diferido (búsqueda a medida)',
          summary:
            'Si buscas que nos encarguemos de todo de principio a fin, aquí tienes la información del servicio en diferido (1 mensualidad).',
          howTo: 'Contacta con nuestro equipo si prefieres un acompañamiento personalizado.',
          bullets: ['Solo para quienes quieren delegar la búsqueda completa.'],
          targetSelector: '[data-tour="store-deferred-info"]',
          ensureView: 'tienda',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3600,
        },
        {
          id: 'tienda-seguridad',
          tourId: 'tienda',
          badge: '',
          title: 'Seguridad y pasarela de pago',
          summary:
            'Información legal, IVA incluido y confirmación de que nunca almacenamos los datos de tu tarjeta en nuestros servidores.',
          howTo: 'Todos los pedidos generan factura automática descargable en Mi cuenta.',
          bullets: ['Pago único seguro con Tarjeta, PayPal o Bizum.'],
          targetSelector: '[data-tour="store-gateway-info"]',
          ensureView: 'tienda',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3400,
        },
        {
          id: 'tienda-ver-carrito',
          tourId: 'tienda',
          badge: '',
          title: 'Botón Ver carrito',
          summary:
            'Cuando tengas lo que necesitas, abre tu carrito para revisar el total con IVA y pasar a la guía de pago.',
          howTo: 'Pulsa «Ver carrito» o «Siguiente» para abrir el minirecorrido de Carrito.',
          bullets: ['Puedes añadir, cambiar cantidad o quitar artículos antes de pagar.'],
          targetSelector: '[data-tour="store-open-cart"]',
          ensureView: 'tienda',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3500,
        }
      );

      return renumberBadges(storeSteps, 'Tienda');
    }

    case 'carrito':
      return renumberBadges(
        [
          {
            id: 'carrito-items',
            tourId: 'carrito',
            badge: '',
            title: 'Tus artículos en el carrito',
            summary:
              'Aquí ves todo lo que has añadido: contactos sueltos, pases o servicios. Puedes cambiar cantidades o quitar lo que no necesites.',
            howTo: 'Usa + / − o el icono de papelera para ajustar tu pedido.',
            bullets: [
              'El carrito se guarda automáticamente en tu cuenta.',
              'Si está vacío, un botón te lleva directo a la Tienda.',
            ],
            targetSelector: '[data-tour="cart-items-area"]',
            ensureView: 'tienda',
            openMobileFilters: false,
            ensureCartOpen: true,
            scrollAlign: 'start',
            preferPlacement: 'left',
            autoPlayMs: 3800,
          },
          {
            id: 'carrito-resumen',
            tourId: 'carrito',
            badge: '',
            title: 'Resumen con IVA y paso a pago',
            summary:
              'Aquí se muestra la base imponible, el IVA y el total final. Al pulsar «Finalizar compra» se abre la pasarela de pago.',
            howTo: 'En el siguiente paso te enseñamos cómo pagar con Tarjeta, PayPal o Bizum.',
            bullets: ['Tras pagar, tu factura aparece al momento en Mi cuenta → Facturas.'],
            targetSelector: '[data-tour="cart-summary-area"]',
            ensureView: 'tienda',
            openMobileFilters: false,
            ensureCartOpen: true,
            scrollAlign: 'end',
            preferPlacement: 'left',
            autoPlayMs: 3900,
          },
        ],
        'Carrito'
      );

    case 'pago':
      return renumberBadges(
        [
          {
            id: 'pago-metodos',
            tourId: 'pago',
            badge: '',
            title: 'Elige tu método de pago',
            summary:
              'En la pasarela puedes elegir entre Tarjeta (Stripe Checkout cuando está activo), PayPal o Bizum.',
            howTo: 'Toca el botón de tu método preferido.',
            bullets: [
              'Pago único: no hay renovaciones automáticas.',
              'Tus datos de tarjeta nunca se guardan en nuestros servidores.',
            ],
            targetSelector: '[data-tour="checkout-methods"]',
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3800,
          },
          {
            id: 'pago-tarjeta',
            tourId: 'pago',
            badge: '',
            title: 'Cómo pagar con Tarjeta',
            summary:
              opts.stripeMode === 'live'
                ? 'Tu pago con tarjeta se realiza en la pasarela oficial y segura de Stripe (Visa, Mastercard, Apple Pay y Google Pay). Pulsa «Abrir pasarela segura de Stripe» para pagar en una pestaña oficial.'
                : opts.stripeMode === 'test'
                ? 'Stripe está conectado en modo pruebas (sk_test_). Pulsa «Abrir pasarela segura de Stripe» para probar el flujo completo sin cobros reales.'
                : 'Si Stripe está conectado, te abre su pantalla segura (Visa, Mastercard, Apple Pay, Google Pay). En modo prueba local puedes usar 4242 4242 4242 4242 con cualquier fecha futura y CVC.',
            howTo:
              opts.stripeMode === 'live' || opts.stripeMode === 'test'
                ? 'Tus datos bancarios se introducen únicamente en checkout.stripe.com y nunca pasan por nuestro servidor.'
                : 'Rellena titular, número, caducidad (MM/AA) y CVC si ves el formulario.',
            bullets: [
              opts.stripeMode === 'live'
                ? 'Pago real de cobro único, sin renovaciones automáticas.'
                : 'En modo prueba no se realiza ningún cobro real.',
              'Al confirmar, se activa tu contacto o pase al instante.',
            ],
            targetSelector: '[data-tour="checkout-card-section"]',
            scrollAlign: 'center',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 4400,
          },
          {
            id: 'pago-factura',
            tourId: 'pago',
            badge: '',
            title: 'Datos para tu factura',
            summary:
              'Indica tu nombre completo y, si la necesitas fiscalmente, tu DNI/NIF/CIF, teléfono y dirección.',
            howTo: 'Si ya los guardaste en Mi cuenta → Perfil, se rellenan solos.',
            bullets: ['Cada compra incluye desglose de base imponible e IVA.'],
            targetSelector: '[data-tour="checkout-billing"]',
            scrollAlign: 'center',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3800,
          },
          {
            id: 'pago-confirmar',
            tourId: 'pago',
            badge: '',
            title: 'Confirmar y recibir tu factura',
            summary:
              'Pulsa «Pagar ahora» (o «Continuar con Stripe») para completar el pedido. Recibirás acceso inmediato y tu factura lista en Mi cuenta → Facturas.',
            howTo: 'En el siguiente paso recorremos cada sección de Mi cuenta.',
            bullets: [
              'Puedes descargar tu factura en HTML o exportar CSV.',
              'Si compraste un pase, verás el contador de tiempo en la barra superior.',
            ],
            targetSelector: '[data-tour="checkout-submit"]',
            scrollAlign: 'end',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 4000,
          },
        ],
        'Pago'
      );

    case 'cuenta': {
      const billingLabel = isPartner ? 'Cobros' : 'Facturas';
      return renumberBadges(
        [
          {
            id: 'cuenta-menu',
            tourId: 'cuenta',
            badge: '',
            title: 'Menú de Mi cuenta',
            summary: `Desde aquí entras a Perfil, ${billingLabel}, Visitas/Agenda, tus listas privadas de seguimiento y Contactar.`,
            howTo: 'Todo lo que marcas en los anuncios se guarda en privado para ti.',
            bullets: [
              'Solo tú ves tus listas y notas personales.',
              'Tus datos se guardan en la nube al iniciar sesión con Google.',
            ],
            targetSelector: '[data-tour="header-account-menu"]',
            ensureView: 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3800,
          },
          {
            id: 'cuenta-perfil',
            tourId: 'cuenta',
            badge: '',
            title: 'Sección Perfil y copias',
            summary:
              'En «Perfil» actualizas tus datos de facturación y puedes guardar o restaurar copias de seguridad de tus listas.',
            howTo: opts.isAuthenticated
              ? 'Revisa que tu nombre, teléfono y correo estén al día.'
              : 'Inicia sesión con Google para activar tu perfil y guardado en la nube.',
            bullets: [
              'Tus datos de facturación se rellenan solos al comprar.',
              'Incluye enlace de copias en Google Drive.',
            ],
            targetSelector: 'main',
            ensureView: opts.isAuthenticated ? 'perfil' : 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3800,
          },
          {
            id: 'cuenta-facturas',
            tourId: 'cuenta',
            badge: '',
            title: isPartner ? 'Sección Cobros y comisiones' : 'Sección Facturas y descargas',
            summary: isPartner
              ? 'En «Cobros» revisas el estado de tus comisiones y pagos generados por tu actividad.'
              : 'En «Facturas» tienes el historial completo de tus compras, puedes ver cada factura detallada, imprimirla o descargarla en HTML/CSV.',
            howTo: opts.isAuthenticated
              ? isPartner
                ? 'Cada liquidación queda reflejada aquí con su importe y fecha.'
                : 'Cada pago queda reflejado aquí con base imponible, IVA y total.'
              : `Cuando entres con tu cuenta, tus ${billingLabel.toLowerCase()} aparecerán aquí automáticamente.`,
            bullets: [
              isPartner
                ? 'Seguimiento transparente de tu trabajo.'
                : 'Descarga individual o exportación CSV.',
              'Todo sincronizado con tu cuenta.',
            ],
            targetSelector: 'main',
            ensureView: opts.isAuthenticated ? 'facturas' : 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 4000,
          },
          {
            id: 'cuenta-listas',
            tourId: 'cuenta',
            badge: '',
            title: 'Listas privadas de seguimiento',
            summary:
              'Todas tus marcas quedan ordenadas en secciones: Favoritos, Contactados, No contesta, Descartados, No disponibles, Me rechaza y Alquilados.',
            howTo: 'Pulsa cualquier lista desde el menú de Mi cuenta para retomar tus pisos.',
            bullets: [
              'Desde «Alquilados» recuperas anuncios ocultos del listado principal.',
              'Ahorra tiempo sabiendo a quién llamaste ya.',
            ],
            targetSelector: 'main',
            ensureView: opts.isAuthenticated ? 'favoritos' : 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3900,
          },
          {
            id: 'cuenta-contactar',
            tourId: 'cuenta',
            badge: '',
            title: 'Sección Contactar y soporte',
            summary:
              '¿Tienes una duda con un anuncio, un pago o una factura? Escríbenos desde «Contactar» indicando la referencia RP si aplica.',
            howTo: 'El mensaje queda registrado en tu historial de soporte.',
            bullets: [
              'Respuesta directa del equipo de RastreaPisos.',
              role === 'admin' || isPartner
                ? 'Siguiente: herramientas de tu rol.'
                : '¡Has completado todo el recorrido de RastreaPisos!',
            ],
            targetSelector: 'main',
            ensureView: opts.isAuthenticated ? 'contactar' : 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3800,
          },
        ],
        'Mi cuenta'
      );
    }

    case 'verificador':
      return renumberBadges(
        [
          {
            id: 'verificador-acceso',
            tourId: 'verificador',
            badge: '',
            title: 'Panel de Verificador',
            summary:
              'Desde aquí gestionas tu jornada, verificas anuncios pendientes y auditas el contacto real con los propietarios.',
            howTo: 'Pulsa «Verificador» en la barra superior para entrar al panel.',
            bullets: [
              'Registra fecha, hora y estado de respuesta del propietario.',
              'Ideal para trabajar también junto con Mi agenda y Cobros.',
            ],
            targetSelector: '[data-tour="verifier-nav"]',
            ensureView: opts.canAccessVerifier ? 'verificador' : 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            actionLabel: 'Abrir Verificador',
            actionView: 'verificador',
            autoPlayMs: 3900,
          },
          {
            id: 'verificador-pruebas',
            tourId: 'verificador',
            badge: '',
            title: 'Capturas de prueba y observaciones',
            summary:
              'Sube las capturas del anuncio y del WhatsApp, marca si responde y añade observaciones con los botones rápidos.',
            howTo: 'Usa las plantillas rápidas para fecha de visita, estudiante/trabajador y autónomos.',
            bullets: [
              'Todo se guarda en la nube y en copia local automática.',
              'Las observaciones se publican en el anuncio y en el informe.',
            ],
            targetSelector: 'main',
            ensureView: opts.canAccessVerifier ? 'verificador' : 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 4100,
          },
        ],
        'Verificador'
      );

    case 'crm':
      return renumberBadges(
        [
          {
            id: 'crm-principal',
            tourId: 'crm',
            badge: '',
            title: role === 'admin' ? 'CRM Admin · Control total' : 'CRM Red Comercial',
            summary:
              role === 'admin'
                ? 'Gestiona la jerarquía Central → Distribuidores → Afiliados → Clientes, los Verificadores, sus altas y la actividad de cada cuenta.'
                : 'Desde tu CRM gestionas tus altas, el seguimiento de tus clientes y las comisiones que te corresponden.',
            howTo:
              role === 'admin'
                ? 'Abre «CRM Admin» desde el menú de Mi cuenta para ver Listado, Árbol y Verificadores.'
                : 'Abre tu CRM desde el menú de Mi cuenta.',
            bullets:
              role === 'admin'
                ? [
                    'Puedes probar la vista de cualquier rol o cliente en tiempo real.',
                    'Los cambios se sincronizan al instante en Firestore.',
                  ]
                : [
                    'Sigue el estado de cada cliente que das de alta.',
                    'Consulta tus liquidaciones en Mi cuenta → Cobros.',
                  ],
            targetSelector: 'main',
            ensureView: opts.canAccessCrm ? 'crm' : 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 4100,
          },
          ...(role === 'admin'
            ? [
                {
                  id: 'crm-ajustes-creditos',
                  tourId: 'crm' as TourId,
                  badge: '',
                  title: 'Interruptor de Créditos (ocultos / activos)',
                  summary:
                    'Solo tú como Admin puedes mostrar u ocultar todo lo relacionado con créditos (botón, planes con créditos y textos de la ayuda) desde la cabecera del CRM.',
                  howTo: showCredits
                    ? 'Ahora están ACTIVOS. Pulsa el botón en el CRM para ocultarlos de nuevo.'
                    : 'Ahora están OCULTOS para los usuarios. Cuando quieras reactivarlos, pulsa «Créditos: Ocultos» en el CRM.',
                  bullets: [
                    'Al cambiarlo, la Tienda, los anuncios y esta guía se actualizan solos.',
                    '¡Has completado todo el recorrido de Administrador!',
                  ],
                  targetSelector: 'main',
                  ensureView: opts.canAccessCrm ? 'crm' : ('buscar' as AppView),
                  openMobileFilters: false,
                  ensureCartOpen: false,
                  scrollAlign: 'start' as const,
                  preferPlacement: 'bottom-bar' as const,
                  autoPlayMs: 4300,
                },
              ]
            : []),
        ],
        role === 'admin' ? 'CRM Admin' : 'CRM'
      );
  }
}

export function getFullTourSteps(opts: TourOptions): GuidedTourStep[] {
  const role = effectiveRoleFromOpts(opts);
  const ordered = getFullTourOrderForRole(role);
  return ordered.flatMap((id) => getGuidedTourStepsForId(id, opts));
}

/** Backward-compatible helper used by existing tests and callers. */
export function getGuidedTourSteps(opts: TourOptions): GuidedTourStep[] {
  return getFullTourSteps(opts);
}
