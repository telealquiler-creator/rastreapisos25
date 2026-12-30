export const APP_VERSION = 'appjose22';

export type PropertyType = 'Habitación' | 'Piso' | 'Estudio' | 'Ático';

export type ListingOperation = 'Alquiler' | 'Venta';

export type UserListingCategory =
  | 'contacted'
  | 'discarded'
  | 'unavailable'
  | 'rented';

export type AppView =
  | 'buscar'
  | 'perfil'
  | 'facturas'
  | 'favoritos'
  | 'contactados'
  | 'no-contesta'
  | 'descartados'
  | 'no-disponibles'
  | 'me-rechaza'
  | 'alquilados'
  | 'tienda'
  | 'certificado'
  | 'guias'
  | 'historia'
  | 'faq'
  | 'faq-app'
  | 'recorridos'
  | 'blogs'
  | 'asesoria-ia'
  | 'crm'
  | 'verificador'
  | 'visitas'
  | 'contactar';

export interface PropertyListing {
  id: string;
  reference: number;
  type: PropertyType;
  rawPropertyType?: string;
  operation?: ListingOperation;
  availabilityLabel: string;
  neighborhood: string;
  price: number;
  previousPrice?: number;
  city: string;
  province: string;
  areaSqm: number;
  rooms: number;
  bathrooms: number;
  hasElevator: boolean;
  isFurnished: boolean;
  hasTerrace?: boolean;
  hasAirConditioning?: boolean;
  hasBalcony?: boolean;
  hasGarden?: boolean;
  hasPool?: boolean;
  hasParking?: boolean;
  hasGarage?: boolean;
  hasStorage?: boolean;
  publishedDate: string; // DD/MM/YYYY
  lastUpdatedDate?: string; // DD/MM/YYYY
  addedAt?: string; // ISO timestamp when inserted as new via sync/import
  updatedAt?: string; // ISO timestamp when last refreshed via sync/import
  daysAgo: number;
  phoneMasked: string;
  phoneFull: string;
  secondaryPhone?: string;
  street: string;
  streetNumber?: string;
  advertiserName: string;
  description: string;
  listingUrl?: string;
  portal?: string;
  rastreaReference?: string;
  interestedCount?: number;
}

export type OwnerRepeatFilter = 'all' | 'unique' | 'repeated';

export interface FilterState {
  type: '' | PropertyType;
  provinces: string[];
  cities: string[];
  neighborhoods: string[];
  minPrice: string;
  maxPrice: string;
  publicationDateFrom: string; // '' or 'DD/MM/YYYY'
  publicationDateTo: string; // '' or 'DD/MM/YYYY'
  referenceQuery: string;
  phoneQuery: string;
  onlyFavorites: boolean;
  hideContacted: boolean;
  hideDiscarded: boolean;
  hideUnavailable: boolean;
  hideNoAnswer?: boolean;
  hideRejected?: boolean;
  onlyVerified?: boolean;
  onlyWhatsAppContactable?: boolean;
  onlyOwnerReplies?: boolean;
  ownerRepeatFilter: OwnerRepeatFilter;
}

export interface SupportMessage {
  id: string;
  subject: string;
  message: string;
  createdAt: string;
  toEmail?: string;
  toLabel?: string;
  ccEmail?: string;
}

export interface BillingInvoice {
  id: string;
  number: string;
  date: string;
  dueDate?: string;
  concept: string;
  amount: number;
  baseAmount?: number;
  taxRate?: number;
  taxAmount?: number;
  status: 'Pagada' | 'Pendiente';
  paidAt?: string;
  paymentMethod?: string;
}

export type UserRole =
  | 'central'
  | 'distribuidor'
  | 'afiliado'
  | 'verificador'
  | 'captador'
  | 'cliente';

export type UserPlan = 'freemium' | 'premium';

