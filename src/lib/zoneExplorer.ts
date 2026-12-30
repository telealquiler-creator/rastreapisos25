export type ZonePoiCategoryId =
  | 'bus'
  | 'tram'
  | 'metro'
  | 'health'
  | 'park'
  | 'dog_park'
  | 'playground'
  | 'bank'
  | 'shopping_zone'
  | 'mall'
  | 'exit'
  | 'leisure';

export interface ZonePoiCategoryMeta {
  id: ZonePoiCategoryId;
  label: string;
  shortLabel: string;
  color: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  defaultActive: boolean;
  googleMapsQuery: string;
  fallbackName: string;
}

export interface ZonePoiItem {
  id: string;
  category: ZonePoiCategoryId;
  name: string;
  lat: number;
  lng: number;
  distanceMeters: number;
  walkMinutes: number;
  subtitle?: string;
}

export const ZONE_POI_CATEGORIES: ReadonlyArray<ZonePoiCategoryMeta> = [
  {
    id: 'bus',
    label: 'Paradas de autobús',
    shortLabel: 'Autobuses',
    color: '#dc2626',
    bgClass: 'bg-[#fef2f2]',
    textClass: 'text-[#991b1b]',
    borderClass: 'border-[#fecaca]',
    defaultActive: true,
    googleMapsQuery: 'parada de autobus',
    fallbackName: 'Parada de autobús',
  },
  {
    id: 'tram',
    label: 'Paradas de tranvía',
    shortLabel: 'Tranvía',
    color: '#ea580c',
    bgClass: 'bg-[#fff7ed]',
    textClass: 'text-[#9a3412]',
    borderClass: 'border-[#fed7aa]',
    defaultActive: true,
    googleMapsQuery: 'parada de tranvia',
    fallbackName: 'Parada de tranvía',
  },
  {
    id: 'metro',
    label: 'Paradas de metro / tren',
    shortLabel: 'Metro',
    color: '#2563eb',
    bgClass: 'bg-[#eff6ff]',
    textClass: 'text-[#1e40af]',
    borderClass: 'border-[#bfdbfe]',
    defaultActive: true,
    googleMapsQuery: 'estacion de metro',
    fallbackName: 'Estación de metro / Cercanías',
  },
  {
    id: 'health',
    label: 'Ambulatorios y hospitales',
    shortLabel: 'Salud',
    color: '#059669',
    bgClass: 'bg-[#ecfdf5]',
    textClass: 'text-[#065f46]',
    borderClass: 'border-[#a7f3d0]',
    defaultActive: true,
    googleMapsQuery: 'centro de salud ambulatorio hospital',
    fallbackName: 'Centro de salud / clínica',
  },
  {
    id: 'park',
    label: 'Parques y zonas verdes',
    shortLabel: 'Parques',
    color: '#16a34a',
    bgClass: 'bg-[#f0fdf4]',
    textClass: 'text-[#166534]',
    borderClass: 'border-[#bbf7d0]',
    defaultActive: true,
    googleMapsQuery: 'parque zona verde',
    fallbackName: 'Parque / zona verde',
  },
  {
    id: 'dog_park',
    label: 'Parques para mascotas',
    shortLabel: 'Mascotas',
    color: '#65a30d',
    bgClass: 'bg-[#f7fee7]',
    textClass: 'text-[#3f6212]',
    borderClass: 'border-[#d9f99d]',
    defaultActive: false,
    googleMapsQuery: 'parque para perros mascotas',
    fallbackName: 'Zona canina / pipican',
  },
  {
    id: 'playground',
    label: 'Parques infantiles',
    shortLabel: 'Infantiles',
    color: '#0891b2',
    bgClass: 'bg-[#ecfeff]',
    textClass: 'text-[#155e75]',
    borderClass: 'border-[#a5f3fc]',
    defaultActive: false,
    googleMapsQuery: 'parque infantil',
    fallbackName: 'Parque infantil',
  },
  {
    id: 'bank',
    label: 'Bancos y cajeros',
    shortLabel: 'Bancos',
    color: '#475569',
    bgClass: 'bg-[#f8fafc]',
    textClass: 'text-[#334155]',
    borderClass: 'border-[#cbd5e1]',
    defaultActive: false,
    googleMapsQuery: 'banco cajero automatico',
    fallbackName: 'Banco / cajero',
  },
  {
    id: 'shopping_zone',
    label: 'Zonas comerciales y súpers',
    shortLabel: 'Comercios',
    color: '#7c3aed',
    bgClass: 'bg-[#f5f3ff]',
    textClass: 'text-[#5b21b6]',
    borderClass: 'border-[#ddd6fe]',
    defaultActive: false,
    googleMapsQuery: 'supermercado tienda comercio',
    fallbackName: 'Comercio / supermercado',
  },
  {
    id: 'mall',
    label: 'Centros comerciales',
    shortLabel: 'C. Comercial',
    color: '#9333ea',
    bgClass: 'bg-[#faf5ff]',
    textClass: 'text-[#6b21a8]',
    borderClass: 'border-[#e9d5ff]',
    defaultActive: true,
    googleMapsQuery: 'centro comercial',
    fallbackName: 'Centro comercial',
  },
  {
    id: 'exit',
    label: 'Salidas de Valencia / autovías',
    shortLabel: 'Salidas',
    color: '#0f2342',
    bgClass: 'bg-[#eef2f6]',
    textClass: 'text-[#06143d]',
    borderClass: 'border-[#cbd5e1]',
    defaultActive: true,
    googleMapsQuery: 'acceso autovia salida Valencia V-30 CV-35 A-3 A-7',
    fallbackName: 'Enlace / salida de autovía',
  },
  {
    id: 'leisure',
    label: 'Zonas de ocio y restauración',
    shortLabel: 'Ocio',
    color: '#d97706',
    bgClass: 'bg-[#fffbeb]',
    textClass: 'text-[#92400e]',
    borderClass: 'border-[#fde68a]',
    defaultActive: false,
    googleMapsQuery: 'restaurantes bares ocio cine',
    fallbackName: 'Zona de ocio / restauración',
  },
];

