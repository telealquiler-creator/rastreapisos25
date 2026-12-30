import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import { Bath, BedDouble, Lock, Map as MapIcon, MapPin, Maximize2, X } from 'lucide-react';
import { PropertyListing } from '../types';
import {
  formatRastreaReference,
  isSaleListing,
} from '../lib/listingFilters';
import { generateListingTitle } from '../lib/listingTitles';
import { resolveListingCoords } from '../lib/listingMap';

interface ListingMiniMapModalProps {
  listing: PropertyListing | null;
  showStreetNumber: boolean;
  onClose: () => void;
  onOpenFullMap?: (listing: PropertyListing) => void;
  onUpgradeClick?: () => void;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function ListingMiniMapModal({
  listing,
  showStreetNumber,
  onClose,
  onOpenFullMap,
  onUpgradeClick,
}: ListingMiniMapModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  const coords = useMemo(
    () => (listing ? resolveListingCoords(listing) : null),
    [listing]
  );

  // Close on Escape
  useEffect(() => {
    if (!listing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [listing, onClose]);

  // Mount & clean up Leaflet mini-map
  useEffect(() => {
    if (!listing || !coords || !containerRef.current) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const zoom = listing.street ? 15 : 14;
    const map = L.map(containerRef.current, {
      center: [coords.lat, coords.lng],
      zoom,
      minZoom: 10,
      maxZoom: 18,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const isSale = isSaleListing(listing);
    const priceLabel = `${Math.round(listing.price).toLocaleString('es-ES')} €`;
    const safePrice = escapeHtml(priceLabel);
    const pinColor = isSale ? 'bg-[#3040cc]' : 'bg-[#ff4d36]';

    const icon = L.divIcon({
      className: '',
      iconSize: [96, 40],
      iconAnchor: [48, 36],
      html: `
        <div class="flex flex-col items-center">
          <div class="flex h-8 items-center justify-center rounded-full border-2 border-white ${pinColor} px-3 text-xs font-extrabold text-white shadow-lg tabular-nums whitespace-nowrap">
            ${safePrice}
          </div>
          <div class="h-2.5 w-2.5 -mt-1.5 rotate-45 ${pinColor} border-r-2 border-b-2 border-white"></div>
        </div>
      `,
    });

    L.marker([coords.lat, coords.lng], { icon }).addTo(map);

    // Subtle radius ring indicating approximate street/neighborhood zone
    L.circle([coords.lat, coords.lng], {
      radius: listing.streetNumber && showStreetNumber ? 85 : 220,
      color: isSale ? '#3040cc' : '#ff4d36',
      weight: 1.5,
      fillColor: isSale ? '#3040cc' : '#ff4d36',
      fillOpacity: 0.12,
    }).addTo(map);

    mapRef.current = map;

    const t = window.setTimeout(() => map.invalidateSize(), 120);
    return () => {
      window.clearTimeout(t);
      map.remove();
      mapRef.current = null;
    };
  }, [listing, coords, showStreetNumber]);

  if (!listing) return null;

  const isSale = isSaleListing(listing);
  const displayAddress = listing.street
    ? showStreetNumber && listing.streetNumber
      ? `${listing.street}, ${listing.streetNumber}`
      : listing.street
    : listing.neighborhood || listing.city;
  const hasHiddenStreetNumber = Boolean(listing.streetNumber && !showStreetNumber);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Mapa de ubicación ${formatRastreaReference(listing)}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06143d]/55 p-2.5 backdrop-blur-[1px] sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[calc(100dvh-20px)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#dce3ec] bg-white shadow-2xl sm:max-h-[calc(100dvh-32px)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#e6ecf2] bg-[#06143d] px-4 py-3 text-white">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#ffd2cc] uppercase">
              <MapPin className="h-3.5 w-3.5 text-[#ff6b57]" aria-hidden="true" />
              <span>Mapa del anuncio · {formatRastreaReference(listing)}</span>
            </p>
            <h2 className="mt-0.5 truncate font-display text-sm font-extrabold sm:text-base">
              {generateListingTitle(listing)}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Cerrar mapa del anuncio"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Address bar showing portal number only to Premium */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e6ecf2] bg-[#f8fafc] px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-1.5 text-xs font-bold text-[#0f2342]">
            <MapPin className="h-4 w-4 shrink-0 text-[#ff4d36]" aria-hidden="true" />
            <span className="truncate">{displayAddress}</span>
            {showStreetNumber && listing.streetNumber && (
              <span className="shrink-0 rounded-md border border-[#86efac] bg-[#ecfdf5] px-1.5 py-0.5 text-[10px] font-extrabold text-[#065f46]">
                Portal {listing.streetNumber}
              </span>
            )}
          </div>
          {hasHiddenStreetNumber && (
            <button
              type="button"
              onClick={onUpgradeClick}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#fde68a] bg-[#fffbeb] px-2 py-0.5 text-[10.5px] font-bold text-[#92400e] transition-colors hover:bg-[#fef3c7]"
            >
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Nº portal · Solo Premium</span>
            </button>
          )}
        </div>

        {/* Interactive Leaflet mini-map */}
        <div className="relative isolate h-[clamp(200px,42dvh,320px)] w-full shrink-0">
          <div
            ref={containerRef}
            aria-label="Ubicación orientativa del anuncio en el mapa"
            className="h-full w-full z-0"
          />
        </div>

        {/* Footer info & actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e6ecf2] bg-white px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-lg font-extrabold text-[#0f2342] tabular-nums">
                {listing.price.toLocaleString('es-ES')} €
              </span>
              {!isSale && (
                <span className="text-xs font-medium text-[#5c6f84]">/ mes</span>
              )}
              {isSale && (
                <span className="rounded bg-[#eef2ff] px-1.5 py-0.5 text-[10px] font-extrabold text-[#3040cc] uppercase">
                  Venta
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[11px] font-medium text-[#5c6f84] tabular-nums">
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
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenFullMap && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullMap(listing);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0f2342] px-3 text-xs font-bold text-white transition-colors hover:bg-[#1a3668]"
              >
                <MapIcon className="h-3.5 w-3.5 text-[#ff6b57]" aria-hidden="true" />
                <span>Ver en el mapa</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center rounded-lg border border-[#cfd6df] bg-white px-3 text-xs font-bold text-[#0f2342] transition-colors hover:bg-slate-50"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
