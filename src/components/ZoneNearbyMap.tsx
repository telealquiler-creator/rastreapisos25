import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
} from 'lucide-react';
import {
  ZONE_POI_CATEGORIES,
  ZONE_POI_CATEGORY_MAP,
  ZonePoiCategoryId,
  ZonePoiItem,
  buildGoogleMapsPlaceUrl,
  buildGoogleMapsStreetUrl,
  buildOverpassQuery,
  createEmptyPoiBuckets,
  formatDistanceLabel,
  parseOverpassResponse,
} from '../lib/zoneExplorer';

interface ZoneNearbyMapProps {
  lat: number;
  lng: number;
  street?: string;
  streetNumber?: string;
  neighborhood?: string;
  city?: string;
  province?: string;
}

const RADIUS_OPTIONS = [600, 1000, 1800] as const;
type RadiusOption = (typeof RADIUS_OPTIONS)[number];

const poiCache = new Map<string, Record<ZonePoiCategoryId, ZonePoiItem[]>>();

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getDefaultActiveCategories(): Set<ZonePoiCategoryId> {
  return new Set(ZONE_POI_CATEGORIES.filter((c) => c.defaultActive).map((c) => c.id));
}

export function ZoneNearbyMap({
  lat,
  lng,
  street,
  streetNumber,
  neighborhood,
  city,
  province,
}: ZoneNearbyMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const poiLayerRef = useRef<L.LayerGroup | null>(null);
  const radiusCircleRef = useRef<L.Circle | null>(null);

  const [radiusMeters, setRadiusMeters] = useState<RadiusOption>(1000);
  const [activeCategories, setActiveCategories] = useState<Set<ZonePoiCategoryId>>(
    () => getDefaultActiveCategories()
  );
  const [buckets, setBuckets] = useState<Record<ZonePoiCategoryId, ZonePoiItem[]>>(
    () => createEmptyPoiBuckets()
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const streetGoogleMapsUrl = useMemo(
    () =>
      buildGoogleMapsStreetUrl({
        street,
        streetNumber,
        neighborhood,
        city,
        province,
        lat,
        lng,
      }),
    [street, streetNumber, neighborhood, city, province, lat, lng]
  );

  // Initialize Leaflet map once per coordinate change
  useEffect(() => {
    if (!containerRef.current) return;
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 15,
      minZoom: 12,
      maxZoom: 19,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const safeLabel = escapeHtml(street || neighborhood || city || 'Ubicación del anuncio');
    const homeIcon = L.divIcon({
      className: '',
      iconSize: [34, 34],
      iconAnchor: [17, 17],
      html: `
        <div class="flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-white bg-[#ff4d36] text-[13px] font-black text-white shadow-lg" title="${safeLabel}">
          ★
        </div>
      `,
    });

    L.marker([lat, lng], { icon: homeIcon, zIndexOffset: 1000 })
      .bindPopup(
        `<div class="text-xs font-sans"><p class="font-extrabold text-[#06143d]">${safeLabel}</p><p class="text-[#475569] mt-0.5">Ubicación orientativa del anuncio</p></div>`
      )
      .addTo(map);

    radiusCircleRef.current = L.circle([lat, lng], {
      radius: radiusMeters,
      color: '#06143d',
      weight: 1.5,
      dashArray: '5,6',
      fillColor: '#0073b7',
      fillOpacity: 0.06,
    }).addTo(map);

    poiLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const timer = window.setTimeout(() => map.invalidateSize(), 120);
    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      poiLayerRef.current = null;
      radiusCircleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng, street, neighborhood, city]);

  // Update radius circle visually
  useEffect(() => {
    const circle = radiusCircleRef.current;
    const map = mapRef.current;
    if (!circle || !map) return;
    circle.setRadius(radiusMeters);
    const zoomForRadius = radiusMeters <= 600 ? 15 : radiusMeters <= 1000 ? 14 : 13;
    map.setView([lat, lng], zoomForRadius, { animate: true });
  }, [radiusMeters, lat, lng]);

  // Fetch live POIs from OpenStreetMap Overpass API with caching & graceful fallback
  useEffect(() => {
    const cacheKey = `${lat.toFixed(4)},${lng.toFixed(4)}:${radiusMeters}`;
    if (retryToken === 0 && poiCache.has(cacheKey)) {
      setBuckets(poiCache.get(cacheKey)!);
      setLoading(false);
      setErrorMsg(null);
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 11000);
    setLoading(true);
    setErrorMsg(null);

    const query = buildOverpassQuery(lat, lng, radiusMeters);
    fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        const parsed = parseOverpassResponse(json, lat, lng, 10);
        poiCache.set(cacheKey, parsed);
        setBuckets(parsed);
        setLoading(false);
      })
      .catch(() => {
        if (controller.signal.aborted) {
          setErrorMsg(
            'El mapa en directo ha tardado demasiado. Usa los enlaces directos de Google Maps de abajo para consultar cada servicio al instante.'
          );
        } else {
          setErrorMsg(
            'No se pudieron cargar las paradas y servicios en directo ahora mismo. Puedes abrir cada categoría directamente en Google Maps.'
          );
        }
        setLoading(false);
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
      });

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [lat, lng, radiusMeters, retryToken]);

  // Draw active POI markers onto Leaflet layer
  useEffect(() => {
    const layer = poiLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    for (const cat of ZONE_POI_CATEGORIES) {
      if (!activeCategories.has(cat.id)) continue;
      for (const item of buckets[cat.id]) {
        const safeName = escapeHtml(item.name);
        const safeCat = escapeHtml(cat.label);
        const distLabel = escapeHtml(formatDistanceLabel(item.distanceMeters));
        const gmapsLink = buildGoogleMapsPlaceUrl(item.name, item.lat, item.lng);

        const markerIcon = L.divIcon({
          className: '',
          iconSize: [22, 22],
          iconAnchor: [11, 11],
          html: `<div style="width:18px;height:18px;border-radius:9999px;background:${cat.color};border:2px solid #ffffff;box-shadow:0 1px 5px rgba(6,20,61,0.35);"></div>`,
        });

        L.marker([item.lat, item.lng], { icon: markerIcon })
          .bindPopup(
            `<div style="font-family:system-ui,sans-serif;min-width:170px;">
              <div style="font-size:10px;font-weight:800;color:${cat.color};text-transform:uppercase;">${safeCat}</div>
              <div style="font-size:13px;font-weight:800;color:#06143d;margin-top:2px;">${safeName}</div>
              <div style="font-size:11px;color:#475569;margin-top:2px;">A ${distLabel} · ~${item.walkMinutes} min a pie</div>
              <a href="${escapeHtml(gmapsLink)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;font-size:11px;font-weight:700;color:#0073b7;text-decoration:underline;">Abrir en Google Maps ↗</a>
            </div>`
          )
          .addTo(layer);
      }
    }
  }, [buckets, activeCategories]);

  const toggleCategory = (id: ZonePoiCategoryId) => {
    setActiveCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    setActiveCategories(new Set(ZONE_POI_CATEGORIES.map((c) => c.id)));
  };

  const handleSelectTransportAndHealth = () => {
    setActiveCategories(new Set(['bus', 'tram', 'metro', 'health', 'exit']));
  };

  const activeItems = useMemo(() => {
    const rows: ZonePoiItem[] = [];
    for (const cat of ZONE_POI_CATEGORIES) {
      if (!activeCategories.has(cat.id)) continue;
      rows.push(...buckets[cat.id].slice(0, 3));
    }
    return rows.sort((a, b) => a.distanceMeters - b.distanceMeters).slice(0, 18);
  }, [buckets, activeCategories]);

  const totalFound = useMemo(
    () =>
      ZONE_POI_CATEGORIES.reduce((sum, cat) => sum + buckets[cat.id].length, 0),
    [buckets]
  );

  return (
    <div className="space-y-4" data-testid="zone-nearby-map">
      {/* Top bar: radius + quick presets + Google Maps link */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce3ec] bg-white p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-extrabold text-[#06143d]">Radio:</span>
          {RADIUS_OPTIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRadiusMeters(r)}
              className={`h-7 rounded-lg px-2.5 text-[11px] font-extrabold transition-colors tabular-nums ${
                radiusMeters === r
                  ? 'bg-[#06143d] text-white'
                  : 'border border-[#d6dee8] bg-[#f8fafc] text-[#334155] hover:border-[#06143d]'
              }`}
            >
              {r < 1000 ? `${r} m` : `${(r / 1000).toFixed(1).replace('.', ',')} km`}
            </button>
          ))}
          <button
            type="button"
            onClick={handleSelectAll}
            className="h-7 rounded-lg border border-[#d6dee8] bg-white px-2.5 text-[11px] font-bold text-[#0f2342] hover:bg-[#f8fafc]"
          >
            Ver todo
          </button>
          <button
            type="button"
            onClick={handleSelectTransportAndHealth}
            className="h-7 rounded-lg border border-[#d6dee8] bg-white px-2.5 text-[11px] font-bold text-[#0f2342] hover:bg-[#f8fafc]"
          >
            Transporte y salud
          </button>
        </div>

        <a
          href={streetGoogleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#0073b7] px-3 text-[11.5px] font-extrabold text-white transition-colors hover:bg-[#005e96]"
        >
          <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Abrir calle en Google Maps</span>
          <ExternalLink className="h-3 w-3 opacity-85" aria-hidden="true" />
        </a>
      </div>

      {/* Category filter chips (exact 12 categories requested) */}
      <div className="flex flex-wrap gap-1.5">
        {ZONE_POI_CATEGORIES.map((cat) => {
          const active = activeCategories.has(cat.id);
          const count = buckets[cat.id].length;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={active}
              onClick={() => toggleCategory(cat.id)}
              className={`inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold transition-colors ${
                active
                  ? `${cat.bgClass} ${cat.textClass} ${cat.borderClass}`
                  : 'border-[#dce3ec] bg-white text-[#64748b] hover:border-[#94a3b8] hover:text-[#0f2342]'
              }`}
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: active ? cat.color : '#cbd5e1' }}
                aria-hidden="true"
              />
              <span>{cat.shortLabel}</span>
              <span className="font-extrabold tabular-nums opacity-80">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Interactive Leaflet Map */}
      <div className="relative isolate overflow-hidden rounded-2xl border border-[#dce3ec] bg-white">
        <div
          ref={containerRef}
          aria-label="Mapa de servicios y transporte cercanos a esta calle"
          className="h-[300px] w-full sm:h-[360px]"
        />
        {loading && (
          <div className="absolute top-3 right-3 z-[400] inline-flex items-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-white/95 px-2.5 py-1.5 text-[11px] font-bold text-[#06143d] shadow-sm">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0073b7]" aria-hidden="true" />
            <span>Buscando qué hay cerca...</span>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#fde68a] bg-[#fffbeb] px-3.5 py-2.5 text-xs text-[#92400e]">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </span>
          <button
            type="button"
            onClick={() => setRetryToken((prev) => prev + 1)}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#fcd34d] bg-white px-2.5 text-[11px] font-bold text-[#92400e] hover:bg-[#fef3c7]"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            <span>Reintentar</span>
          </button>
        </div>
      )}

      {/* Nearest highlights list */}
      <div className="rounded-xl border border-[#dce3ec] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eef2f6] pb-2.5">
          <h3 className="text-xs font-extrabold tracking-wide text-[#06143d] uppercase">
            Lo más cercano encontrado en OpenStreetMap ({totalFound})
          </h3>
          <span className="text-[11px] font-medium text-[#64748b]">
            Tiempos orientativos a pie
          </span>
        </div>

        {activeItems.length === 0 ? (
          <p className="py-3 text-xs text-[#5c6f84]">
            {loading
              ? 'Cargando paradas, parques, ambulatorios, comercios y salidas cercanas...'
              : 'Activa alguna categoría arriba o amplía el radio a 1,8 km. También puedes buscar cualquier servicio directamente en Google Maps abajo.'}
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {activeItems.map((item) => {
              const cat = ZONE_POI_CATEGORY_MAP[item.category];
              return (
                <a
                  key={item.id}
                  href={buildGoogleMapsPlaceUrl(item.name, item.lat, item.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start justify-between gap-2 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-2.5 text-left transition-colors hover:border-[#0073b7] hover:bg-[#eff6ff]"
                >
                  <div className="min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase ${cat.textClass}`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: cat.color }}
                        aria-hidden="true"
                      />
                      {cat.shortLabel}
                    </span>
                    <p className="mt-0.5 truncate text-xs font-bold text-[#06143d]">
                      {item.name}
                    </p>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className="text-[11px] font-extrabold text-[#06143d]">
                      {formatDistanceLabel(item.distanceMeters)}
                    </p>
                    <p className="text-[10px] text-[#64748b]">~{item.walkMinutes} min</p>
                  </div>
                </a>
              );
            })}
          </div>
        )}
      </div>

      {/* Direct Google Maps quick search grid for every single requested category */}
      <div className="rounded-xl border border-[#dce3ec] bg-white p-4">
        <p className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#06143d] uppercase">
          <MapPin className="h-3.5 w-3.5 text-[#ff4d36]" aria-hidden="true" />
          <span>Buscar directamente en Google Maps junto a esta calle</span>
        </p>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
          {ZONE_POI_CATEGORIES.map((cat) => (
            <a
              key={cat.id}
              href={buildGoogleMapsPlaceUrl(cat.googleMapsQuery, lat, lng)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-1.5 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-2 text-[11px] font-bold text-[#0f2342] transition-colors hover:border-[#0073b7] hover:bg-[#eff6ff] hover:text-[#0073b7]"
            >
              <span className="truncate">{cat.shortLabel}</span>
              <ExternalLink className="h-3 w-3 shrink-0 opacity-60" aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