export const ZONE_POI_CATEGORY_MAP: Record<ZonePoiCategoryId, ZonePoiCategoryMeta> =
  ZONE_POI_CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat.id] = cat;
      return acc;
    },
    {} as Record<ZonePoiCategoryId, ZonePoiCategoryMeta>
  );

export function createEmptyPoiBuckets(): Record<ZonePoiCategoryId, ZonePoiItem[]> {
  return {
    bus: [],
    tram: [],
    metro: [],
    health: [],
    park: [],
    dog_park: [],
    playground: [],
    bank: [],
    shopping_zone: [],
    mall: [],
    exit: [],
    leisure: [],
  };
}

export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function formatDistanceLabel(meters: number): string {
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
}

export function buildOverpassQuery(lat: number, lng: number, radiusMeters: number): string {
  const r = Math.max(300, Math.min(2500, Math.round(radiusMeters)));
  const exitRadius = Math.max(r, 2200);
  const coord = `${lat.toFixed(5)},${lng.toFixed(5)}`;
  return `[out:json][timeout:12];
(
  node["highway"="bus_stop"](around:${r},${coord});
  node["railway"="tram_stop"](around:${r},${coord});
  node["railway"~"^(station|subway_entrance)$"](around:${Math.max(r, 1200)},${coord});
  node["station"="subway"](around:${Math.max(r, 1200)},${coord});
  nwr["amenity"~"^(hospital|clinic|doctors)$"](around:${Math.max(r, 1200)},${coord});
  nwr["leisure"="park"](around:${r},${coord});
  nwr["leisure"="dog_park"](around:${Math.max(r, 1200)},${coord});
  nwr["leisure"="playground"](around:${r},${coord});
  node["amenity"~"^(bank|atm)$"](around:${r},${coord});
  nwr["shop"~"^(supermarket|department_store|convenience|bakery)$"](around:${r},${coord});
  nwr["shop"="mall"](around:${Math.max(r, 2000)},${coord});
  node["highway"="motorway_junction"](around:${exitRadius},${coord});
  nwr["amenity"~"^(restaurant|cafe|cinema|theatre|bar)$"](around:${r},${coord});
);
out center 180;`;
}

export interface OverpassRawElement {
  type?: string;
  id?: number | string;
  lat?: number;
  lon?: number;
  center?: { lat?: number; lon?: number };
  tags?: Record<string, string | undefined>;
}

