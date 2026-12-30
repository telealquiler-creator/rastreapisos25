import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  ArrowBigDown,
  ArrowBigUp,
  Bath,
  BedDouble,
  Eye,
  Heart,
  Layers,
  MapPin,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { PropertyListing } from '../types';
import {
  CategoryPriceStats,
  formatRastreaReference,
  getPriceComparisonInfo,
  isSaleListing,
} from '../lib/listingFilters';
import { generateListingTitle } from '../lib/listingTitles';
import {
  MAP_RADIUS_PRESETS_KM,
  MapBounds,
  MapCircleFilter,
  VALENCIA_KEY_ZONES,
  clusterMapPoints,
  computeBounds,
  filterPointsWithinCircle,
  formatDistanceKm,
  getDominantLocalityCenter,
  getTopLocalitiesForMap,
  resolveListingsForMap,
} from '../lib/listingMap';

interface ListingsMapViewProps {
  listings: PropertyListing[];
  priceStats: CategoryPriceStats;
  favoriteIds: string[];
  initialFocusListingId?: string | null;
  onClearInitialFocus?: () => void;
  onToggleFavorite: (id: string) => void;
  onOpenFullListing: (listing: PropertyListing) => void;
  onSwitchToList: () => void;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPinPrice(price: number): string {
  if (price >= 1000000) {
    return `${(price / 1000000).toFixed(price % 1000000 === 0 ? 0 : 1).replace('.', ',')} M€`;
  }
  if (price >= 10000) {
    return `${Math.round(price / 1000)}k €`;
  }
  return `${Math.round(price).toLocaleString('es-ES')} €`;
}

export function ListingsMapView({
  listings,
  priceStats,
  favoriteIds,
  initialFocusListingId = null,
  onClearInitialFocus,
  onToggleFavorite,
  onOpenFullListing,
  onSwitchToList,
}: ListingsMapViewProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const circleLayerRef = useRef<L.LayerGroup | null>(null);
  const lastFitSignatureRef = useRef<string>('');
  const circlePanelOpenRef = useRef<boolean>(false);
  const pickCenterModeRef = useRef<boolean>(false);
  const circleRadiusRef = useRef<number>(3);
  const [currentZoom, setCurrentZoom] = useState(11);
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [selectedClusterNote, setSelectedClusterNote] = useState<{
    label: string;
    count: number;
  } | null>(null);
  const [activeLocalityCity, setActiveLocalityCity] = useState<string | null>(null);
  const [visibleInViewport, setVisibleInViewport] = useState<number>(listings.length);
  const [circlePanelOpen, setCirclePanelOpen] = useState(false);
  const [pickCenterMode, setPickCenterMode] = useState(false);
  const [circleFilter, setCircleFilter] = useState<MapCircleFilter | null>(null);

  useEffect(() => {
    circlePanelOpenRef.current = circlePanelOpen;
  }, [circlePanelOpen]);

  useEffect(() => {
    pickCenterModeRef.current = pickCenterMode;
  }, [pickCenterMode]);

  useEffect(() => {
    if (circleFilter) circleRadiusRef.current = circleFilter.radiusKm;
  }, [circleFilter]);

  const resolvedPoints = useMemo(
    () =>
      resolveListingsForMap(listings, {
        roomAveragePrice: priceStats.roomAveragePrice,
        rentalAveragePrice: priceStats.rentalAveragePrice,
        saleAveragePrice: priceStats.saleAveragePrice,
      }),
    [
      listings,
      priceStats.roomAveragePrice,
      priceStats.rentalAveragePrice,
      priceStats.saleAveragePrice,
    ]
  );

  const circleFilteredPoints = useMemo(
    () => filterPointsWithinCircle(resolvedPoints, circleFilter),
    [resolvedPoints, circleFilter]
  );

  const activePoints = circleFilter ? circleFilteredPoints : resolvedPoints;

  const topLocalities = useMemo(
    () => getTopLocalitiesForMap(resolvedPoints, 6),
    [resolvedPoints]
  );

  const selectedListing = useMemo(
    () =>
      selectedListingId
        ? listings.find((item) => item.id === selectedListingId) ?? null
        : null,
    [listings, selectedListingId]
  );

  const nodes = useMemo(
    () => clusterMapPoints(activePoints, currentZoom),
    [activePoints, currentZoom]
  );

  // Close preview on Escape
  useEffect(() => {
    if (!selectedListingId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedListingId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedListingId]);

  // Clear stale selection if filters hide the selected listing
  useEffect(() => {
    if (selectedListingId && !listings.some((l) => l.id === selectedListingId)) {
      setSelectedListingId(null);
    }
  }, [listings, selectedListingId]);

  const flyToBoundsSafe = (bounds: MapBounds, maxZoom = 16, minStepZoom = 0) => {
    const map = mapRef.current;
    if (!map) return;
    const isSinglePoint =
      Math.abs(bounds.north - bounds.south) < 0.0005 &&
      Math.abs(bounds.east - bounds.west) < 0.0005;
    if (isSinglePoint) {
      const targetZoom = Math.max(map.getZoom() + Math.max(2, minStepZoom), Math.min(maxZoom, 17));
      map.flyTo([bounds.north, bounds.east], targetZoom, { duration: 0.45 });
      return;
    }
    const leafletBounds = L.latLngBounds(
      [bounds.south, bounds.west],
      [bounds.north, bounds.east]
    );
    const targetZoom = map.getBoundsZoom(leafletBounds, false, L.point(56, 56));
    if (minStepZoom > 0 && targetZoom <= map.getZoom()) {
      const center = leafletBounds.getCenter();
      map.flyTo(center, Math.min(18, map.getZoom() + minStepZoom), { duration: 0.45 });
      return;
    }
    map.flyToBounds(leafletBounds, {
      padding: [56, 56],
      maxZoom,
      duration: 0.45,
    });
  };

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [39.4699, -0.3763],
      zoom: 11,
      minZoom: 5,
      maxZoom: 18,
      zoomControl: false,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const circleGroup = L.layerGroup().addTo(map);
    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    circleLayerRef.current = circleGroup;
    layerGroupRef.current = group;

    const syncZoom = () => {
      setCurrentZoom(Math.round(map.getZoom()));
    };
    map.on('zoomend', syncZoom);
    map.on('click', (ev: L.LeafletMouseEvent) => {
      if (pickCenterModeRef.current && circlePanelOpenRef.current) {
        setCircleFilter({
          center: {
            lat: Number(ev.latlng.lat.toFixed(6)),
            lng: Number(ev.latlng.lng.toFixed(6)),
          },
          radiusKm: circleRadiusRef.current || 3,
          label: 'Punto elegido en el mapa',
        });
        setPickCenterMode(false);
        setSelectedListingId(null);
        return;
      }
      setSelectedListingId(null);
    });

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      circleLayerRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Render translucent area circle, draggable center handle, and Valencia key landmark references
  useEffect(() => {
    const circleGroup = circleLayerRef.current;
    const map = mapRef.current;
    if (!circleGroup || !map) return;

    circleGroup.clearLayers();

    if (circlePanelOpen) {
      for (const zone of VALENCIA_KEY_ZONES) {
        const isCurrentZone = circleFilter?.label === zone.label;
        const badgeIcon = L.divIcon({
          className: '',
          iconSize: [110, 22],
          iconAnchor: [55, 11],
          html: `
            <span class="pointer-events-none inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-extrabold shadow-xs ${
              isCurrentZone
                ? 'border-[#ff4d36] bg-[#ff4d36] text-white'
                : 'border-[#94a3b8] bg-white/95 text-[#0f2342]'
            }">
              <span>●</span>
              <span>${escapeHtml(zone.shortLabel)}</span>
            </span>
          `,
        });
        L.marker([zone.lat, zone.lng], {
          icon: badgeIcon,
          interactive: false,
          zIndexOffset: 50,
        }).addTo(circleGroup);
      }
    }

    if (circleFilter) {
      const circle = L.circle([circleFilter.center.lat, circleFilter.center.lng], {
        radius: circleFilter.radiusKm * 1000,
        color: '#ff4d36',
        weight: 2.5,
        dashArray: '6 6',
        fillColor: '#ff4d36',
        fillOpacity: 0.14,
        interactive: false,
      });
      circle.addTo(circleGroup);

      const handleIcon = L.divIcon({
        className: '',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        html: `
          <div
            title="Arrastra para mover el centro del círculo"
            class="flex h-7 w-7 cursor-grab items-center justify-center rounded-full border-2 border-white bg-[#ff4d36] text-white shadow-lg active:cursor-grabbing"
          >
            <span class="h-2.5 w-2.5 rounded-full bg-white"></span>
          </div>
        `,
      });
      const handleMarker = L.marker([circleFilter.center.lat, circleFilter.center.lng], {
        icon: handleIcon,
        draggable: true,
        zIndexOffset: 1200,
      });
      handleMarker.on('dragend', () => {
        const pos = handleMarker.getLatLng();
        setCircleFilter((prev) =>
          prev
            ? {
                ...prev,
                center: {
                  lat: Number(pos.lat.toFixed(6)),
                  lng: Number(pos.lng.toFixed(6)),
                },
                label: 'Punto movido en el mapa',
              }
            : null
        );
      });
      handleMarker.addTo(circleGroup);
    }
  }, [circleFilter, circlePanelOpen]);

  // Track how many active points are currently inside the visible map frame
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const updateVisibleCount = () => {
      const b = map.getBounds();
      let count = 0;
      for (const p of activePoints) {
        if (b.contains([p.lat, p.lng])) count += 1;
      }
      setVisibleInViewport(count);
    };

    updateVisibleCount();
    map.on('moveend', updateVisibleCount);
    map.on('zoomend', updateVisibleCount);
    return () => {
      map.off('moveend', updateVisibleCount);
      map.off('zoomend', updateVisibleCount);
    };
  }, [activePoints]);