export const USER_ROLE_HIERARCHY: ReadonlyArray<{
  role: UserRole;
  label: string;
  description: string;
}> = [
  {
    role: 'central',
    label: 'Central',
    description: 'Administrador general del sistema',
  },
  {
    role: 'distribuidor',
    label: 'Distribuidor',
    description: 'Por debajo de Central · gestiona Afiliados',
  },
  {
    role: 'afiliado',
    label: 'Afiliado',
    description: 'Por debajo del Distribuidor · da de alta a Clientes',
  },
  {
    role: 'verificador',
    label: 'Verificador',
    description: 'Audita anuncios con fecha/hora y capturas de prueba del contacto',
  },
  {
    role: 'captador',
    label: 'Captador',
    description: 'Verifica anuncios y envía mensajes de captación inmobiliaria a propietarios',
  },
  {
    role: 'cliente',
    label: 'Cliente',
    description: 'Usuario final que busca habitaciones (Freemium o Premium)',
  },
];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  central: 'Central',
  distribuidor: 'Distribuidor',
  afiliado: 'Afiliado',
  verificador: 'Verificador',
  captador: 'Captador',
  cliente: 'Cliente',
};

export const USER_PLAN_LABELS: Record<UserPlan, string> = {
  freemium: 'Freemium Gratis',
  premium: 'Premium',
};

export interface UserProfile {
  displayName: string;
  email: string;
  phone: string;
  preferredProvince: string;
  taxId: string;
  billingAddress: string;
  role: UserRole;
  plan: UserPlan;
  invitedBy?: string;
  parentId?: string;
  distributorId?: string;
  referralCode?: string;
  accountStatus?: CrmUserStatus;
}

export interface UserAccountData {
  ownerId: string;
  ownerEmail: string;
  version: string;
  updatedAt: string;
  favorites: string[];
  contacted: string[];
  discarded: string[];
  unavailable: string[];
  rented: string[];
  noAnswer?: string[];
  rejected?: string[];
  unlockedListings?: string[];
  unlockCredits?: number;
  contactedAt: Record<string, string>;
  notes: Record<string, string>;
  whatsappMessages?: Record<string, string>;
  whatsappSentAt?: Record<string, string>;
  profile: UserProfile;
  invoices: BillingInvoice[];
  supportMessages: SupportMessage[];
  lastFilters: FilterState;
}

export interface DriveBackupFile {
  id: string;
  name: string;
  createdTime?: string;
  modifiedTime?: string;
  size?: string;
}

export interface AuthSessionUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string | null;
  provider: 'google' | 'firebase-email' | 'local';
}

export interface SyncConfig {
  sourceUrl: string;
  autoSyncEnabled: boolean;
  intervalMinutes: number;
  lastSyncedAt: string | null;
  lastNewItemsAt: string | null;
  lastStatus: 'idle' | 'syncing' | 'ok' | 'error';
  lastError: string | null;
  lastTotalCount: number;
  lastAddedCount: number;
  lastDuplicatesRemoved: number;
  mode: 'bundled' | 'url' | 'file';
}

export type CrmBillingMode = 'pago_unico' | 'mensual' | 'anual';

export type CrmUserStatus = 'activo' | 'inactivo' | 'suspendido';

export interface CommissionConditions {
  servicePrice: number; // EUR
  billingMode: CrmBillingMode;
  distributorPct: number; // 0-100
  houseHunterPct: number; // 0-100
  affiliatePct: number; // 0-100
  // adminPct is always derived as 100 - (distributorPct + houseHunterPct + affiliatePct)
  payoutDelayDays: number;
  minPayoutEur: number;
  notes?: string;
  updatedAt: string;
  updatedBy?: string;
}

export type CrmActivityType =
  | 'login'
  | 'register'
  | 'filter'
  | 'listing'
  | 'purchase'
  | 'invoice'
  | 'profile'
  | 'crm_note'
  | 'hierarchy'
  | 'conditions'
  | 'payout'
  | 'verification';