export function classifyOverpassElement(
  el: OverpassRawElement
): ZonePoiCategoryId | null {
  const tags = el.tags || {};
  if (tags.highway === 'bus_stop') return 'bus';
  if (tags.railway === 'tram_stop') return 'tram';
  if (
    tags.station === 'subway' ||
    tags.railway === 'subway_entrance' ||
    tags.railway === 'station'
  ) {
    return 'metro';
  }
  if (
    tags.amenity === 'hospital' ||
    tags.amenity === 'clinic' ||
    tags.amenity === 'doctors'
  ) {
    return 'health';
  }
  if (tags.leisure === 'dog_park') return 'dog_park';
  if (tags.leisure === 'playground') return 'playground';
  if (tags.leisure === 'park') return 'park';
  if (tags.amenity === 'bank' || tags.amenity === 'atm') return 'bank';
  if (tags.shop === 'mall') return 'mall';
  if (
    tags.shop === 'supermarket' ||
    tags.shop === 'department_store' ||
    tags.shop === 'convenience' ||
    tags.shop === 'bakery'
  ) {
    return 'shopping_zone';
  }
  if (tags.highway === 'motorway_junction') return 'exit';
  if (
    tags.amenity === 'restaurant' ||
    tags.amenity === 'cafe' ||
    tags.amenity === 'cinema' ||
    tags.amenity === 'theatre' ||
    tags.amenity === 'bar'
  ) {
    return 'leisure';
  }
  return null;
}