  // Focus on a specific listing requested from a ListingCard "Ver mapa" action
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !initialFocusListingId) return;
    const match = resolvedPoints.find((p) => p.listing.id === initialFocusListingId);
    if (!match) return;
    map.setView([match.lat, match.lng], 17, { animate: false });
    setCurrentZoom(17);
    setSelectedListingId(match.listing.id);
    setSelectedClusterNote(null);
    setActiveLocalityCity(null);
    lastFitSignatureRef.current = `${resolvedPoints.length}:${resolvedPoints[0]?.listing.id || ''}:${resolvedPoints[resolvedPoints.length - 1]?.listing.id || ''}`;
    onClearInitialFocus?.();
  }, [initialFocusListingId, resolvedPoints, onClearInitialFocus]);

  // Refit map when the filtered dataset materially changes (centered directly on the locality with the MOST results)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || resolvedPoints.length === 0 || initialFocusListingId) return;

    const first = resolvedPoints[0].listing.id;
    const last = resolvedPoints[resolvedPoints.length - 1].listing.id;
    const signature = `${resolvedPoints.length}:${first}:${last}`;
    if (lastFitSignatureRef.current === signature) return;
    lastFitSignatureRef.current = signature;

    const dominant = getDominantLocalityCenter(resolvedPoints);
    if (!dominant) return;

    if (resolvedPoints.length === 1) {
      map.setView([dominant.lat, dominant.lng], 16, { animate: false });
    } else {
      const targetZoom = dominant.count >= 50 ? 11 : dominant.count >= 10 ? 12 : 13;
      map.setView([dominant.lat, dominant.lng], targetZoom, { animate: false });
    }
    setCurrentZoom(Math.round(map.getZoom()));
    setActiveLocalityCity(dominant.city);
    setSelectedClusterNote({
      label: dominant.city,
      count: dominant.count,
    });
  }, [resolvedPoints, initialFocusListingId]);

  // Render cluster circles & price pins cleanly into the LayerGroup
  useEffect(() => {
    const group = layerGroupRef.current;
    const map = mapRef.current;
    if (!group || !map) return;

    group.clearLayers();

    for (const node of nodes) {
      if (node.kind === 'cluster') {
        const sizePx =
          node.count >= 200
            ? 64
            : node.count >= 50
            ? 56
            : node.count >= 15
            ? 48
            : 42;
        const allSale = node.saleCount === node.count;
        const ringBg = allSale
          ? 'bg-[#3040cc]/20'
          : node.count >= 50
          ? 'bg-[#ff4d36]/20'
          : 'bg-[#0f2342]/18';
        const circleBg = allSale
          ? 'bg-[#3040cc] hover:bg-[#2432a8]'
          : node.count >= 50
          ? 'bg-[#ff4d36] hover:bg-[#e63e28]'
          : 'bg-[#0f2342] hover:bg-[#1a3668]';
        const showLabel = Boolean(node.label) && (node.count >= 10 || currentZoom >= 12);
        const safeLabel = escapeHtml(node.label);
        const saleDotHtml =
          node.hasSale && !allSale
            ? `<span title="Incluye ${node.saleCount} en venta" class="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-[#3040cc] text-[8px] font-black text-white shadow-sm">V</span>`
            : '';

        const icon = L.divIcon({
          className: '',
          iconSize: [sizePx, sizePx],
          iconAnchor: [sizePx / 2, sizePx / 2],
          html: `
            <button
              type="button"
              aria-label="Ampliar zona ${safeLabel || 'seleccionada'} con ${node.count} anuncios"
              class="group relative flex items-center justify-center rounded-full ${ringBg} transition-transform duration-150 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-[#ff4d36] cursor-pointer"
              style="width:${sizePx}px;height:${sizePx}px;"
            >
              <span class="relative flex items-center justify-center rounded-full ${circleBg} border-2 border-white text-white font-extrabold tabular-nums shadow-md transition-colors"
                    style="width:${sizePx - 10}px;height:${sizePx - 10}px;font-size:${node.count >= 100 ? 13 : 14}px;">
                ${node.count}
                ${saleDotHtml}
              </span>
              ${
                showLabel
                  ? `<span class="pointer-events-none absolute top-full mt-1 whitespace-nowrap rounded-md border border-[#d6dee8] bg-white/95 px-2 py-0.5 text-[10.5px] font-extrabold text-[#0f2342] shadow-sm">${safeLabel}</span>`
                  : ''
              }
            </button>
          `,
        });

        const marker = L.marker([node.lat, node.lng], {
          icon,
          zIndexOffset: 200 + Math.min(500, node.count),
        });

        marker.on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          setSelectedListingId(null);
          setActiveLocalityCity(null);
          setSelectedClusterNote({
            label: node.label || 'esta zona',
            count: node.count,
          });
          flyToBoundsSafe(node.bounds, 18, 2);
        });

        marker.addTo(group);
      } else {
        const isSelected = node.listing.id === selectedListingId;
        const toneClass = isSelected
          ? 'bg-[#06143d] text-white border-[#ff4d36] ring-2 ring-[#ff4d36]/40 scale-110'
          : node.isSale
          ? 'bg-[#3040cc] text-white border-white hover:scale-105'
          : node.priceTone === 'green'
          ? 'bg-[#0b7a4b] text-white border-white hover:scale-105'
          : node.priceTone === 'orange'
          ? 'bg-[#ea580c] text-white border-white hover:scale-105'
          : 'bg-[#0073b7] text-white border-white hover:scale-105';
        const priceLabel = escapeHtml(formatPinPrice(node.listing.price));
        const safeRef = escapeHtml(formatRastreaReference(node.listing));

        const icon = L.divIcon({
          className: '',
          iconSize: [74, 28],
          iconAnchor: [37, 14],
          html: `
            <button
              type="button"
              aria-label="Ver anuncio ${safeRef} (${priceLabel})"
              class="flex h-7 min-w-[58px] items-center justify-center gap-1 whitespace-nowrap rounded-full border-2 px-2.5 text-[11px] font-extrabold tabular-nums shadow-md transition-transform duration-150 cursor-pointer ${toneClass}"
            >
              ${node.isSale ? '<span class="h-1.5 w-1.5 rounded-full bg-amber-300 shrink-0"></span>' : ''}
              <span>${priceLabel}</span>
            </button>
          `,
        });

        const marker = L.marker([node.lat, node.lng], {
          icon,
          zIndexOffset: isSelected ? 1000 : 100,
        });

        marker.on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          setSelectedClusterNote(null);
          setSelectedListingId(node.listing.id);
        });

        marker.addTo(group);
      }
    }
  }, [nodes, selectedListingId, currentZoom]);

  const handleResetView = () => {
    const map = mapRef.current;
    const dominant = getDominantLocalityCenter(resolvedPoints);
    if (map && dominant) {
      const targetZoom =
        resolvedPoints.length === 1
          ? 16
          : dominant.count >= 50
          ? 11
          : dominant.count >= 10
          ? 12
          : 13;
      map.flyTo([dominant.lat, dominant.lng], targetZoom, { duration: 0.45 });
      setActiveLocalityCity(dominant.city);
      setSelectedClusterNote({
        label: dominant.city,
        count: dominant.count,
      });
    } else {
      setActiveLocalityCity(null);
      setSelectedClusterNote(null);
    }
    setSelectedListingId(null);
  };

  const handleShowAllSpain = () => {
    const allBounds = computeBounds(resolvedPoints);
    if (allBounds) {
      flyToBoundsSafe(allBounds, 14);
    }
    setActiveLocalityCity(null);
    setSelectedClusterNote(null);
    setSelectedListingId(null);
  };

  const selectedIsSale = selectedListing ? isSaleListing(selectedListing) : false;
  const selectedAverage = selectedListing
    ? selectedIsSale
      ? priceStats.saleAveragePrice
      : selectedListing.type === 'Habitación'
      ? priceStats.roomAveragePrice
      : priceStats.rentalAveragePrice
    : null;
  const selectedComparison = selectedListing
    ? getPriceComparisonInfo(selectedListing.price, selectedAverage)
    : null;
  const selectedIsFavorite = selectedListing
    ? favoriteIds.includes(selectedListing.id)
    : false;

  const applyCircleOnZone = (lat: number, lng: number, radiusKm: number, label: string) => {
    const next: MapCircleFilter = {
      center: { lat, lng },
      radiusKm,
      label,
    };
    setCircleFilter(next);
    setCirclePanelOpen(true);
    setPickCenterMode(false);
    setSelectedListingId(null);
    setSelectedClusterNote(null);
    const map = mapRef.current;
    if (map) {
      const bounds = L.latLng(lat, lng).toBounds(radiusKm * 2000);
      map.flyToBounds(bounds, { padding: [48, 48], maxZoom: 15, duration: 0.45 });
    }
  };

  const handleToggleCirclePanel = () => {
    if (circlePanelOpen) {
      setCirclePanelOpen(false);
      setPickCenterMode(false);
      return;
    }
    setCirclePanelOpen(true);
    if (!circleFilter) {
      const map = mapRef.current;
      const center = map?.getCenter();
      const lat = center ? Number(center.lat.toFixed(6)) : 39.4699;
      const lng = center ? Number(center.lng.toFixed(6)) : -0.3763;
      setCircleFilter({
        center: { lat, lng },
        radiusKm: 3,
        label: 'Centro de la vista actual',
      });
    }
  };

  const handleClearCircleFilter = () => {
    setCircleFilter(null);
    setPickCenterMode(false);
    setSelectedClusterNote(null);
  };

  return (
    <div
      data-testid="listings-map-view"
      className="scroll-mt-24 overflow-hidden rounded-xl border border-[#dce3ec] bg-white shadow-[0_1px_2px_rgba(15,35,66,0.04)]"
    >
      {/* Top map toolbar: exact count, circle filter toggle & locality quick-jump chips */}
      <div className="border-b border-[#e6ecf2] bg-[#f8fafc] px-3.5 py-3 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f2342] px-2.5 py-1 text-xs font-extrabold text-white tabular-nums">
              <MapPin className="h-3.5 w-3.5 text-[#ff6b57]" aria-hidden="true" />
              <span>
                {activePoints.length}{' '}
                {circleFilter
                  ? `en el círculo (de ${listings.length})`
                  : activePoints.length === 1
                  ? 'resultado en el mapa'
                  : 'resultados en el mapa'}
              </span>
            </span>
            {!circleFilter && visibleInViewport !== activePoints.length && (
              <span className="text-xs font-semibold text-[#4f6278] tabular-nums">
                ({visibleInViewport} visibles en esta vista)
              </span>
            )}
            <span className="hidden text-xs font-medium text-[#64748b] xl:inline">
              Pulsa un círculo para ampliar, o activa el filtro por área para ver distancias a playa y salidas.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="map-circle-filter-toggle"
              onClick={handleToggleCirclePanel}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-extrabold transition-colors ${
                circleFilter || circlePanelOpen
                  ? 'border-[#ff4d36] bg-[#fff0ee] text-[#d62f1a]'
                  : 'border-[#0f2342] bg-white text-[#0f2342] hover:bg-[#0f2342] hover:text-white'
              }`}
            >
              <Target className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {circleFilter
                  ? `Área ${circleFilter.radiusKm} km`
                  : 'Filtrar por mapa'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleShowAllSpain}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#cfd6df] bg-white px-2.5 text-[11px] font-bold text-[#0f2342] transition-colors hover:bg-slate-50"
            >
              <Layers className="h-3.5 w-3.5 text-[#0073b7]" aria-hidden="true" />
              <span>Ver todo</span>
            </button>
            <button
              type="button"
              onClick={handleResetView}
              title="Centrar en la zona principal"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#cfd6df] bg-white px-2.5 text-[11px] font-bold text-[#0f2342] transition-colors hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#5c6f84]" aria-hidden="true" />
              <span className="hidden sm:inline">Centrar</span>
            </button>
            <button
              type="button"
              onClick={onSwitchToList}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#ff4d36] px-2.5 text-[11px] font-bold text-white transition-colors hover:bg-[#e63e28]"
            >
              <span>Ver lista</span>
            </button>
          </div>
        </div>

        {/* Interactive circle / radius & Valencia landmarks filter panel */}
        {circlePanelOpen && (
          <div
            data-testid="map-circle-filter-panel"
            className="mt-3 space-y-2.5 rounded-xl border border-[#ffcdc6] bg-[#fff5f3] p-3"
          >
            <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPickCenterMode((prev) => !prev)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold transition-colors ${
                    pickCenterMode
                      ? 'border-[#ff4d36] bg-[#ff4d36] text-white'
                      : 'border-[#cfd6df] bg-white text-[#0f2342] hover:bg-slate-50'
                  }`}
                >
                  <Target className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {pickCenterMode
                      ? 'Ahora pulsa un punto del mapa…'
                      : 'Elegir centro con clic'}
                  </span>
                </button>

                {circleFilter && (
                  <span className="text-[11px] font-bold text-[#7f1d1d] tabular-nums">
                    {circleFilteredPoints.length} de {listings.length} anuncios dentro de{' '}
                    <strong>{circleFilter.radiusKm.toLocaleString('es-ES')} km</strong>
                    {circleFilter.label ? ` · ${circleFilter.label}` : ''}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="map-circle-radius"
                  className="text-[11px] font-bold text-[#0f2342]"
                >
                  Radio:
                </label>
                <input
                  id="map-circle-radius"
                  type="range"
                  min={0.5}
                  max={30}
                  step={0.5}
                  value={circleFilter?.radiusKm ?? 3}
                  onChange={(e) => {
                    const nextRadius = Number(e.target.value) || 3;
                    if (circleFilter) {
                      setCircleFilter({ ...circleFilter, radiusKm: nextRadius });
                    } else {
                      const c = mapRef.current?.getCenter();
                      applyCircleOnZone(
                        c ? Number(c.lat.toFixed(6)) : 39.4699,
                        c ? Number(c.lng.toFixed(6)) : -0.3763,
                        nextRadius,
                        'Centro de la vista'
                      );
                    }
                  }}
                  className="h-2 w-28 accent-[#ff4d36] sm:w-36"
                />
                <div className="flex flex-wrap items-center gap-1">
                  {MAP_RADIUS_PRESETS_KM.map((km) => (
                    <button
                      key={km}
                      type="button"
                      onClick={() => {
                        if (circleFilter) {
                          setCircleFilter({ ...circleFilter, radiusKm: km });
                        } else {
                          const c = mapRef.current?.getCenter();
                          applyCircleOnZone(
                            c ? Number(c.lat.toFixed(6)) : 39.4699,
                            c ? Number(c.lng.toFixed(6)) : -0.3763,
                            km,
                            'Centro de la vista'
                          );
                        }
                      }}
                      className={`h-6 rounded px-1.5 text-[10px] font-bold tabular-nums transition-colors ${
                        circleFilter?.radiusKm === km
                          ? 'bg-[#ff4d36] text-white'
                          : 'border border-[#e2b4ad] bg-white text-[#0f2342] hover:border-[#ff4d36]'
                      }`}
                    >
                      {km} km
                    </button>
                  ))}
                </div>
                {circleFilter && (
                  <button
                    type="button"
                    onClick={handleClearCircleFilter}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[#fca5a5] bg-white px-2 text-[10.5px] font-bold text-[#b91c1c] hover:bg-[#fee2e2]"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    <span>Quitar círculo</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <span className="shrink-0 text-[11px] font-bold text-[#7f1d1d]">
                Zonas clave:
              </span>
              {VALENCIA_KEY_ZONES.map((zone) => {
                const active = circleFilter?.label === zone.label;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() =>
                      applyCircleOnZone(
                        zone.lat,
                        zone.lng,
                        circleFilter?.radiusKm ?? zone.defaultRadiusKm,
                        zone.label
                      )
                    }
                    className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11px] font-bold whitespace-nowrap transition-colors ${
                      active
                        ? 'border-[#ff4d36] bg-[#ff4d36] text-white'
                        : 'border-[#e2b4ad] bg-white text-[#0f2342] hover:border-[#ff4d36]'
                    }`}
                  >
                    <span>{zone.shortLabel}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[10.5px] text-[#7f1d1d]/90">
              Tip: también puedes arrastrar el punto rojo central directamente por el mapa para mover el círculo en tiempo real.
            </p>
          </div>
        )}

        {/* Locality quick-jump chips */}
        {topLocalities.length > 1 && (
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="shrink-0 text-[11px] font-bold text-[#5c6f84]">
              Ir a:
            </span>
            {topLocalities.map((loc) => {
              const isActive = activeLocalityCity === loc.city;
              return (
                <button
                  key={loc.city}
                  type="button"
                  onClick={() => {
                    setActiveLocalityCity(loc.city);
                    setSelectedClusterNote({
                      label: loc.city,
                      count: loc.count,
                    });
                    setSelectedListingId(null);
                    flyToBoundsSafe(loc.bounds, loc.city === 'València' ? 14 : 15);
                  }}
                  className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11px] font-bold whitespace-nowrap tabular-nums transition-colors ${
                    isActive
                      ? 'border-[#0f2342] bg-[#0f2342] text-white'
                      : 'border-[#d6dee8] bg-white text-[#0f2342] hover:border-[#0f2342]'
                  }`}
                >
                  <span>{loc.city}</span>
                  <span
                    className={`font-extrabold ${
                      isActive ? 'text-[#ffd2cc]' : 'text-[#ff4d36]'
                    }`}
                  >
                    {loc.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Map canvas container */}
      <div className="relative isolate h-[540px] w-full sm:h-[620px] lg:h-[680px]">
        <div
          ref={mapContainerRef}
          aria-label="Mapa interactivo de anuncios"
          className={`h-full w-full z-0 ${pickCenterMode ? 'cursor-crosshair' : ''}`}
        />

        {/* Custom Zoom +/- buttons */}
        <div className="absolute top-3 right-3 z-[400] flex flex-col overflow-hidden rounded-xl border border-[#cfd6df] bg-white shadow-md">
          <button
            type="button"
            aria-label="Acercar mapa"
            onClick={() => mapRef.current?.zoomIn()}
            className="flex h-9 w-9 items-center justify-center border-b border-[#e6ecf2] text-[#0f2342] transition-colors hover:bg-slate-50"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Alejar mapa"
            onClick={() => mapRef.current?.zoomOut()}
            className="flex h-9 w-9 items-center justify-center text-[#0f2342] transition-colors hover:bg-slate-50"
          >
            <Minus className="h-4 w-4" />
          </button>
        </div>

        {/* Zoom / segment status chip top-left */}
        <div className="pointer-events-none absolute top-3 left-3 z-[400] flex flex-col items-start gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6dee8] bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#0f2342] shadow-sm tabular-nums backdrop-blur-xs">
            <span>
              {currentZoom >= 17
                ? 'Vista individual por anuncio'
                : currentZoom >= 13
                ? 'Segmentado por barrios'
                : 'Segmentado por localidades'}
            </span>
            <span className="text-[#64748b]">· Zoom {currentZoom}</span>
          </span>
          {selectedClusterNote && !selectedListing && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#ffcdc6] bg-[#fff5f3]/95 px-2.5 py-1 text-[11px] font-bold text-[#b91c1c] shadow-sm tabular-nums">
              {selectedClusterNote.label}: {selectedClusterNote.count} anuncios
            </span>
          )}
        </div>

        {/* Empty state overlay when filters yield 0 results */}
        {listings.length === 0 && (
          <div className="absolute inset-0 z-[450] flex items-center justify-center bg-white/85 p-6 backdrop-blur-[1px]">
            <div className="max-w-sm rounded-xl border border-[#dce3ec] bg-white p-6 text-center shadow-lg">
              <p className="font-display text-base font-extrabold text-[#0f2342]">
                No hay anuncios en el mapa con estos filtros
              </p>
              <p className="mt-1.5 text-xs text-[#5c6f84]">
                Amplía tus filtros o vuelve a la lista para ver otras zonas.
              </p>
              <button
                type="button"
                onClick={onSwitchToList}
                className="mt-4 h-9 rounded-lg bg-[#ff4d36] px-4 text-xs font-bold text-white hover:bg-[#e63e28]"
              >
                Volver a la lista
              </button>
            </div>
          </div>
        )}

        {/* Selected listing floating preview card */}
        {selectedListing && (
          <div
            role="dialog"
            aria-label={`Vista previa del anuncio ${formatRastreaReference(selectedListing)}`}
            className="absolute right-3 bottom-[92px] left-3 z-[450] rounded-xl border border-[#cfd6df] bg-white p-3.5 shadow-xl sm:right-auto sm:bottom-4 sm:left-4 sm:w-[360px]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex h-6 items-center rounded-md border border-[#ffcdc6] bg-[#fff0ee] px-2 text-[11px] font-extrabold text-[#ff4d36]">
                  {selectedListing.type}
                </span>
                {selectedIsSale && (
                  <span className="inline-flex h-6 items-center rounded-md border border-[#c7d2fe] bg-[#eef2ff] px-2 text-[11px] font-extrabold text-[#3040cc] uppercase">
                    Venta
                  </span>
                )}
                <span className="font-mono text-[11px] font-bold text-[#64748b] tabular-nums">
                  {formatRastreaReference(selectedListing)}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onToggleFavorite(selectedListing.id)}
                  aria-label={
                    selectedIsFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'
                  }
                  className={`flex h-7 w-7 items-center justify-center rounded-lg border transition-colors ${
                    selectedIsFavorite
                      ? 'border-[#ffbdb5] bg-[#fff3f1] text-[#ff4d36]'
                      : 'border-[#dce3ec] bg-white text-[#5c6f84] hover:text-[#ff4d36]'
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${selectedIsFavorite ? 'fill-current' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedListingId(null)}
                  aria-label="Cerrar vista previa"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[#64748b] hover:bg-slate-100 hover:text-[#0f2342]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <h3 className="mt-2 line-clamp-2 font-display text-sm font-extrabold leading-snug text-[#06143d]">
              {generateListingTitle(selectedListing)}
            </h3>

            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <span className="font-display text-xl font-extrabold text-[#0f2342] tabular-nums">
                {selectedListing.price.toLocaleString('es-ES')} €
              </span>
              {!selectedIsSale && (
                <span className="text-xs font-medium text-[#5c6f84]">/ mes</span>
              )}
              {selectedComparison && (
                <span
                  className={`inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums ${
                    selectedComparison.direction === 'cheaper'
                      ? 'border-[#86efac] bg-[#ecfdf5] text-[#065f46]'
                      : selectedComparison.direction === 'expensive'
                      ? 'border-[#fdba74] bg-[#fff7ed] text-[#9a3412]'
                      : 'border-[#93c5fd] bg-[#eff6ff] text-[#1e40af]'
                  }`}
                >
                  {selectedComparison.direction === 'cheaper' && (
                    <ArrowBigDown className="h-3 w-3 fill-current" aria-hidden="true" />
                  )}
                  {selectedComparison.direction === 'expensive' && (
                    <ArrowBigUp className="h-3 w-3 fill-current" aria-hidden="true" />
                  )}
                  <span>{Math.abs(selectedComparison.percentDiff)} %</span>
                </span>
              )}
            </div>

            <p className="mt-1 text-xs font-semibold text-[#4f6278]">
              {selectedListing.neighborhood &&
              selectedListing.neighborhood.toLowerCase() !==
                selectedListing.city.toLowerCase()
                ? `${selectedListing.neighborhood} · ${selectedListing.city}`
                : `${selectedListing.city}, ${selectedListing.province}`}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-medium text-[#5c6f84] tabular-nums">
              {selectedListing.areaSqm > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Maximize2 className="h-3 w-3 text-[#7d8da0]" aria-hidden="true" />
                  {selectedListing.areaSqm} m²
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <BedDouble className="h-3 w-3 text-[#7d8da0]" aria-hidden="true" />
                {selectedListing.rooms}{' '}
                {selectedListing.rooms === 1 ? 'hab.' : 'habs.'}
              </span>
              <span className="inline-flex items-center gap-1">
                <Bath className="h-3 w-3 text-[#7d8da0]" aria-hidden="true" />
                {selectedListing.bathrooms}{' '}
                {selectedListing.bathrooms === 1 ? 'baño' : 'baños'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onOpenFullListing(selectedListing)}
              className="mt-3 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#ff4d36] px-4 text-xs font-extrabold tracking-wide text-white transition-colors hover:bg-[#e63e28]"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              <span>Ver anuncio completo</span>
            </button>
          </div>
        )}
      </div>

      {/* Compact legend bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e6ecf2] bg-white px-3.5 py-2 text-[11px] font-semibold text-[#5c6f84]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0b7a4b]" />
            Barato
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0073b7]" />
            En la media
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ea580c]" />
            Por encima
          </span>
          {priceStats.salesCount > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#3040cc]" />
              Venta
            </span>
          )}
        </div>
        <span className="text-[10.5px] text-[#7d8da0]">
          Ubicación orientativa por barrio / localidad
        </span>
      </div>

      {/* Filtered area results sorted by distance to circle center */}
      {circleFilter && (
        <div
          data-testid="map-circle-results-list"
          className="border-t border-[#dce3ec] bg-[#f8fafc] p-3.5 sm:p-4"
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-[#06143d] tabular-nums">
              Anuncios dentro del círculo ({circleFilteredPoints.length}) · ordenados del más cercano al más lejano
            </p>
            <button
              type="button"
              onClick={handleClearCircleFilter}
              className="text-[11px] font-bold text-[#b91c1c] hover:underline"
            >
              Mostrar todos ({listings.length})
            </button>
          </div>
          {circleFilteredPoints.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[#cbd5e1] bg-white px-4 py-3 text-center text-xs text-[#5c6f84]">
              No hay anuncios dentro de este radio. Prueba a ampliar los km o mover el círculo.
            </p>
          ) : (
            <div className="grid max-h-[280px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
              {circleFilteredPoints.slice(0, 24).map((entry) => {
                const l = entry.listing;
                const sale = isSaleListing(l);
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      setSelectedListingId(l.id);
                      mapRef.current?.flyTo([entry.lat, entry.lng], 17, { duration: 0.35 });
                    }}
                    className="flex items-start justify-between gap-2 rounded-lg border border-[#dce3ec] bg-white p-2.5 text-left transition-colors hover:border-[#ff4d36]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-[#06143d]">
                        {l.neighborhood || l.city}
                      </p>
                      <p className="truncate text-[11px] text-[#5c6f84]">
                        {l.type} · {l.city}
                      </p>
                      <p className="mt-1 text-[10.5px] font-bold text-[#0b7a4b] tabular-nums">
                        a {formatDistanceKm(entry.distanceKm ?? 0)} del centro
                      </p>
                    </div>
                    <span className="shrink-0 font-display text-xs font-extrabold text-[#0f2342] tabular-nums">
                      {formatPinPrice(l.price)}
                      {sale ? '' : '/m'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
