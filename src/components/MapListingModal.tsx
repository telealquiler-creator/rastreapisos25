import { useState, type ReactNode } from 'react';
import {
  ArrowBigDown,
  ArrowBigUp,
  Bath,
  BedDouble,
  CalendarPlus,
  Check,
  Compass,
  ExternalLink,
  FileText,
  Gift,
  Heart,
  Images,
  Lock,
  MapPin,
  Maximize2,
  Phone,
  ShoppingCart,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { PropertyListing, UserListingCategory } from '../types';
import { formatMaskedPhone } from '../data/listings';
import {
  getDaysAgoFromDate,
  getEstimatedAvailabilityPercent,
} from '../lib/dateFilter';
import {
  formatRastreaReference,
  getOwnerDisplayName,
  getPriceComparisonInfo,
  getPriceTone,
  isSaleListing,
  normalizeSafeListingUrl,
} from '../lib/listingFilters';
import { generateListingTitle } from '../lib/listingTitles';
import { getFallbackSketch } from '../lib/listingSketches';
import { WhatsAppIcon } from './WhatsAppIcon';

interface MapListingModalProps {
  listing: PropertyListing;
  averagePrice: number | null;
  sketchImageUrl?: string;
  sketchFlipped?: boolean;
  isFavorite: boolean;
  isContacted: boolean;
  isNoAnswer: boolean;
  isDiscarded: boolean;
  isUnavailable: boolean;
  isRejected: boolean;
  isRented: boolean;
  ownerAdsCount: number;
  requiresUpgrade: boolean;
  showBuyButton: boolean;
  isUnlockedIndividually: boolean;
  isInCart: boolean;
  singleListingPrice: string;
  canClaimFreeWelcome: boolean;
  showStreetNumber: boolean;
  showAddedAt?: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onToggleCategory: (id: string, category: UserListingCategory) => void;
  onToggleNoAnswer: (id: string) => void;
  onToggleRejected: (id: string) => void;
  onReportRented: (listing: PropertyListing) => void;
  onOpenContact: (listing: PropertyListing) => void;
  onOpenWhatsApp: (listing: PropertyListing) => void;
  onOpenPhotos: (listing: PropertyListing) => void;
  onOpenDescription: (listing: PropertyListing) => void;
  onScheduleVisit: (listing: PropertyListing) => void;
  onOpenListingMap: (listing: PropertyListing) => void;
  onLockedStreetNumberClick: (listing: PropertyListing) => void;
  onAddListingToCart: (listing: PropertyListing) => void;
  onClaimFreeWelcome: (listing: PropertyListing) => void;
  onOpenOffers: () => void;
  onOpenHelp: () => void;
  renderFullCard: () => ReactNode;
}

export function MapListingModal({
  listing,
  averagePrice,
  sketchImageUrl,
  sketchFlipped,
  isFavorite,
  isContacted,
  isNoAnswer,
  isDiscarded,
  isUnavailable,
  isRejected,
  isRented,
  ownerAdsCount,
  requiresUpgrade,
  showBuyButton,
  isUnlockedIndividually,
  isInCart,
  singleListingPrice,
  canClaimFreeWelcome,
  showStreetNumber,
  showAddedAt,
  onClose,
  onToggleFavorite,
  onToggleCategory,
  onToggleNoAnswer,
  onToggleRejected,
  onReportRented,
  onOpenContact,
  onOpenWhatsApp,
  onOpenPhotos,
  onOpenDescription,
  onScheduleVisit,
  onOpenListingMap,
  onLockedStreetNumberClick,
  onAddListingToCart,
  onClaimFreeWelcome,
  onOpenOffers,
  onOpenHelp,
  renderFullCard,
}: MapListingModalProps) {
  const [expandedFull, setExpandedFull] = useState(false);

  const isSale = isSaleListing(listing);
  const tone = getPriceTone(listing.price, averagePrice, isSale);
  const comparison = getPriceComparisonInfo(listing.price, averagePrice);
  const rastreaRef = formatRastreaReference(listing);
  const title = generateListingTitle(listing);
  const ownerName = getOwnerDisplayName(listing.advertiserName);
  const safeUrl = normalizeSafeListingUrl(listing.listingUrl);
  const resolvedSketchUrl = sketchImageUrl || getFallbackSketch(listing.id);
  const daysAgo = getDaysAgoFromDate(listing.publishedDate) ?? listing.daysAgo;
  const availabilityPercent = getEstimatedAvailabilityPercent(daysAgo);

  const rawPhone = requiresUpgrade
    ? listing.phoneMasked || formatMaskedPhone(listing.phoneFull)
    : listing.phoneFull || listing.phoneMasked || '';
  const displayPhone = rawPhone.replace(/^(?:\+34|0034)\s*/, '').trim();

  const priceColorClass =
    tone === 'green'
      ? 'text-[#0b7a4b]'
      : tone === 'orange'
      ? 'text-[#ea580c]'
      : 'text-[#0073b7]';
  const priceBadgeClass =
    tone === 'green'
      ? 'border-[#86efac] bg-[#ecfdf5] text-[#065f46]'
      : tone === 'orange'
      ? 'border-[#fdba74] bg-[#fff7ed] text-[#9a3412]'
      : 'border-[#93c5fd] bg-[#eff6ff] text-[#1e40af]';

  const hasStreet = Boolean(listing.street && listing.street.trim());
  const addressText = hasStreet
    ? showStreetNumber && listing.streetNumber
      ? `${listing.street}, ${listing.streetNumber}`
      : listing.street
    : listing.neighborhood || listing.city;
  const hasHiddenStreetNumber = Boolean(
    hasStreet && listing.streetNumber && !showStreetNumber
  );

  const features: string[] = [];
  if (listing.isFurnished) features.push('Amueblado');
  features.push(listing.hasElevator ? 'Con ascensor' : 'Sin ascensor');
  if (listing.hasTerrace) features.push('Terraza');
  if (listing.hasAirConditioning) features.push('A/C');

  const statusChips: Array<{
    key: string;
    label: string;
    active: boolean;
    activeClass: string;
    onClick: () => void;
  }> = [
    {
      key: 'contacted',
      label: 'Contactado',
      active: isContacted,
      activeClass: 'border-[#0b7a4b] bg-[#ecfdf5] text-[#065f46]',
      onClick: () => onToggleCategory(listing.id, 'contacted'),
    },
    {
      key: 'noAnswer',
      label: 'No contesta',
      active: isNoAnswer,
      activeClass: 'border-[#d97706] bg-[#fffbeb] text-[#92400e]',
      onClick: () => onToggleNoAnswer(listing.id),
    },
    {
      key: 'discarded',
      label: 'Descartar',
      active: isDiscarded,
      activeClass: 'border-[#64748b] bg-slate-100 text-[#334155]',
      onClick: () => onToggleCategory(listing.id, 'discarded'),
    },
    {
      key: 'unavailable',
      label: 'No disp.',
      active: isUnavailable,
      activeClass: 'border-[#dc2626] bg-[#fef2f2] text-[#991b1b]',
      onClick: () => onToggleCategory(listing.id, 'unavailable'),
    },
    {
      key: 'rejected',
      label: 'Me rechaza',
      active: isRejected,
      activeClass: 'border-[#9333ea] bg-[#faf5ff] text-[#6b21a8]',
      onClick: () => onToggleRejected(listing.id),
    },
    {
      key: 'rented',
      label: isSale ? 'Vendido' : 'Alquilado',
      active: isRented,
      activeClass: 'border-[#0f2342] bg-[#0f2342] text-white',
      onClick: () => onReportRented(listing),
    },
  ];

  // Expanded mode shows the complete classic ListingCard with scrollable backdrop
  if (expandedFull) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Anuncio completo ${rastreaRef}`}
        className="fixed inset-0 z-[45] flex items-start justify-center overflow-y-auto bg-[#06143d]/55 p-3 py-4 backdrop-blur-[1px] sm:p-6 sm:py-6"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="relative my-auto w-full max-w-4xl">
          <div className="sticky top-0 z-10 mb-2 flex items-center justify-between gap-2 rounded-xl border border-white/20 bg-[#06143d] px-3 py-2 text-white shadow-lg">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setExpandedFull(false)}
                className="inline-flex h-8 shrink-0 items-center rounded-lg bg-white/15 px-2.5 text-[11px] font-bold text-white transition-colors hover:bg-white/25"
              >
                ← Vista compacta
              </button>
              <span className="truncate text-xs font-bold tracking-wide">
                <span className="font-mono text-[#ffd2cc]">{rastreaRef}</span>
              </span>
            </div>
            <button
              type="button"
              aria-label="Cerrar anuncio"
              onClick={onClose}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {renderFullCard()}
        </div>
      </div>
    );
  }

  // Default compact popup: fits completely WITHOUT scrolling on mobile, tablet & desktop
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Anuncio completo ${rastreaRef}`}
      className="fixed inset-0 z-[45] flex items-center justify-center bg-[#06143d]/55 p-2 backdrop-blur-[1px] sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[calc(100dvh-16px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#cfd6df] bg-white shadow-2xl sm:max-h-[calc(100dvh-32px)]">
        {/* Top Navy Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 bg-[#06143d] px-3 py-2 text-white sm:px-4 sm:py-2.5">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <span className="inline-flex h-6 shrink-0 items-center rounded-md border border-[#ff9b8e]/40 bg-[#ff4d36] px-2 text-[10.5px] font-extrabold tracking-wide text-white">
              {listing.type}
            </span>
            {isSale && (
              <span className="inline-flex h-6 shrink-0 items-center rounded-md bg-[#3040cc] px-2 text-[10.5px] font-extrabold tracking-wide text-white uppercase">
                Venta
              </span>
            )}
            <span className="truncate font-mono text-[11px] font-bold text-[#ffd2cc] tabular-nums">
              {rastreaRef}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onOpenHelp}
              aria-label="Ver recorrido de ayuda para anuncio"
              title="Recorrido de ayuda"
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-white/10 px-2 text-[10.5px] font-bold text-white transition-colors hover:bg-white/20"
            >
              <Compass className="h-3.5 w-3.5 text-[#ffd2cc]" aria-hidden="true" />
              <span className="hidden sm:inline">Ayuda</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleFavorite(listing.id)}
              aria-label={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                isFavorite
                  ? 'bg-[#ff4d36] text-white'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              aria-label="Cerrar anuncio"
              onClick={onClose}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main Content — tightly balanced so everything fits on 360px+ mobile, tablet & desktop */}
        <div className="flex flex-col gap-2 overflow-y-auto px-3 py-2.5 sm:gap-2.5 sm:px-4 sm:py-3">
          {/* Row 1: Title + Price + Thumbnail side-by-side */}
          <div className="flex items-start gap-2.5 sm:gap-4">
            <div className="min-w-0 flex-1">
              <h2 className="line-clamp-2 font-display text-[15px] leading-tight font-extrabold text-[#06143d] sm:text-lg">
                {title}
              </h2>

              <div
                data-tour="listing-price-row"
                className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1"
              >
                <div className="flex items-baseline gap-1">
                  <span
                    className={`font-display text-2xl leading-none font-extrabold tabular-nums sm:text-[26px] ${priceColorClass}`}
                  >
                    {listing.price.toLocaleString('es-ES')} €
                  </span>
                  {!isSale && (
                    <span className="text-[11px] font-semibold text-[#5c6f84]">
                      / mes
                    </span>
                  )}
                </div>
                {comparison && (
                  <span
                    className={`inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums ${priceBadgeClass}`}
                  >
                    {comparison.direction === 'cheaper' && (
                      <ArrowBigDown className="h-3 w-3 fill-current" aria-hidden="true" />
                    )}
                    {comparison.direction === 'expensive' && (
                      <ArrowBigUp className="h-3 w-3 fill-current" aria-hidden="true" />
                    )}
                    <span>{Math.abs(comparison.percentDiff)} %</span>
                  </span>
                )}
                {listing.previousPrice && listing.previousPrice !== listing.price && (
                  <span className="text-[11px] font-semibold text-[#8594a6] line-through tabular-nums">
                    antes {listing.previousPrice.toLocaleString('es-ES')} €
                  </span>
                )}
              </div>

              <p className="mt-1 truncate text-xs font-bold text-[#3f5166]">
                {listing.neighborhood &&
                listing.neighborhood.toLowerCase() !== listing.city.toLowerCase()
                  ? `${listing.neighborhood} · ${listing.city}, ${listing.province}`
                  : `${listing.city}, ${listing.province}`}
              </p>

              {/* Specs strip */}
              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-semibold text-[#5c6f84] tabular-nums sm:text-xs">
                {listing.areaSqm > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Maximize2 className="h-3 w-3 text-[#7d8da0]" aria-hidden="true" />
                    {listing.areaSqm} m²
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <BedDouble className="h-3 w-3 text-[#7d8da0]" aria-hidden="true" />
                  {listing.rooms} {listing.rooms === 1 ? 'hab.' : 'habs.'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Bath className="h-3 w-3 text-[#7d8da0]" aria-hidden="true" />
                  {listing.bathrooms} {listing.bathrooms === 1 ? 'baño' : 'baños'}
                </span>
                <span className="text-[#64748b]">{features.join(' · ')}</span>
              </div>
            </div>

            {/* Compact Thumbnail with Real Photos link overlay */}
            <div className="relative h-[88px] w-[108px] shrink-0 overflow-hidden rounded-xl border border-[#dce3ec] bg-slate-50 sm:h-[108px] sm:w-[144px]">
              <img
                src={resolvedSketchUrl}
                alt={`Ilustración orientativa de ${listing.type.toLowerCase()} en ${listing.neighborhood || listing.city}`}
                className={`h-full w-full object-cover ${sketchFlipped ? '-scale-x-100' : ''}`}
              />
              {safeUrl ? (
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onOpenPhotos(listing)}
                  className="absolute inset-x-1 bottom-1 inline-flex h-6 items-center justify-center gap-1 rounded-md bg-[#06143d]/90 px-1.5 text-[9.5px] font-bold text-white shadow-sm hover:bg-[#06143d] sm:text-[10px]"
                >
                  <Images className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">Ver fotos</span>
                  <ExternalLink className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenPhotos(listing)}
                  className="absolute inset-x-1 bottom-1 inline-flex h-6 items-center justify-center gap-1 rounded-md bg-[#06143d]/90 px-1.5 text-[9.5px] font-bold text-white shadow-sm hover:bg-[#06143d] sm:text-[10px]"
                >
                  <Images className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Fotos</span>
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Address + Premium portal number + Ver mapa + Date */}
          <div
            data-tour="listing-address"
            className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 rounded-xl border border-[#e6ecf2] bg-[#f8fafc] px-2.5 py-2 sm:px-3"
          >
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[11.5px] font-bold text-[#0f2342] sm:text-xs">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#ff4d36]" aria-hidden="true" />
              <span className="truncate">{addressText}</span>
              {showStreetNumber && hasStreet && listing.streetNumber && (
                <span className="shrink-0 rounded-md border border-[#86efac] bg-[#ecfdf5] px-1.5 py-0.5 text-[10px] font-extrabold text-[#065f46]">
                  Portal {listing.streetNumber}
                </span>
              )}
              {hasHiddenStreetNumber && (
                <button
                  type="button"
                  onClick={() => onLockedStreetNumberClick(listing)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#fde68a] bg-[#fffbeb] px-1.5 py-0.5 text-[10px] font-bold text-[#92400e] transition-colors hover:bg-[#fef3c7]"
                >
                  <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>Nº portal · Premium</span>
                </button>
              )}
              <button
                type="button"
                data-tour="listing-map-btn"
                onClick={() => onOpenListingMap(listing)}
                className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md border border-[#ffcdc6] bg-[#fff3f1] px-2 text-[10.5px] font-extrabold text-[#c82d1a] transition-colors hover:bg-[#ffe4df]"
              >
                <MapPin className="h-3 w-3" aria-hidden="true" />
                <span>Ver mapa</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 text-[10.5px] font-semibold text-[#64748b] tabular-nums">
              <span>
                Pub.: {listing.publishedDate} ·{' '}
                {daysAgo === 0 ? 'Hoy' : `Hace ${daysAgo} d.`}
              </span>
              <span className="font-bold text-[#9a3412]">
                Disp. est.: {availabilityPercent}%
              </span>
              {showAddedAt && listing.addedAt && (
                <span className="font-mono text-[10px] text-[#475569]">
                  Act.: {new Date(listing.addedAt).toLocaleDateString('es-ES')}
                </span>
              )}
            </div>
          </div>

          {/* Row 3: Owner & Phone + Quick info actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e6ecf2] bg-white px-2.5 py-2 sm:px-3">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eef2f7] text-[#0f2342]">
                <User className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-[#06143d]">
                  {ownerName}
                  {ownerAdsCount > 1 && (
                    <span className="ml-1.5 text-[10.5px] font-semibold text-[#64748b]">
                      ({ownerAdsCount} anuncios)
                    </span>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenContact(listing)}
                  className="inline-flex items-center gap-1 font-display text-[15px] leading-tight font-extrabold text-[#0f2342] tabular-nums transition-colors hover:text-[#ff4d36] sm:text-base"
                >
                  <Phone className="h-3.5 w-3.5 text-[#0073b7]" aria-hidden="true" />
                  <span>{displayPhone}</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenDescription(listing)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#cfd6df] bg-white px-2.5 text-[11px] font-bold text-[#0f2342] transition-colors hover:bg-slate-50"
              >
                <FileText className="h-3.5 w-3.5 text-[#5c6f84]" aria-hidden="true" />
                <span>Descripción</span>
              </button>
              <button
                type="button"
                onClick={() => onScheduleVisit(listing)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#cfd6df] bg-white px-2.5 text-[11px] font-bold text-[#0f2342] transition-colors hover:bg-slate-50"
              >
                <CalendarPlus className="h-3.5 w-3.5 text-[#0b7a4b]" aria-hidden="true" />
                <span>Visita</span>
              </button>
            </div>
          </div>

          {/* Row 4: Primary Contact Actions */}
          <div className="grid grid-cols-2 gap-2">
            {safeUrl ? (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onOpenContact(listing)}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#ff4d36] px-3 text-xs font-extrabold tracking-wide text-white shadow-sm transition-colors hover:bg-[#e63e28] sm:h-10"
              >
                <span>CONTACTAR</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => onOpenContact(listing)}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#ff4d36] px-3 text-xs font-extrabold tracking-wide text-white shadow-sm transition-colors hover:bg-[#e63e28] sm:h-10"
              >
                <span>CONTACTAR</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenWhatsApp(listing)}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#16c25b] px-3 text-xs font-extrabold tracking-wide text-white shadow-sm transition-colors hover:bg-[#12a64d] sm:h-10"
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span>CHATEAR</span>
            </button>
          </div>

          {/* Row 5: Compact Status Toggles (3x2 on mobile, 6-col on desktop) */}
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {statusChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                aria-pressed={chip.active}
                onClick={chip.onClick}
                className={`inline-flex h-7 items-center justify-center gap-1 rounded-lg border px-1.5 text-[10.5px] font-bold transition-colors ${
                  chip.active
                    ? chip.activeClass
                    : 'border-[#dce3ec] bg-white text-[#475569] hover:bg-slate-50'
                }`}
              >
                {chip.active && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
                <span className="truncate">{chip.label}</span>
              </button>
            ))}
          </div>

          {/* Row 6: Compact Unlock / Buy Strip (only when applicable) */}
          {showBuyButton && !isUnlockedIndividually && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#fde68a] bg-[#fffbeb] px-2.5 py-2 sm:px-3">
              {canClaimFreeWelcome ? (
                <button
                  type="button"
                  onClick={() => onClaimFreeWelcome(listing)}
                  className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0b7a4b] px-3 text-xs font-extrabold text-white transition-colors hover:bg-[#09623d]"
                >
                  <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Desbloquear GRATIS este contacto</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onAddListingToCart(listing)}
                    className={`inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                      isInCart
                        ? 'bg-[#0b7a4b] text-white'
                        : 'bg-[#0f2342] text-white hover:bg-[#1a3668]'
                    }`}
                  >
                    <ShoppingCart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {isInCart
                        ? 'Añadido al carrito'
                        : `Este contacto · ${singleListingPrice}`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenOffers}
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg bg-[#ff4d36] px-2.5 text-[11px] font-extrabold whitespace-nowrap text-white transition-colors hover:bg-[#e63e28]"
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Desde 3 € · Ver ofertas</span>
                  </button>
                </>
              )}
            </div>
          )}

          {/* Row 7: Expand to full classic card (guides + WhatsApp templates) */}
          <div className="flex items-center justify-between gap-2 border-t border-[#e6ecf2] pt-2">
            <button
              type="button"
              onClick={() => setExpandedFull(true)}
              className="text-[11px] font-bold text-[#0073b7] transition-colors hover:text-[#00558a] hover:underline"
            >
              Ver ficha ampliada (guías y plantillas WhatsApp) →
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-7 items-center rounded-lg border border-[#cfd6df] bg-white px-2.5 text-[11px] font-bold text-[#0f2342] transition-colors hover:bg-slate-50"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