export interface CrmActivityEvent {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  type: CrmActivityType;
  title: string;
  details?: string;
  amount?: number;
  createdAt: string; // ISO
  actorEmail?: string;
}

export interface CrmNote {
  id: string;
  authorEmail: string;
  authorName: string;
  text: string;
  followUpDate?: string;
  createdAt: string;
}

export type CrmAppointmentStatus = 'pendiente' | 'confirmada' | 'realizada';

export const CRM_APPOINTMENT_STATUS_LABELS: Record<CrmAppointmentStatus, string> = {
  pendiente: 'Pendiente',
  confirmada: 'Confirmada',
  realizada: 'Realizada',
};

export interface CrmVisitAppointment {
  id: string;
  status: CrmAppointmentStatus;
  visitDate?: string; // YYYY-MM-DD
  visitTime?: string; // HH:mm
  ownerName: string;
  ownerPhone?: string;
  listingRef?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  updatedBy?: string;
}

export interface CrmPayoutRecord {
  id: string; // deterministic invoiceKey
  invoiceId: string;
  clientId: string;
  recipientId: string;
  recipientRole: 'distribuidor' | 'house-hunter' | 'afiliado';
  amount: number;
  status: 'pendiente' | 'liquidada';
  paidAt?: string;
  paymentMethod?: string;
}

export interface CrmUserRecord {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  preferredProvince: string;
  taxId: string;
  billingAddress: string;
  role: UserRole;
  plan: UserPlan;
  status: CrmUserStatus;
  parentId: string; // '' if top-level Admin
  distributorId: string; // '' if not under a distributor
  referralCode: string;
  invitedBy: string;
  createdAt: string; // ISO
  lastLoginAt: string; // ISO
  loginCount: number;
  loginHistory: string[]; // ISO timestamps, newest first (max 60)
  totalPaid: number;
  invoicesCount: number;
  pendingInvoicesCount: number;
  unlockedCount: number;
  unlockCredits: number;
  favoritesCount: number;
  contactedCount: number;
  noAnswerCount: number;
  discardedCount: number;
  unavailableCount: number;
  rejectedCount: number;
  rentedCount: number;
  invoices: BillingInvoice[];
  customConditions: CommissionConditions | null;
  crmNotes: CrmNote[];
  visitAppointments?: CrmVisitAppointment[];
  isPendingInvite?: boolean;
  source: 'cloud' | 'local' | 'directory';
}

// ─── Verifier / Listing Proof Audit Types ─────────────────────────────────

export type VerificationStatus =
  | 'publicado'
  | 'no_disponible'
  | 'sin_contacto'
  | 'dudoso';

export type VerificationProofKind =
  | 'url_y_fecha'
  | 'contacto_y_telefono'
  | 'completa'
  | 'pagina_completa_pdf'
  | 'whatsapp_conversacion'
  | 'foto_inmueble'
  | 'anuncio_retirado'
  | 'otra';

export const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  publicado: 'Publicado y activo',
  no_disponible: 'No disponible / retirado',
  sin_contacto: 'Sin teléfono / contacto oculto',
  dudoso: 'Pendiente de revisión',
};

export const VERIFICATION_PROOF_KIND_LABELS: Record<VerificationProofKind, string> = {
  url_y_fecha: 'URL arriba + fecha/hora abajo',
  contacto_y_telefono: 'Nombre y teléfono del contacto',
  completa: 'Captura completa (URL + fecha + contacto)',
  pagina_completa_pdf: 'Pantalla de toda la página (PDF)',
  whatsapp_conversacion: 'Conversación de WhatsApp Web',
  foto_inmueble: 'Foto del inmueble (del anuncio)',
  anuncio_retirado: 'Pantallazo anuncio retirado / no existe',
  otra: 'Otra prueba adicional',
};

export interface VerifierSession {
  id: string;
  verifierUid: string;
  verifierName: string;
  verifierEmail: string;
  startedAt: string; // ISO
  endedAt?: string; // ISO
  status: 'activa' | 'finalizada';
  adsOpenedCount: number;
  adsVerifiedCount: number;
  openedListingIds: string[];
  notes?: string;
}

