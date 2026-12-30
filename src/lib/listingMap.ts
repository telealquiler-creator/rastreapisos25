import { PropertyListing } from '../types';
import {
  PriceTone,
  getPriceTone,
  isSaleListing,
} from './listingFilters';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface MapBounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

export interface ResolvedListingPoint {
  listing: PropertyListing;
  lat: number;
  lng: number;
  precision: 'neighborhood' | 'city' | 'province';
  priceTone: PriceTone;
  isSale: boolean;
}

export interface MapClusterNode {
  kind: 'cluster';
  id: string;
  count: number;
  lat: number;
  lng: number;
  bounds: MapBounds;
  label: string;
  minPrice: number;
  maxPrice: number;
  hasSale: boolean;
  saleCount: number;
  roomCount: number;
  rentalCount: number;
  listings: PropertyListing[];
}

export interface MapPinNode {
  kind: 'pin';
  id: string;
  lat: number;
  lng: number;
  listing: PropertyListing;
  priceTone: PriceTone;
  isSale: boolean;
}

export type MapRenderNode = MapClusterNode | MapPinNode;

export function normalizeGeoKey(raw?: string): string {
  return (raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^area\s+de\s+/i, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Coordinates for all cities/localities present in the catalog (plus major Valencia & Spain hubs)
const CITY_COORDS: Record<string, [number, number]> = {
  valencia: [39.4699, -0.3763],
  'valencia ciudad': [39.4699, -0.3763],
  'puerto de sagunto': [39.6548, -0.2216],
  sagunto: [39.6798, -0.2784],
  burjassot: [39.5092, -0.4119],
  gandia: [38.9667, -0.1833],
  torrent: [39.4371, -0.4655],
  mislata: [39.4754, -0.4184],
  alzira: [39.1506, -0.435],
  cullera: [39.165, -0.2529],
  sueca: [39.2028, -0.3114],
  xativa: [38.9889, -0.5192],
  moncada: [39.5453, -0.3944],
  paterna: [39.5029, -0.4407],
  'oliva playa de oliva': [38.9197, -0.1194],
  oliva: [38.9197, -0.1194],
  tavernes: [39.0736, -0.2662],
  'tavernes de la valldigna': [39.0736, -0.2662],
  'canet d en berenguer': [39.6795, -0.2039],
  xirivella: [39.4655, -0.4272],
  alfafar: [39.4231, -0.3894],
  puig: [39.5917, -0.3036],
  'el puig': [39.5917, -0.3036],
  manises: [39.4914, -0.4622],
  alaquas: [39.4578, -0.4608],
  ontinyent: [38.8217, -0.6061],
  aldaia: [39.465, -0.4619],
  silla: [39.3619, -0.4114],
  carcaixent: [39.1232, -0.4519],
  lliria: [39.6264, -0.5944],
  catarroja: [39.4033, -0.4028],
  picassent: [39.3636, -0.4594],
  'quart de poblet': [39.4836, -0.4425],
  alginet: [39.2614, -0.4694],
  algemesi: [39.1897, -0.4369],
  massanassa: [39.4092, -0.3983],
  rafelbunyol: [39.5881, -0.3358],
  carlet: [39.2256, -0.5208],
  benetusser: [39.4258, -0.3967],
  'la pobla de vallbona': [39.5917, -0.5531],
  'playa de farnals': [39.5668, -0.2856],
  'la pobla de farnals': [39.5786, -0.3264],
  godella: [39.5197, -0.4119],
  pucol: [39.6161, -0.3017],
  cheste: [39.4956, -0.6836],
  picanya: [39.4356, -0.4353],
  albuixech: [39.5453, -0.3211],
  xeraco: [39.0319, -0.2147],
  massamagrell: [39.5711, -0.3328],
  'san antonio de benageber': [39.5614, -0.4992],
  'villanueva de castellon': [39.0772, -0.5133],
  vinalesa: [39.5389, -0.3711],
  sollana: [39.2764, -0.3814],
  bunol: [39.4197, -0.7897],
  benaguasil: [39.5936, -0.585],
  barxeta: [39.0197, -0.4197],
  gilet: [39.6786, -0.3228],
  paiporta: [39.4281, -0.4183],
  'collado villalba': [40.6352, -4.0063],
  'l alcudia': [39.1967, -0.5067],
  godelleta: [39.4219, -0.6853],
  'riba roja de turia': [39.5475, -0.5681],
  montroy: [39.3389, -0.6131],
  almarda: [39.6967, -0.1939],
  chiva: [39.4733, -0.7186],
  pontevedra: [42.431, -8.6444],
  vigo: [42.2406, -8.7207],
  marin: [42.3924, -8.7037],
  ponteareas: [42.1753, -8.5044],
  'a estrada': [42.6889, -8.4872],
  redondela: [42.2833, -8.6094],
  sanxenxo: [42.4006, -8.8069],
  tui: [42.0472, -8.6444],
  yatova: [39.3867, -0.8086],
  'la pobla del duc': [38.9022, -0.4167],
  'tavernes blanques': [39.5064, -0.3622],
  foios: [39.5389, -0.3547],
  sedavi: [39.4264, -0.3847],
  chelva: [39.7478, -0.9972],
  pedralba: [39.6042, -0.7267],
  beneixida: [39.0564, -0.5469],
  'l olleria': [38.9114, -0.5486],
  betera: [39.5936, -0.4619],
  'alfara de algimia': [39.7564, -0.3544],
  'l eliana': [39.5667, -0.5286],
  macastre: [39.3811, -0.785],
  alboraya: [39.5017, -0.3506],
  favara: [39.1264, -0.2928],
  montserrat: [39.3589, -0.6022],
  albal: [39.3964, -0.415],
  'alfara del patriarca': [39.5453, -0.3853],
  olocau: [39.7003, -0.5314],
  benifaio: [39.2869, -0.4272],
  naquera: [39.6581, -0.4244],
  alcacer: [39.3694, -0.4453],
  alcasser: [39.3694, -0.4453],
  serra: [39.685, -0.4289],
  emperador: [39.5553, -0.3408],
  montaberner: [38.8903, -0.4914],
  daimus: [38.9692, -0.1558],
  quartell: [39.7381, -0.2644],
  'benifairo de les valls': [39.7294, -0.2669],
  salem: [38.8539, -0.3817],
  carricola: [38.8406, -0.4717],
  miramar: [38.9519, -0.1419],
  ador: [38.9181, -0.225],
  almassera: [39.5122, -0.3556],
  'lugar nuevo de fenollet': [38.9439, -0.4644],
  rocafort: [39.5319, -0.4094],
  potries: [38.9153, -0.1939],
  bolbaite: [39.0628, -0.6744],
  'la granja de la costera': [38.9967, -0.5567],
  'villar del arzobispo': [39.7311, -0.8256],
  enguera: [38.9794, -0.6889],
  faura: [39.7278, -0.2611],
  requena: [39.4883, -1.1003],
  turis: [39.39, -0.7106],
  utiel: [39.5664, -1.2044],
  piles: [38.9403, -0.1325],
  'albalat de la ribera': [39.2014, -0.3867],
  museros: [39.5664, -0.3408],
  alberique: [39.1167, -0.5206],
  alberic: [39.1167, -0.5206],
  almussafes: [39.2903, -0.4136],
  'venta del moro': [39.4828, -1.3567],
  masalaves: [39.1411, -0.5214],
  massalaves: [39.1411, -0.5214],
  benisano: [39.6131, -0.5778],
  'la pobla llarga': [39.0844, -0.4761],
  alcublas: [39.7969, -0.7031],
  navarres: [39.1011, -0.6928],
  estivella: [39.7117, -0.3472],
  ayora: [39.0586, -1.0572],
  villalonga: [38.8842, -0.2089],
  tuejar: [39.7636, -1.04],
  albaida: [38.8422, -0.52],
  corbera: [39.1583, -0.3547],
  vilamarxant: [39.5692, -0.6225],
  guadasuar: [39.1886, -0.4783],
  guadassuar: [39.1886, -0.4783],
  'torres torres': [39.7444, -0.3567],
  ademuz: [40.0642, -1.2856],
  beniparrell: [39.3819, -0.4114],
  'llosa de ranes': [39.0197, -0.5333],
  xeresa: [39.0089, -0.2175],
  riola: [39.1972, -0.3333],
  'aielo de malferit': [38.8781, -0.5917],
  manuel: [39.0531, -0.4931],
  catadau: [39.2756, -0.5686],
  'casas bajas': [40.0233, -1.2625],
  beniganim: [38.9439, -0.4436],
  'aras de los olmos': [39.9242, -1.1325],
  'albalat dels sorells': [39.5439, -0.3472],
  'sot de chera': [39.6222, -0.9103],
  mogente: [38.8744, -0.7525],
  moixent: [38.8744, -0.7525],
  'albalat dels tarongers': [39.7022, -0.3367],
  alborache: [39.3922, -0.7747],
  chera: [39.5917, -0.9717],
  camporrobles: [39.6478, -1.3972],
  benimodo: [39.2133, -0.5289],
  palmera: [38.9417, -0.1517],
  'algimia de alfara': [39.7522, -0.3622],
  benirredra: [38.9617, -0.1931],
  'adzaneta de albaida': [38.8342, -0.4969],
  'atzaneta dalbaida': [38.8342, -0.4969],
  'real de montroy': [39.3364, -0.6061],
  bellreguard: [38.9453, -0.1636],
  casinos: [39.7003, -0.7081],
  jarafuel: [39.1394, -1.0736],
  'rafol de salem': [38.8664, -0.3975],
  sellent: [39.0319, -0.5889],
  petres: [39.6836, -0.3092],
  'simat de la valldigna': [39.0439, -0.3106],
  'l alcudia de crespins': [38.9722, -0.5919],
  'alcudia de crespins': [38.9722, -0.5919],
  'polinya de xuquer': [39.1956, -0.3697],
  andilla: [39.8358, -0.8139],
  alpuente: [39.8764, -1.0125],
  bellus: [38.9453, -0.4864],
  llutxent: [38.9419, -0.3567],
  'san juan de enova': [39.0708, -0.4867],
  'castello de rugat': [38.8758, -0.3822],
  meliana: [39.5289, -0.3489],
  crecente: [42.1525, -8.2233],
  grove: [42.4958, -8.865],
  'o grove': [42.4958, -8.865],
  'vilagarcia de arousa': [42.5961, -8.7647],
  madrid: [40.4168, -3.7038],
  barcelona: [41.3874, 2.1686],
  alicante: [38.3452, -0.481],
  castellon: [39.9864, -0.0513],
  sevilla: [37.3891, -5.9845],
  malaga: [36.7213, -4.4214],
  murcia: [37.9922, -1.1307],
  zaragoza: [41.6488, -0.8891],
};

// Accurate coordinates for all 70 València neighborhoods
const VALENCIA_NEIGHBORHOOD_COORDS: Record<string, [number, number]> = {
  aiora: [39.4648, -0.3433],
  benimaclet: [39.4857, -0.3596],
  'el cabanyal': [39.4682, -0.3292],
  'el cabanyal el canyamelar': [39.4658, -0.3302],
  russafa: [39.4622, -0.3712],
  ruzafa: [39.4622, -0.3712],
  benicalap: [39.4945, -0.3917],
  'nou benicalap': [39.4982, -0.3965],
  'ciutat jardi': [39.4718, -0.3472],
  'els orriols': [39.4926, -0.3694],
  'nou moles': [39.4715, -0.4024],
  'l amistat': [39.4735, -0.3536],
  mestalla: [39.4748, -0.3599],
  tormos: [39.4876, -0.3792],
  'gran via': [39.4666, -0.3688],
  monteolivete: [39.4573, -0.3642],
  torrefiel: [39.4948, -0.3765],
  marxalenes: [39.4864, -0.3863],
  patraix: [39.4601, -0.3935],
  'sant marcelli': [39.4468, -0.3924],
  'playa de la malvarrosa': [39.4783, -0.3249],
  malilla: [39.4494, -0.3752],
  'sant francesc': [39.4694, -0.3754],
  'el mercat': [39.4732, -0.3794],
  arrancapins: [39.4652, -0.3849],
  'l hort de senabre': [39.4526, -0.3862],
  'tres forques': [39.4662, -0.4046],
  'el botanic': [39.476, -0.3858],
  'el grau': [39.4609, -0.3356],
  'la creu del grau': [39.4605, -0.3452],
  'la seu': [39.4764, -0.3752],
  'la bega baixa': [39.4774, -0.3502],
  'l illa perduda': [39.4685, -0.3411],
  'la raiosa': [39.4582, -0.3856],
  'la roqueta': [39.4656, -0.3802],
  natzaret: [39.4496, -0.3367],
  benimamet: [39.5015, -0.4222],
  'sant antoni': [39.4847, -0.3712],
  albors: [39.4686, -0.3514],
  'el calvari': [39.4865, -0.3958],
  morvedre: [39.4828, -0.3756],
  'en corts': [39.4566, -0.3719],
  'el carme': [39.4785, -0.3804],
  'el saler': [39.3858, -0.3338],
  'penya roja': [39.4614, -0.3522],
  'sant pau': [39.4846, -0.4044],
  'el pilar': [39.4737, -0.3832],
  trinitat: [39.4821, -0.3692],
  'na rovella': [39.4543, -0.3652],
  'ciutat fallera': [39.4981, -0.3905],
  'cami fondo': [39.4642, -0.3519],
  'la petxina': [39.4728, -0.3917],
  betero: [39.4754, -0.3396],
  'la carrasca': [39.4796, -0.3442],
  'el pla del remei': [39.4689, -0.3694],
  'la creu coberta': [39.4495, -0.3849],
  'jaume roig': [39.4809, -0.3629],
  'ciutat de les arts i les ciencies': [39.4555, -0.3524],
  'castellar oliveral': [39.4272, -0.3622],
  'ciutat universitaria': [39.4773, -0.3566],
  'la llum': [39.4718, -0.4112],
  'cami real': [39.4418, -0.3904],
  'camins al grau': [39.4646, -0.3448],
  'l olivereta': [39.4687, -0.406],
  carpesa: [39.5142, -0.3768],
  borboto: [39.5162, -0.3935],
  'la punta': [39.4478, -0.3522],
  'vara de quart': [39.4616, -0.4084],
  'la torre': [39.4281, -0.3939],
  'les tendetes': [39.4832, -0.3869],
  rascanya: [39.494, -0.374],
};

const PROVINCE_COORDS: Record<string, [number, number]> = {
  valencia: [39.4699, -0.3763],
  alicante: [38.3452, -0.481],
  castellon: [39.9864, -0.0513],
  madrid: [40.4168, -3.7038],
  barcelona: [41.3874, 2.1686],
  pontevedra: [42.431, -8.6444],
  sevilla: [37.3891, -5.9845],
  malaga: [36.7213, -4.4214],
  murcia: [37.9922, -1.1307],
  zaragoza: [41.6488, -0.8891],
};

/**
 * Resolves deterministic, geographically accurate coordinates for a listing.
 * Applies a subtle deterministic spiral offset per listing so co-located pins
 * fan out cleanly when zoomed in and remain individually clickable.
 */
export function resolveListingCoords(
  listing: Pick<PropertyListing, 'id' | 'reference' | 'neighborhood' | 'city' | 'province'>
): { lat: number; lng: number; precision: 'neighborhood' | 'city' | 'province' } {
  const nbKey = normalizeGeoKey(listing.neighborhood);
  const cityKey = normalizeGeoKey(listing.city);
  const provKey = normalizeGeoKey(listing.province);

  let base: [number, number] | undefined;
  let precision: 'neighborhood' | 'city' | 'province' = 'province';

  if (cityKey === 'valencia' || cityKey === 'valencia ciudad') {
    if (VALENCIA_NEIGHBORHOOD_COORDS[nbKey]) {
      base = VALENCIA_NEIGHBORHOOD_COORDS[nbKey];
      precision = 'neighborhood';
    }
  }

  if (!base && CITY_COORDS[cityKey]) {
    base = CITY_COORDS[cityKey];
    precision = 'city';
  }

  if (!base && CITY_COORDS[nbKey]) {
    base = CITY_COORDS[nbKey];
    precision = 'city';
  }

  if (!base && VALENCIA_NEIGHBORHOOD_COORDS[nbKey]) {
    base = VALENCIA_NEIGHBORHOOD_COORDS[nbKey];
    precision = 'neighborhood';
  }

  if (!base) {
    base = PROVINCE_COORDS[provKey] || [39.4699, -0.3763];
    precision = 'province';
  }

  // Subtle deterministic spiral dispersion so listings in the same area don't stack identically
  const seed = hashSeed(`${listing.id}|${listing.reference}|${nbKey}`);
  const angle = ((seed % 360) * Math.PI) / 180;
  const maxRadiusDeg = precision === 'neighborhood' ? 0.0026 : precision === 'city' ? 0.0042 : 0.008;
  const radialFactor = Math.sqrt(((seed >>> 8) % 1000) / 1000);
  const r = Math.max(0.00028, radialFactor * maxRadiusDeg);
  const latOffset = r * Math.sin(angle);
  const lngOffset = (r * Math.cos(angle)) / Math.cos((base[0] * Math.PI) / 180);

  return {
    lat: Number((base[0] + latOffset).toFixed(6)),
    lng: Number((base[1] + lngOffset).toFixed(6)),
    precision,
  };
}

export function resolveListingsForMap(
  listings: ReadonlyArray<PropertyListing>,
  averages: {
    roomAveragePrice: number | null;
    rentalAveragePrice: number | null;
    saleAveragePrice: number | null;
  }
): ResolvedListingPoint[] {
  return listings.map((listing) => {
    const coords = resolveListingCoords(listing);
    const isSale = isSaleListing(listing);
    const avg = isSale
      ? averages.saleAveragePrice
      : listing.type === 'Habitación'
      ? averages.roomAveragePrice
      : averages.rentalAveragePrice;
    return {
      listing,
      lat: coords.lat,
      lng: coords.lng,
      precision: coords.precision,
      priceTone: getPriceTone(listing.price, avg, isSale),
      isSale,
    };
  });
}

function latLngToWorldPixel(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const scale = 256 * Math.pow(2, zoom);
  const sinLat = Math.max(-0.9999, Math.min(0.9999, Math.sin((lat * Math.PI) / 180)));
  const x = ((lng + 180) / 360) * scale;
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

function getClusterRadiusPx(zoom: number): number {
  if (zoom <= 8) return 96;
  if (zoom <= 10) return 86;
  if (zoom <= 11) return 76;
  if (zoom <= 12) return 70;
  if (zoom <= 13) return 64;
  if (zoom <= 14) return 58;
  if (zoom <= 15) return 52;
  if (zoom === 16) return 38;
  return 0; // zoom >= 17 shows every single listing individually
}

function pickTopLabel(
  listings: ReadonlyArray<PropertyListing>,
  preferNeighborhood: boolean,
  forceAreaSuffix = false
): string {
  const counts = new Map<string, number>();
  const distinctCities = new Set<string>();
  for (const item of listings) {
    const cityClean = (item.city || '').replace(/^Área de\s+/i, '').trim();
    if (cityClean) distinctCities.add(cityClean);
    const raw = preferNeighborhood
      ? item.neighborhood && item.neighborhood !== 'Zona sin especificar'
        ? item.neighborhood
        : item.city
      : item.city || item.neighborhood;
    const label = (raw || '').replace(/^Área de\s+/i, '').trim();
    if (!label) continue;
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  let best = '';
  let bestCount = -1;
  for (const [label, count] of counts.entries()) {
    if (count > bestCount) {
      best = label;
      bestCount = count;
    }
  }
  if (!best) return '';
  if (!preferNeighborhood && forceAreaSuffix && distinctCities.size > 1) {
    return `${best} y zona`;
  }
  return best;
}

export function computeBounds(points: ReadonlyArray<GeoPoint>): MapBounds | null {
  if (points.length === 0) return null;
  let south = Infinity;
  let north = -Infinity;
  let west = Infinity;
  let east = -Infinity;
  for (const p of points) {
    if (p.lat < south) south = p.lat;
    if (p.lat > north) north = p.lat;
    if (p.lng < west) west = p.lng;
    if (p.lng > east) east = p.lng;
  }
  return { south, west, north, east };
}

/**
 * Computes initial map bounds centered on the densest geographic cluster
 * (e.g., Valencia & metro area) so distant outliers don't zoom the initial view out
 * to the whole country. Users can always press "Ver todo" to frame 100% of listings.
 */
export function computeFocusedInitialBounds(
  points: ReadonlyArray<ResolvedListingPoint>
): MapBounds | null {
  if (points.length === 0) return null;
  if (points.length <= 20) return computeBounds(points);

  const lats = points.map((p) => p.lat).sort((a, b) => a - b);
  const lngs = points.map((p) => p.lng).sort((a, b) => a - b);
  const medianLat = lats[Math.floor(lats.length / 2)];
  const medianLng = lngs[Math.floor(lngs.length / 2)];

  const nearby = points.filter(
    (p) => Math.abs(p.lat - medianLat) <= 1.2 && Math.abs(p.lng - medianLng) <= 1.2
  );
  return computeBounds(nearby.length >= Math.max(1, points.length * 0.5) ? nearby : points);
}

/**
 * Fast, deterministic zoom-aware spatial clustering that:
 * - Preserves exact total listing count across all zoom levels.
 * - Groups into locality circles at low/medium zoom and neighborhood circles deeper in.
 * - Exposes every individual listing pin at zoom >= 17 so every ad is clickable.
 */
export function clusterMapPoints(
  points: ReadonlyArray<ResolvedListingPoint>,
  zoom: number
): MapRenderNode[] {
  const safeZoom = Math.max(4, Math.min(19, Math.round(zoom)));
  const radiusPx = getClusterRadiusPx(safeZoom);

  if (radiusPx <= 0 || points.length <= 1) {
    return points.map((p) => ({
      kind: 'pin',
      id: `pin-${p.listing.id}`,
      lat: p.lat,
      lng: p.lng,
      listing: p.listing,
      priceTone: p.priceTone,
      isSale: p.isSale,
    }));
  }

  // Grid-bucketed greedy clustering for O(n) smoothness even with thousands of listings
  const projected = points.map((p) => ({
    point: p,
    px: latLngToWorldPixel(p.lat, p.lng, safeZoom),
  }));

  const cellSize = radiusPx;
  const grid = new Map<string, number[]>();
  interface MutableBucket {
    items: ResolvedListingPoint[];
    sumX: number;
    sumY: number;
    sumLat: number;
    sumLng: number;
  }
  const buckets: MutableBucket[] = [];

  for (const { point, px } of projected) {
    const cx = Math.floor(px.x / cellSize);
    const cy = Math.floor(px.y / cellSize);

    let bestBucketIdx = -1;
    let bestDistSq = radiusPx * radiusPx;

    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        const candidates = grid.get(`${cx + dx}:${cy + dy}`);
        if (!candidates) continue;
        for (const bIdx of candidates) {
          const b = buckets[bIdx];
          const avgX = b.sumX / b.items.length;
          const avgY = b.sumY / b.items.length;
          const dSq = (px.x - avgX) ** 2 + (px.y - avgY) ** 2;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestBucketIdx = bIdx;
          }
        }
      }
    }

    if (bestBucketIdx !== -1) {
      const b = buckets[bestBucketIdx];
      b.items.push(point);
      b.sumX += px.x;
      b.sumY += px.y;
      b.sumLat += point.lat;
      b.sumLng += point.lng;
    } else {
      const idx = buckets.length;
      buckets.push({
        items: [point],
        sumX: px.x,
        sumY: px.y,
        sumLat: point.lat,
        sumLng: point.lng,
      });
      const key = `${cx}:${cy}`;
      const arr = grid.get(key);
      if (arr) arr.push(idx);
      else grid.set(key, [idx]);
    }
  }

  const preferNeighborhood = safeZoom >= 13;
  const nodes: MapRenderNode[] = [];

  for (let i = 0; i < buckets.length; i += 1) {
    const b = buckets[i];
    if (b.items.length === 1) {
      const only = b.items[0];
      nodes.push({
        kind: 'pin',
        id: `pin-${only.listing.id}`,
        lat: only.lat,
        lng: only.lng,
        listing: only.listing,
        priceTone: only.priceTone,
        isSale: only.isSale,
      });
      continue;
    }

    const lat = b.sumLat / b.items.length;
    const lng = b.sumLng / b.items.length;
    const listings = b.items.map((x) => x.listing);
    const bounds = computeBounds(b.items) || {
      south: lat,
      west: lng,
      north: lat,
      east: lng,
    };

    let minPrice = Infinity;
    let maxPrice = -Infinity;
    let saleCount = 0;
    let roomCount = 0;
    let rentalCount = 0;
    for (const item of b.items) {
      if (item.listing.price < minPrice) minPrice = item.listing.price;
      if (item.listing.price > maxPrice) maxPrice = item.listing.price;
      if (item.isSale) saleCount += 1;
      else if (item.listing.type === 'Habitación') roomCount += 1;
      else rentalCount += 1;
    }

    nodes.push({
      kind: 'cluster',
      id: `cluster-${safeZoom}-${i}-${listings[0].id}`,
      count: b.items.length,
      lat,
      lng,
      bounds,
      label: pickTopLabel(listings, preferNeighborhood, !preferNeighborhood),
      minPrice,
      maxPrice,
      hasSale: saleCount > 0,
      saleCount,
      roomCount,
      rentalCount,
      listings,
    });
  }

  // When multiple clusters at zoom < 13 share the exact same city label (e.g. València split across grid cells),
  // switch those duplicate labels to their top neighborhood so users see distinct zones immediately.
  if (!preferNeighborhood) {
    const labelFreq = new Map<string, number>();
    for (const n of nodes) {
      if (n.kind !== 'cluster' || !n.label) continue;
      labelFreq.set(n.label, (labelFreq.get(n.label) || 0) + 1);
    }
    for (const n of nodes) {
      if (n.kind !== 'cluster' || !n.label) continue;
      if ((labelFreq.get(n.label) || 0) > 1) {
        const subLabel = pickTopLabel(n.listings, true, false);
        if (subLabel) n.label = subLabel;
      }
    }
  }

  return nodes;
}

export interface LocalitySummary {
  city: string;
  count: number;
  bounds: MapBounds;
}

export function getTopLocalitiesForMap(
  points: ReadonlyArray<ResolvedListingPoint>,
  limit = 7
): LocalitySummary[] {
  const byCity = new Map<string, ResolvedListingPoint[]>();
  for (const p of points) {
    const city = (p.listing.city || '').trim();
    if (!city) continue;
    const arr = byCity.get(city);
    if (arr) arr.push(p);
    else byCity.set(city, [p]);
  }
  const result: LocalitySummary[] = [];
  for (const [city, items] of byCity.entries()) {
    const bounds = computeBounds(items);
    if (!bounds) continue;
    result.push({ city, count: items.length, bounds });
  }
  return result.sort((a, b) => b.count - a.count).slice(0, limit);
}

export interface DominantLocalityCenter {
  city: string;
  count: number;
  lat: number;
  lng: number;
  bounds: MapBounds;
}

/**
 * Finds the locality with the highest number of listings (e.g., València ciudad)
 * and computes its exact geographic centroid so the map centers straight on it.
 */
export function getDominantLocalityCenter(
  points: ReadonlyArray<ResolvedListingPoint>
): DominantLocalityCenter | null {
  if (points.length === 0) return null;
  const byCity = new Map<string, ResolvedListingPoint[]>();
  for (const p of points) {
    const city = (p.listing.city || '').trim() || 'Desconocida';
    const arr = byCity.get(city);
    if (arr) arr.push(p);
    else byCity.set(city, [p]);
  }
  let topCity = '';
  let topItems: ResolvedListingPoint[] = [];
  for (const [city, items] of byCity.entries()) {
    if (items.length > topItems.length) {
      topCity = city;
      topItems = items;
    }
  }
  if (topItems.length === 0) return null;
  const bounds = computeBounds(topItems);
  if (!bounds) return null;

  let sumLat = 0;
  let sumLng = 0;
  for (const p of topItems) {
    sumLat += p.lat;
    sumLng += p.lng;
  }
  return {
    city: topCity,
    count: topItems.length,
    lat: sumLat / topItems.length,
    lng: sumLng / topItems.length,
    bounds,
  };
}

export interface MapCircleFilter {
  center: GeoPoint;
  radiusKm: number;
  label?: string;
}

export interface KeyMapZone {
  id: string;
  label: string;
  shortLabel: string;
  lat: number;
  lng: number;
  defaultRadiusKm: number;
}

export const VALENCIA_KEY_ZONES: ReadonlyArray<KeyMapZone> = [
  {
    id: 'centro',
    label: 'Centro / Ayuntamiento',
    shortLabel: 'Centro',
    lat: 39.4699,
    lng: -0.3763,
    defaultRadiusKm: 2,
  },
  {
    id: 'playa',
    label: 'Playa (Malvarrosa / Cabanyal)',
    shortLabel: 'Playa',
    lat: 39.473,
    lng: -0.3249,
    defaultRadiusKm: 2.5,
  },
  {
    id: 'entrada_norte',
    label: 'Entrada Norte (V-21 / Puçol)',
    shortLabel: 'Entrada Norte',
    lat: 39.52,
    lng: -0.342,
    defaultRadiusKm: 4,
  },
  {
    id: 'salida_sur',
    label: 'Salida Sur (V-30 / Pista de Silla)',
    shortLabel: 'Salida Sur',
    lat: 39.4235,
    lng: -0.391,
    defaultRadiusKm: 4,
  },
  {
    id: 'salida_oeste',
    label: 'Salida Oeste / A-3 (Aeropuerto)',
    shortLabel: 'A-3 / Aeropuerto',
    lat: 39.4893,
    lng: -0.4816,
    defaultRadiusKm: 5,
  },
  {
    id: 'universidades',
    label: 'Universidades (UPV / UV)',
    shortLabel: 'Universidades',
    lat: 39.4812,
    lng: -0.3453,
    defaultRadiusKm: 2,
  },
  {
    id: 'ciutat_arts',
    label: 'Ciudad de las Artes / Turia',
    shortLabel: 'Artes / Turia',
    lat: 39.4549,
    lng: -0.3505,
    defaultRadiusKm: 2,
  },
];

export const MAP_RADIUS_PRESETS_KM: ReadonlyArray<number> = [1, 2, 3, 5, 10, 20];

const EARTH_RADIUS_KM = 6371;

export function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}

export function formatDistanceKm(km: number): string {
  if (!Number.isFinite(km) || km < 0) return '—';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(km >= 10 ? 0 : 1).replace('.', ',')} km`;
}

export function filterPointsWithinCircle(
  points: ReadonlyArray<ResolvedListingPoint>,
  circle: MapCircleFilter | null
): Array<ResolvedListingPoint & { distanceKm?: number }> {
  if (!circle || !Number.isFinite(circle.radiusKm) || circle.radiusKm <= 0) {
    return [...points];
  }
  const inside: Array<ResolvedListingPoint & { distanceKm: number }> = [];
  for (const p of points) {
    const distanceKm = haversineDistanceKm(circle.center, { lat: p.lat, lng: p.lng });
    if (distanceKm <= circle.radiusKm) {
      inside.push({ ...p, distanceKm });
    }
  }
  inside.sort((a, b) => a.distanceKm - b.distanceKm);
  return inside;
}