export function parseOverpassResponse(
  payload: { elements?: OverpassRawElement[] } | null | undefined,
  centerLat: number,
  centerLng: number,
  maxPerCategory = 10
): Record<ZonePoiCategoryId, ZonePoiItem[]> {
  const buckets = createEmptyPoiBuckets();
  const seenKeys = new Set<string>();
  const elements = Array.isArray(payload?.elements) ? payload.elements : [];

  for (const el of elements) {
    const category = classifyOverpassElement(el);
    if (!category) continue;
    const lat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
    const lng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
    if (typeof lat !== 'number' || typeof lng !== 'number') continue;

    const tags = el.tags || {};
    const meta = ZONE_POI_CATEGORY_MAP[category];
    const refPart = tags.ref ? `Salida ${tags.ref}` : '';
    const rawName =
      tags.name ||
      tags['name:es'] ||
      tags.operator ||
      tags.brand ||
      refPart ||
      meta.fallbackName;
    const cleanName = rawName.trim() || meta.fallbackName;

    const dedupeKey = `${category}:${cleanName.toLowerCase()}:${lat.toFixed(4)}:${lng.toFixed(4)}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    const distanceMeters = haversineDistanceMeters(centerLat, centerLng, lat, lng);
    const walkMinutes = Math.max(1, Math.round(distanceMeters / 80));

    buckets[category].push({
      id: `${el.type || 'node'}-${el.id ?? dedupeKey}`,
      category,
      name: cleanName,
      lat,
      lng,
      distanceMeters,
      walkMinutes,
      subtitle: tags.ref && tags.name ? `Ref. ${tags.ref}` : tags.operator || undefined,
    });
  }

  for (const cat of ZONE_POI_CATEGORIES) {
    buckets[cat.id] = buckets[cat.id]
      .sort((a, b) => a.distanceMeters - b.distanceMeters)
      .slice(0, maxPerCategory);
  }

  return buckets;
}

const nearbyPoiCache = new Map<string, Record<ZonePoiCategoryId, ZonePoiItem[]>>();

export async function fetchNearbyPois(
  lat: number,
  lng: number,
  radiusMeters = 1000,
  options?: { signal?: AbortSignal; forceRefresh?: boolean }
): Promise<Record<ZonePoiCategoryId, ZonePoiItem[]>> {
  const cacheKey = `${lat.toFixed(4)},${lng.toFixed(4)}:${radiusMeters}`;
  if (!options?.forceRefresh && nearbyPoiCache.has(cacheKey)) {
    return nearbyPoiCache.get(cacheKey)!;
  }

  const query = buildOverpassQuery(lat, lng, radiusMeters);
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: `data=${encodeURIComponent(query)}`,
    signal: options?.signal,
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const json = await res.json();
  const parsed = parseOverpassResponse(json, lat, lng, 10);
  nearbyPoiCache.set(cacheKey, parsed);
  return parsed;
}

export function buildGoogleMapsPlaceUrl(
  query: string,
  lat: number,
  lng: number
): string {
  const q = encodeURIComponent(query.trim());
  return `https://www.google.com/maps/search/${q}/@${lat.toFixed(5)},${lng.toFixed(5)},15z`;
}

export function buildGoogleMapsStreetUrl(input: {
  street?: string;
  streetNumber?: string;
  neighborhood?: string;
  city?: string;
  province?: string;
  lat: number;
  lng: number;
}): string {
  const parts = [
    input.street
      ? input.streetNumber
        ? `${input.street}, ${input.streetNumber}`
        : input.street
      : '',
    input.neighborhood || '',
    input.city || 'València',
    input.province || 'Valencia',
    'España',
  ].filter(Boolean);
  if (parts.length === 0) {
    return `https://www.google.com/maps/search/?api=1&query=${input.lat.toFixed(5)},${input.lng.toFixed(5)}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.join(', '))}`;
}

export interface StreetZoneInsight {
  displayTitle: string;
  roadKindLabel: string;
  characterSummary: string;
  streetChecklist: string[];
  exitConnectionsTip: string;
  ctaCopy: string;
}

export function buildStreetZoneInsight(input: {
  street?: string;
  neighborhood?: string;
  city?: string;
  province?: string;
  isSale?: boolean;
}): StreetZoneInsight {
  const street = (input.street || '').trim();
  const neighborhood = (input.neighborhood || '').trim();
  const city = (input.city || 'València').trim();
  const province = (input.province || 'Valencia').trim();
  const lower = street.toLowerCase();

  let roadKindLabel = 'Calle residencial y de barrio';
  let characterSummary = street
    ? `Ubicado en ${street}, en el entorno de ${neighborhood || city}. Ideal para comprobar servicios a pie, horas de luz y nivel de ruido al visitar el inmueble.`
    : `Ubicación en ${neighborhood || city} (${province}). Abre el mapa interactivo para situar paradas, parques, comercios y accesos principales a tu alrededor.`;

  if (/^(av|av\.|avenida|avinguda|gran v[ií]a|bulevar|blasco ib[aá][nñ]ez)/i.test(lower)) {
    roadKindLabel = 'Avenida principal bien comunicada';
    characterSummary = `${street} es una vía amplia con gran conexión de transporte público y comercio a pie de calle. Conviene fijarse en la orientación y el aislamiento de las ventanas si el piso da a la fachada principal.`;
  } else if (/^(pl|pl\.|plaza|pla[cç]a)/i.test(lower)) {
    roadKindLabel = 'Plaza con vida vecinal y terrazas';
    characterSummary = `${street} ofrece espacio abierto, luz natural y ambiente de barrio en torno a la plaza. Muy cómoda para familias y quienes disfrutan bajando a tomar un café; revisa actividad de terrazas por la noche.`;
  } else if (/^(paseo|passeig|alameda|mar[ií]timo)/i.test(lower)) {
    roadKindLabel = 'Paseo abierto y agradable para caminar';
    characterSummary = `${street} destaca por sus zonas peatonales, vistas despejadas y acceso directo a paseos y carriles bici. Una ubicación muy cotizada tanto para vivir todo el año como para revalorización.`;
  } else if (/^(ronda|camino|cam[ií]|carretera|crta)/i.test(lower)) {
    roadKindLabel = 'Eje de conexión y salida rápida';
    characterSummary = `${street} facilita los desplazamientos en coche hacia las rondas, polígonos y salidas de la ciudad. Excelente opción si te mueves a diario fuera del centro.`;
  } else if (/^(calle|carrer|c\/)/i.test(lower)) {
    roadKindLabel = 'Calle urbana consolidada';
    characterSummary = `${street} forma parte del tejido cotidiano de ${neighborhood || city}, habitualmente con comercios de proximidad, farmacias y paradas de autobús o metro a pocos minutos andando.`;
  }

  const exitConnectionsTip =
    city.toLowerCase().includes('val') || province.toLowerCase().includes('val')
      ? 'Desde esta zona puedes enlazar con las principales salidas de Valencia: V-30 (circunvalación sur/puerto), A-3 (Madrid y aeropuerto), V-21 (playas del norte y Castellón), CV-35 (Pista de Ademuz) y A-7 / AP-7 (eje mediterráneo).'
      : `Consulta en la pestaña «Mapa y cerca» los enlaces de autovía y carreteras principales alrededor de ${city}.`;

  const ctaCopy = input.isSale
    ? `Comprar en ${neighborhood || city} combina más de 300 días de sol, fuerte demanda de alquiler todo el año y una red consolidada de parques, transporte y cultura mediterránea.`
    : `Vivir de alquiler en ${neighborhood || city} te permite disfrutar a pie de una ciudad plana, luminosa, con gran ambiente de terrazas, mar y parques a pocos minutos.`;

  return {
    displayTitle: street || neighborhood || city,
    roadKindLabel,
    characterSummary,
    streetChecklist: [
      'Comprueba orientación (este/sur para sol de mañana; evita oeste sin toldo en verano).',
      'Revisa en la pestaña «Mapa y cerca» la distancia real a metro, tranvía, autobús y ambulatorio.',
      'Date una vuelta a pie al atardecer para medir ruido, tráfico y facilidad de aparcamiento.',
    ],
    exitConnectionsTip,
    ctaCopy,
  };
}

export interface ValenciaActivityCategory {
  id: string;
  seasonTag: string;
  title: string;
  subtitle: string;
  highlights: string[];
  accentBg: string;
  accentText: string;
}

export const VALENCIA_ACTIVITIES: ReadonlyArray<ValenciaActivityCategory> = [
  {
    id: 'fallas',
    seasonTag: 'Marzo · Patrimonio UNESCO',
    title: 'Las Fallas',
    subtitle:
      'La fiesta más icónica del Mediterráneo: arte efímero, pólvora, música de banda y barrios volcados en la calle.',
    highlights: [
      'Mascletàs diarias a las 14:00 h en la Plaza del Ayuntamiento (1–19 de marzo).',
      'Monumentos falleros en cada barrio, Ofrenda de Flores y la mágica Nit del Foc.',
      'La Cremà del 19 de marzo convierte la ciudad en un espectáculo inolvidable.',
    ],
    accentBg: 'bg-[#fff5f3]',
    accentText: 'text-[#c8321e]',
  },
  {
    id: 'fiestas',
    seasonTag: 'Todo el año',
    title: 'Fiestas y tradiciones',
    subtitle:
      'Calendario festivo vibrante en la ciudad y en sus barrios marineros y pueblos cercanos.',
    highlights: [
      'Gran Fira de Juliol y la célebre Batalla de Flores en la Alameda.',
      'Noche de San Juan (23 de junio) con hogueras y música junto al mar.',
      'Semana Santa Marinera en El Cabanyal y Fiestas del 9 d’Octubre.',
    ],
    accentBg: 'bg-[#fffbeb]',
    accentText: 'text-[#92400e]',
  },
  {
    id: 'conciertos',
    seasonTag: 'Música y cultura viva',
    title: 'Conciertos y festivales',
    subtitle:
      'Una agenda musical de primer nivel tanto al aire libre como en grandes recintos.',
    highlights: [
      'Festival de les Arts en la Ciudad de las Artes y las Ciencias y Concerts de Vivers.',
      'Conciertos y grandes eventos internacionales en el nuevo Roig Arena y La Marina.',
      'Ópera y sinfónicas en el Palau de les Arts y el Palau de la Música.',
    ],
    accentBg: 'bg-[#f5f3ff]',
    accentText: 'text-[#5b21b6]',
  },
  {
    id: 'naturaleza',
    seasonTag: '300+ días de sol',
    title: 'Deporte, Turia y playa',
    subtitle:
      'Pocas capitales europeas te dejan correr por un parque de 9 km y bañarte en el mar el mismo día.',
    highlights: [
      'Jardín del Turia: carril bici, running, fútbol, yoga y el Parque Gulliver para peques.',
      'Playas urbanas de la Malvarrosa, Cabanyal y Patacona, más dunas vírgenes en El Saler.',
      'Atardeceres en barca por la Albufera y el Maratón de Valencia cada diciembre.',
    ],
    accentBg: 'bg-[#ecfdf5]',
    accentText: 'text-[#065f46]',
  },
  {
    id: 'gastronomia',
    seasonTag: 'Sabor mediterráneo',
    title: 'Gastronomía y mercados',
    subtitle:
      'Cultura de terraza, producto fresco de huerta y uno de los mayores atractivos para residentes.',
    highlights: [
      'La auténtica paella valenciana, fideuà y el clásico «esmorzaret» de media mañana.',
      'Horchata artesana con fartons en Alboraia y vermú en Mercado Central y de Colón.',
      'Rutas gastronómicas de autor y cafés de especialidad en Russafa, Carmen y Cabanyal.',
    ],
    accentBg: 'bg-[#fff7ed]',
    accentText: 'text-[#9a3412]',
  },
  {
    id: 'familia',
    seasonTag: 'Planes para todas las edades',
    title: 'Ocio familiar y patrimonio',
    subtitle:
      'Ideal para venir con niños, pareja o recibir visitas todo el año sin aburrirte nunca.',
    highlights: [
      'Ciudad de las Artes y las Ciencias, Oceanogràfic y Museo Príncipe Felipe.',
      'Bioparc en el Parque de Cabecera y el gran Parc Central con zonas infantiles.',
      'Torres de Serranos, Lonja de la Seda (UNESCO) y museos como el IVAM o Bombas Gens.',
    ],
    accentBg: 'bg-[#eff6ff]',
    accentText: 'text-[#1e40af]',
  },
];