export interface VerificationProofImage {
  id: string;
  listingId: string;
  verificationId: string;
  verifierUid: string;
  kind: VerificationProofKind;
  caption: string;
  dataUrl: string; // Compressed JPEG data URL or PDF data URL
  seenPhone?: string; // Unmasked phone (protected: only visible to paying users / staff)
  width: number;
  height: number;
  sizeBytes: number;
  uploadedAt: string; // ISO
}

export interface ListingVerificationRecord {
  id: string; // same as listingId for fast lookup
  listingId: string;
  rastreaReference: string;
  portal: string;
  portalRef: string;
  checkedUrl: string;
  status: VerificationStatus;
  verifierUid: string;
  verifierName: string;
  sessionId: string;
  sessionStartedAt: string; // ISO - when verifier started work shift
  clickedAdAt: string; // ISO - exact date/time verifier clicked to open the ad
  verificationStartedAt?: string; // ISO - exact date/time verification screen was opened
  verificationDurationMs?: number; // exact ms from opening screen to pressing Guardar y finalizar
  verifiedAt: string; // ISO - exact date/time verification was saved
  phoneConfirmed: boolean;
  seenPhoneMasked: string; // Safe masked phone for badge summary
  advertiserNameConfirmed: boolean;
  seenAdvertiserName: string;
  hasDateTimeVisible: boolean;
  hasUrlVisible: boolean;
  hasContactVisible: boolean;
  whatsappChecked?: boolean;
  whatsappContactable?: boolean;
  ownerReplied?: boolean;
  confirmedParticular?: boolean;
  visitsAllowed?: boolean;
  adExists?: boolean;
  hasPhotos?: boolean;
  photosCount?: number;
  phoneMatchesListing?: boolean;
  advertiserNameMatchesListing?: boolean;
  priceMatchesListing?: boolean;
  listingPriceAtCheck?: number;
  newPriceSeen?: number;
  templateSent?: boolean;
  proofCount: number;
  proofIds: string[];
  notes: string;
  verifierObservations?: string;
  source?: 'cloud' | 'local';
}

export interface VerifiedPack {
  id: string;
  name: string;
  description: string;
  price: number; // EUR (IVA included), pago único
  count: number; // target count for auto_today mode
  listingIds: string[]; // curated listing IDs for manual mode
  mode: 'auto_today' | 'manual';
  provinceFilter?: string;
  active: boolean;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export type LeadStatus =
  | 'nuevo'
  | 'enviado'
  | 'respondio'
  | 'registrado'
  | 'convertido'
  | 'descartado';

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  nuevo: 'Nuevo',
  enviado: 'WhatsApp enviado',
  respondio: 'Respondió',
  registrado: 'Registrado',
  convertido: 'Convertido (pago)',
  descartado: 'Descartado',
};

export interface WhatsAppLeadTemplate {
  id: string;
  name: string;
  body: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface LeadRecord {
  id: string;
  name: string;
  phone: string;
  city: string;
  budget?: string;
  source: string;
  notes: string;
  status: LeadStatus;
  lastTemplateId?: string;
  lastTemplateName?: string;
  sentAt?: string;
  respondedAt?: string;
  registeredAt?: string;
  convertedAt?: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export type VisitStatus = 'pendiente' | 'confirmada' | 'realizada' | 'cancelada';

export const VISIT_STATUS_LABELS: Record<VisitStatus, string> = {
  pendiente: 'Pendiente de confirmar',
  confirmada: 'Confirmada',
  realizada: 'Realizada',
  cancelada: 'Cancelada',
};

export interface ScheduledVisit {
  id: string;
  listingId: string;
  listingRef: string;
  title: string;
  address: string;
  city: string;
  price: number;
  phone?: string;
  listingUrl?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  durationMinutes: number;
  status: VisitStatus;
  notes: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}
