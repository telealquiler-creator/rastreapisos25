export interface ListingStatusFlags {
  isFavorite?: boolean;
  isContacted: boolean;
  hasWhatsAppMessage?: boolean;
  isDiscarded: boolean;
  isUnavailable: boolean;
  isRented: boolean;
}

export interface HideStatusFilters {
  onlyFavorites: boolean;
  hideContacted: boolean;
  hideDiscarded: boolean;
  hideUnavailable: boolean;
}

export function shouldShowListingByStatus(
  status: ListingStatusFlags,
  filters: HideStatusFilters
): boolean {
  if (status.isRented) return false;
  if (filters.onlyFavorites && !status.isFavorite) return false;
  if (filters.hideContacted && status.isContacted && !status.hasWhatsAppMessage) {
    return false;
  }
  if (filters.hideDiscarded && status.isDiscarded) return false;
  if (filters.hideUnavailable && status.isUnavailable) return false;
  return true;
}

export function normalizeHideStatusFilters(
  raw: Record<string, unknown>
): HideStatusFilters {
  const legacyShow = raw.showContacted;
  const hideContacted =
    typeof raw.hideContacted === 'boolean'
      ? raw.hideContacted
      : legacyShow === 'no'
      ? true
      : false;

  return {
    onlyFavorites:
      typeof raw.onlyFavorites === 'boolean' ? raw.onlyFavorites : false,
    hideContacted,
    hideDiscarded:
      typeof raw.hideDiscarded === 'boolean' ? raw.hideDiscarded : false,
    hideUnavailable:
      typeof raw.hideUnavailable === 'boolean' ? raw.hideUnavailable : false,
  };
}

const GENERIC_OWNER_LABELS = new Set<string>([
  'particular',
  'propietario',
  'propietaria',
  'anunciante',
  'usuario',
  'desconocido',
  'sin',
]);

const COMPOUND_FIRST_PREFIXES = new Set<string>([
  'ana', 'angel', 'antonio', 'carlos', 'clara', 'edgar', 'enrique',
  'francisco', 'gloria', 'jesus', 'johan', 'jorge', 'jose', 'juan',
  'julio', 'luis', 'luz', 'ma', 'mª', 'manuel', 'mar', 'mari', 'maria',
  'mauricio', 'miguel', 'paola', 'pedro', 'rafael', 'ramon', 'rosa',
  'ruby', 'victor',
]);

const COMPOUND_SECOND_NAMES = new Set<string>([
  'agustin', 'alberto', 'alejandro', 'alfonso', 'alicia', 'alvaro',
  'amparo', 'ana', 'andrea', 'andres', 'angel', 'angela', 'angeles',
  'antonia', 'antonio', 'araceli', 'astrid', 'aurora', 'beatriz',
  'belen', 'carlos', 'carmen', 'carolina', 'cecilia', 'celia', 'cesar',
  'clara', 'claudia', 'concepcion', 'concha', 'cristina', 'cruz',
  'daniel', 'daniela', 'david', 'diego', 'dios', 'dolores', 'edilia',
  'eduardo', 'elena', 'elisa', 'emilio', 'enrique', 'esteban', 'esther',
  'eva', 'fatima', 'fernanda', 'fernando', 'francisco', 'gabriel',
  'gabriela', 'guadalupe', 'helena', 'heriberto', 'hugo', 'ignacio',
  'ines', 'irene', 'isabel', 'ivan', 'jaime', 'javier', 'jesus',
  'joaquin', 'jorge', 'jose', 'josefa', 'juan', 'julia', 'julio',
  'laura', 'leon', 'lourdes', 'lucas', 'lucia', 'luis', 'luisa', 'luz',
  'manuel', 'manuela', 'mar', 'marcos', 'margarita', 'mari', 'maria',
  'mariana', 'marina', 'mario', 'marta', 'martin', 'mateo', 'mercedes',
  'miguel', 'milagros', 'monica', 'natalia', 'nieves', 'nuria', 'omar',
  'oscar', 'pablo', 'paola', 'patricia', 'paula', 'paz', 'pedro',
  'pilar', 'rafael', 'ramon', 'raquel', 'raul', 'ricardo', 'roberto',
  'rocio', 'rosa', 'rosario', 'ruben', 'salvador', 'samuel', 'sandra',
  'santiago', 'sara', 'sergio', 'silvia', 'sofia', 'soledad', 'susana',
  'teresa', 'tomas', 'valeria', 'vanesa', 'vanessa', 'vicente', 'victor',
  'victoria', 'yolanda',
]);

function normalizeOwnerKey(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zª]/g, '');
}

function cleanOwnerToken(token: string): string {
  return token
    .replace(/^[^A-Za-zÁÉÍÓÚÜÑáéíóúüñÇçª]+|[^A-Za-zÁÉÍÓÚÜÑáéíóúüñÇçª]+$/g, '')
    .trim();
}

function formatOwnerToken(token: string): string {
  if (!token) return '';
  const lower = token.toLowerCase();
  if (lower === 'mª' || lower === 'm.ª') return 'Mª';
  if (token.length <= 2 && token === token.toUpperCase() && /^[A-ZÁÉÍÓÚÜÑ]+$/.test(token)) {
    return token;
  }
  const isAllUpper = token === token.toUpperCase();
  const isAllLower = token === token.toLowerCase();
  if (isAllUpper || isAllLower) {
    return token.charAt(0).toUpperCase() + token.slice(1).toLowerCase();
  }
  return token;
}

export function getOwnerDisplayName(name?: string): string {
  const trimmed = (name || '').replace(/\s+/g, ' ').trim();
  if (!trimmed) return 'Propietario';

  const rawTokens = trimmed
    .split(/[\s,;:/|()]+/)
    .map(cleanOwnerToken)
    .filter(Boolean);

  if (rawTokens.length === 0) return 'Propietario';

  const firstKey = normalizeOwnerKey(rawTokens[0]);
  if (!firstKey || GENERIC_OWNER_LABELS.has(firstKey)) {
    return 'Propietario';
  }

  const firstFormatted = formatOwnerToken(rawTokens[0]);

  // Preserve couples like "Oscar y Ana"
  if (
    rawTokens.length >= 3 &&
    rawTokens[1].toLowerCase() === 'y' &&
    rawTokens[2].length >= 2 &&
    !GENERIC_OWNER_LABELS.has(normalizeOwnerKey(rawTokens[2]))
  ) {
    return `${firstFormatted} y ${formatOwnerToken(rawTokens[2])}`;
  }

  // Preserve Spanish compound names with connector: "Maria del Carmen", "María de los Ángeles", "Juan de Dios"
  if (rawTokens.length >= 3 && COMPOUND_FIRST_PREFIXES.has(firstKey)) {
    const t1 = normalizeOwnerKey(rawTokens[1]);
    const t2 = normalizeOwnerKey(rawTokens[2]);
    if (t1 === 'del' && COMPOUND_SECOND_NAMES.has(t2)) {
      return `${firstFormatted} del ${formatOwnerToken(rawTokens[2])}`;
    }
    if (t1 === 'de' && COMPOUND_SECOND_NAMES.has(t2)) {
      return `${firstFormatted} de ${formatOwnerToken(rawTokens[2])}`;
    }
    if (
      rawTokens.length >= 4 &&
      t1 === 'de' &&
      (t2 === 'la' || t2 === 'los' || t2 === 'las') &&
      COMPOUND_SECOND_NAMES.has(normalizeOwnerKey(rawTokens[3]))
    ) {
      return `${firstFormatted} de ${rawTokens[2].toLowerCase()} ${formatOwnerToken(rawTokens[3])}`;
    }
  }

  // Preserve Spanish compound given names: "Jose Luis", "Juan Carlos", "Maria Angeles", "Mª Carmen"
  if (rawTokens.length >= 2 && COMPOUND_FIRST_PREFIXES.has(firstKey)) {
    const secondKey = normalizeOwnerKey(rawTokens[1]);
    if (
      rawTokens[1].length >= 2 &&
      (COMPOUND_SECOND_NAMES.has(secondKey) || firstKey === 'mª' || firstKey === 'ma')
    ) {
      return `${firstFormatted} ${formatOwnerToken(rawTokens[1])}`;
    }
  }

  return firstFormatted;
}

export function formatRastreaReference(listing: {
  reference: number;
  rastreaReference?: string;
}): string {
  const custom = (listing.rastreaReference || '').trim();
  if (custom) return custom;
  return `RP-${String(listing.reference).padStart(4, '0')}`;
}

export function matchesReferenceQuery(
  listing: { reference: number; rastreaReference?: string },
  rawQuery: string
): boolean {
  const trimmed = rawQuery.trim();
  if (!trimmed) return true;

  const compact = (v: string) => v.toLowerCase().replace(/[\s\-_#]/g, '');
  const qCompact = compact(trimmed);
  const fullRef = formatRastreaReference(listing);
  const refNumStr = String(listing.reference);

  if (compact(fullRef).includes(qCompact)) return true;
  if (refNumStr === trimmed.replace(/\D/g, '') && /^\D*\d+\D*$/.test(trimmed)) {
    return true;
  }
  // Match stripped leading zeros on RP codes like "rp12" vs "RP-0012"
  const qDigits = trimmed.replace(/\D/g, '').replace(/^0+/, '');
  if (qDigits && qDigits === refNumStr && /^rp[\s\-_#]*\d+$/i.test(trimmed)) {
    return true;
  }
  if (refNumStr.includes(qCompact)) return true;

  return false;
}

export function matchesPhoneQuery(
  listing: { phoneFull: string; secondaryPhone?: string },
  rawQuery: string
): boolean {
  const qDigits = rawQuery.replace(/\D/g, '');
  if (!qDigits) return true;

  const normalizedQuery = qDigits.length > 9 ? qDigits.slice(-9) : qDigits;
  const primaryDigits = (listing.phoneFull || '').replace(/\D/g, '').slice(-9);
  const secondaryDigits = (listing.secondaryPhone || '')
    .replace(/\D/g, '')
    .slice(-9);

  if (primaryDigits && primaryDigits.includes(normalizedQuery)) return true;
  if (secondaryDigits && secondaryDigits.includes(normalizedQuery)) return true;

  return false;
}

export function normalizeSafeListingUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  // Support Excel/Sheets HYPERLINK("https://...", "label") formula
  const hyperlinkMatch = trimmed.match(/HYPERLINK\(\s*["'](https?:\/\/[^"']+)["']/i);
  const candidate = hyperlinkMatch
    ? hyperlinkMatch[1]
    : (trimmed.match(/https?:\/\/[^\s"'<>]+/i)?.[0] ?? trimmed);

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export type PriceTone = 'green' | 'blue' | 'orange';

export function calculateAveragePrice(
  items: ReadonlyArray<{ price: number }>
): number | null {
  const valid = items
    .map((item) => item.price)
    .filter((price) => Number.isFinite(price) && price > 0);
  if (valid.length === 0) return null;
  const sum = valid.reduce((acc, price) => acc + price, 0);
  return sum / valid.length;
}

export interface CategoryPriceStats {
  roomsCount: number;
  roomAveragePrice: number | null;
  rentalsCount: number;
  rentalAveragePrice: number | null;
  salesCount: number;
  saleAveragePrice: number | null;
}

export function isSaleListing(listing?: { operation?: string }): boolean {
  return (listing?.operation || '').trim().toLowerCase() === 'venta';
}

export function formatListingPrice(
  price: number,
  listing?: { operation?: string },
  options?: { includePeriod?: boolean }
): string {
  const formatted = Number.isFinite(price)
    ? Math.round(price).toLocaleString('es-ES')
    : String(price);
  if (isSaleListing(listing) || options?.includePeriod === false) {
    return `${formatted} €`;
  }
  return `${formatted} €/mes`;
}

export function calculateCategoryPriceStats(
  items: ReadonlyArray<{ type: string; price: number; operation?: string }>
): CategoryPriceStats {
  const sales = items.filter((item) => isSaleListing(item));
  const nonSales = items.filter((item) => !isSaleListing(item));
  const rooms = nonSales.filter((item) => item.type === 'Habitación');
  const rentals = nonSales.filter((item) => item.type !== 'Habitación');
  return {
    roomsCount: rooms.length,
    roomAveragePrice: calculateAveragePrice(rooms),
    rentalsCount: rentals.length,
    rentalAveragePrice: calculateAveragePrice(rentals),
    salesCount: sales.length,
    saleAveragePrice: calculateAveragePrice(sales),
  };
}

export function getPriceTone(
  price: number,
  averagePrice: number | null,
  isSale = false
): PriceTone {
  if (averagePrice === null || !Number.isFinite(averagePrice)) {
    return 'blue';
  }
  if (isSale) {
    if (price >= averagePrice * 1.15) {
      return 'orange';
    }
    if (price < averagePrice) {
      return 'green';
    }
    return 'blue';
  }
  if (price >= averagePrice + 100) {
    return 'orange';
  }
  if (price < averagePrice) {
    return 'green';
  }
  return 'blue';
}

export interface PriceComparisonInfo {
  percentDiff: number; // negative = cheaper, positive = more expensive, 0 = exact average
  direction: 'cheaper' | 'average' | 'expensive';
  label: string;
}

export function getPriceComparisonInfo(
  price: number,
  averagePrice: number | null
): PriceComparisonInfo | null {
  if (
    averagePrice === null ||
    !Number.isFinite(averagePrice) ||
    averagePrice <= 0 ||
    !Number.isFinite(price) ||
    price <= 0
  ) {
    return null;
  }
  const percentDiff = Math.round(((price - averagePrice) / averagePrice) * 100);
  if (percentDiff < 0) {
    return {
      percentDiff,
      direction: 'cheaper',
      label: `${Math.abs(percentDiff)} % más barato`,
    };
  }
  if (percentDiff > 0) {
    return {
      percentDiff,
      direction: 'expensive',
      label: `${percentDiff} % más caro`,
    };
  }
  return {
    percentDiff: 0,
    direction: 'average',
    label: 'En la media (0 %)',
  };
}

export const RESIDENTIAL_PROPERTY_FILTER_OPTIONS: ReadonlyArray<string> = [
  'Habitación',
  'Piso',
  'Apartamento',
  'Estudio',
  'Ático',
  'Dúplex',
  'Casa / Chalet',
  'Casa adosada',
  'Casa de campo',
];

export const NON_RESIDENTIAL_PROPERTY_FILTER_OPTIONS: ReadonlyArray<string> = [
  'Local comercial',
  'Nave industrial',
  'Garaje / Parking',
  'Oficina',
  'Trastero',
  'Terreno / Parcela',
  'Edificio',
];

export const PROPERTY_TYPE_FILTER_OPTIONS: ReadonlyArray<string> = [
  'Viviendas',
  ...RESIDENTIAL_PROPERTY_FILTER_OPTIONS,
  ...NON_RESIDENTIAL_PROPERTY_FILTER_OPTIONS,
];

const RESIDENTIAL_PROPERTY_SET = new Set<string>(
  RESIDENTIAL_PROPERTY_FILTER_OPTIONS
);

export const DEFAULT_VIVIENDAS_FILTER_SELECTION: ReadonlyArray<string> = [
  'Viviendas',
  ...RESIDENTIAL_PROPERTY_FILTER_OPTIONS,
];

export function isResidentialPropertySubType(subType: string): boolean {
  return RESIDENTIAL_PROPERTY_SET.has(subType);
}

export function matchesPropertyTypeFilter(
  subType: string,
  selectedPropertyTypes: ReadonlyArray<string>
): boolean {
  if (selectedPropertyTypes.length === 0) return true;
  if (
    selectedPropertyTypes.includes('Viviendas') &&
    isResidentialPropertySubType(subType)
  ) {
    return true;
  }
  return selectedPropertyTypes.includes(subType);
}

export function togglePropertyTypeSelection(
  selectedPropertyTypes: ReadonlyArray<string>,
  item: string
): string[] {
  const isSelected = selectedPropertyTypes.includes(item);

  if (item === 'Viviendas') {
    const nonResidential = selectedPropertyTypes.filter(
      (type) => type !== 'Viviendas' && !isResidentialPropertySubType(type)
    );
    if (isSelected) {
      return nonResidential;
    }
    return ['Viviendas', ...RESIDENTIAL_PROPERTY_FILTER_OPTIONS, ...nonResidential];
  }

  if (isResidentialPropertySubType(item)) {
    const withoutItemAndGroup = selectedPropertyTypes.filter(
      (type) => type !== item && type !== 'Viviendas'
    );
    if (isSelected) {
      return withoutItemAndGroup;
    }
    const next = [...withoutItemAndGroup, item];
    const allResidentialSelected = RESIDENTIAL_PROPERTY_FILTER_OPTIONS.every((res) =>
      next.includes(res)
    );
    return allResidentialSelected ? ['Viviendas', ...next] : next;
  }

  if (isSelected) {
    return selectedPropertyTypes.filter((type) => type !== item);
  }
  return [...selectedPropertyTypes, item];
}

export const OPERATION_TYPE_FILTER_OPTIONS: ReadonlyArray<string> = [
  'Alquiler',
  'Venta',
];

export const SALE_PRICE_OPTIONS: ReadonlyArray<number> = [
  50000, 100000, 150000, 200000, 250000, 300000, 400000, 500000, 750000, 1000000,
];

function detectNonResidentialLabel(
  text: string,
  url: string,
  strictLeadOnly: boolean
): string | null {
  const cleanUrl = (url || '').toLowerCase();
  if (cleanUrl) {
    if (/\/(alquiler|venta)-locales\b|\/local[-_ ]comercial\b|\/local\/|\/local-/i.test(cleanUrl)) {
      return 'Local comercial';
    }
    if (/\/(alquiler|venta)-naves\b|\/nave[-_ ]industrial\b|\/nave\/|\/nave-/i.test(cleanUrl)) {
      return 'Nave industrial';
    }
    if (/\/(alquiler|venta)-garajes\b|\/plaza[-_ ]de[-_ ]garaje\b|\/garaje\/|\/garaje-|\/parking\//i.test(cleanUrl)) {
      return 'Garaje / Parking';
    }
    if (/\/(alquiler|venta)-oficinas\b|\/oficina\/|\/oficina-/i.test(cleanUrl)) {
      return 'Oficina';
    }
    if (/\/(alquiler|venta)-trasteros\b|\/trastero\/|\/trastero-/i.test(cleanUrl)) {
      return 'Trastero';
    }
    if (/\/(alquiler|venta)-terrenos\b|\/terreno\/|\/terreno-|\/parcela\//i.test(cleanUrl)) {
      return 'Terreno / Parcela';
    }
    if (/\/(alquiler|venta)-edificios\b|\/edificio\/|\/edificio-/i.test(cleanUrl)) {
      return 'Edificio';
    }
  }

  const trimmed = (text || '').trim().toLowerCase();
  if (!trimmed) return null;
  const scope = strictLeadOnly ? trimmed.slice(0, 160) : trimmed;

  if (
    /^local(\s+comercial)?\b/.test(scope) ||
    /\b(local comercial|se alquila local|se vende local|alquiler de local|venta de local|bajo comercial|no es apto para vivienda)\b/.test(
      scope
    )
  ) {
    return 'Local comercial';
  }
  if (
    /^nave(\s+industrial|\s+log[ií]stica)?\b/.test(scope) ||
    /\b(nave industrial|nave log[ií]stica|se alquila nave|se vende nave|alquiler de nave|venta de nave)\b/.test(
      scope
    )
  ) {
    return 'Nave industrial';
  }
  if (
    /^(se alquila |se vende |alquiler de |venta de )?(plaza de )?(garaje|parking|cochera|aparcamiento)\b/.test(
      scope
    ) ||
    /\b(plaza de garaje en (alquiler|venta)|plaza de parking en (alquiler|venta))\b/.test(
      scope
    )
  ) {
    return 'Garaje / Parking';
  }
  if (
    /^(se alquila |se vende |alquiler de |venta de )?(oficina|despacho)\b/.test(
      scope
    ) ||
    /\b(oficina en (alquiler|venta)|despacho en (alquiler|venta))\b/.test(scope)
  ) {
    return 'Oficina';
  }
  if (
    /^(se alquila |se vende |alquiler de |venta de )?trastero\b/.test(scope) ||
    /\b(trastero en (alquiler|venta))\b/.test(scope)
  ) {
    return 'Trastero';
  }
  if (
    /^(se vende |se alquila |venta de |alquiler de )?(terreno|parcela|solar|finca r[uú]stica)\b/.test(
      scope
    ) ||
    /\b(terreno urbano|parcela urbana|solar edificable|finca r[uú]stica en (venta|alquiler))\b/.test(
      scope
    )
  ) {
    return 'Terreno / Parcela';
  }
  if (
    /^(se vende |se alquila |venta de |alquiler de )?edificio\s+(completo|entero|en venta|en alquiler|industrial|de oficinas|residencial)\b/.test(
      scope
    )
  ) {
    return 'Edificio';
  }

  return null;
}

export function getListingSubTypeLabel(listing: {
  type: string;
  operation?: string;
  price?: number;
  rawPropertyType?: string;
  description?: string;
  listingUrl?: string;
}): string {
  if (listing.rawPropertyType) {
    const rawNonRes = detectNonResidentialLabel(
      listing.rawPropertyType,
      listing.listingUrl || '',
      false
    );
    if (rawNonRes) return rawNonRes;
  }

  const descNonRes = detectNonResidentialLabel(
    listing.description || '',
    listing.listingUrl || '',
    true
  );
  if (descNonRes) return descNonRes;

  const isMisclassifiedRoom =
    listing.type === 'Habitación' &&
    (isSaleListing(listing) || (typeof listing.price === 'number' && listing.price > 1500));

  if (listing.type === 'Habitación' && !isMisclassifiedRoom) return 'Habitación';
  if (listing.type === 'Estudio') return 'Estudio';
  if (listing.type === 'Ático') return 'Ático';

  const desc = (listing.description || '').toLowerCase();
  const raw = (listing.rawPropertyType || '').toLowerCase();
  const combined = `${raw} ${desc}`;
  if (/\b(casa adosada|adosado|pareado)\b/.test(combined)) return 'Casa adosada';
  if (/\b(casa de campo|mas[ií]a|casa rural|cortijo|alquer[ií]a)\b/.test(combined)) {
    return 'Casa de campo';
  }
  if (/\b(casa|chalet|villa)\b/.test(combined)) return 'Casa / Chalet';
  if (/\bd[uú]plex\b/.test(combined)) return 'Dúplex';
  if (/\bapartamento\b/.test(combined)) return 'Apartamento';
  if (/\b(estudio|loft)\b/.test(combined)) return 'Estudio';
  if (/\b[aá]tico\b/.test(combined)) return 'Ático';
  return 'Piso';
}

export function getListingOperationLabel(listing?: {
  operation?: string;
}): 'Alquiler' | 'Venta' {
  return isSaleListing(listing) ? 'Venta' : 'Alquiler';
}

/**
 * Removes Spanish and international phone numbers (and any directly attached
 * contact prefix like "WhatsApp al", "Wpp", "Tel:") from free-text descriptions
 * while preserving prices, square meters, room counts, and 5-digit postal codes.
 */
export function stripPhonesFromDescription(raw?: string): string {
  if (!raw) return '';

  const phoneCore =
    '(?:(?:\\+|00)\\d{1,3}[\\s.\\-\\/]*)?(?:\\(\\d{2,4}\\)[\\s.\\-\\/]*)?(?:\\d[\\s.\\-\\/]*){8,12}\\d';
  const esPhoneCore =
    '(?:(?:\\+?34|0034)[\\s.\\-\\/]*)?[6789](?:[\\s.\\-\\/]*\\d){8}';

  let cleaned = raw;

  // Remove full phrases like "escríbenos por WhatsApp al 612288364." or "Llamar o escribir al Wpp 658-521-227."
  const phraseRe = new RegExp(
    `(?:para\\s+m[aá]s\\s+informaci[oó]n[,\\s]*)?(?:llamar\\s+o\\s+escribir|escribir\\s+o\\s+llamar|escr[ií]be(?:me|nos)?|escribir|ll[aá]ma(?:me|nos)?|llamar|contacta(?:r|me|nos)?|info(?:rmaci[oó]n)?|contacto|por\\s+favor)?[\\s,]*(?:en|al|por|a\\s+tr[aá]ves\\s+de)?[\\s,]*(?:what+s?app?|wpp|wsap|wsp|tlf|tlfn|tfno|telf|tel[eé]f(?:ono)?|tel|m[oó]vil|cel(?:ular)?|n[uú]mero)?[\\s.:\\-]*(?:${esPhoneCore}|${phoneCore})\\b[\\s.]*`,
    'gi'
  );

  cleaned = cleaned.replace(phraseRe, (match) => {
    // Only strip if the matched segment truly contains a phone number pattern
    if (!new RegExp(`(?:${esPhoneCore}|${phoneCore})`).test(match)) {
      return match;
    }
    return ' ';
  });

  // Second pass: catch any standalone phone numbers left over (including +XX formats)
  cleaned = cleaned.replace(
    new RegExp(`(?:\\+|00)\\d{1,3}[\\s.\\-\\/]*\\d(?:[\\s.\\-\\/]*\\d){6,12}`, 'g'),
    ' '
  );
  cleaned = cleaned.replace(new RegExp(`\\b${esPhoneCore}\\b`, 'g'), ' ');

  // Remove empty parentheses or leftover dangling labels/punctuation
  cleaned = cleaned
    .replace(/\(\s*[,.:;\-]*\s*\)/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,;:.\-]\s*){2,}/g, '. ')
    .replace(/^[\s.,;:\-]+|[\s,;:\-]+$/g, '')
    .trim();

  return cleaned;
}

function stripDiacritics(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Separates glued zone text produced by scraped tables, such as:
 * - "BenimacletValencia" -> { neighborhood: "Benimaclet", city: "València" }
 * - "Mareny BlauSueca" -> { neighborhood: "Mareny Blau", city: "Sueca" }
 * - "SerraSerra" -> { neighborhood: "Serra", city: "Serra" }
 * - "Chiva CentroÁrea de Chiva" -> { neighborhood: "Chiva Centro", city: "Área de Chiva" }
 * Preserves legitimate apostrophes/hyphens like "d'En", "L'Olleria", and "Riba-Roja".
 */
export function splitGluedZoneParts(
  rawNeighborhood: string,
  rawCity?: string
): { neighborhood: string; city: string } {
  let nb = (rawNeighborhood || '').replace(/\s+/g, ' ').trim();
  let city = (rawCity || '').replace(/\s+/g, ' ').trim();

  if (!nb) {
    return { neighborhood: 'Zona sin especificar', city: city || 'València' };
  }

  // 1. Exact doubled string (e.g., "SerraSerra", "Área de Canet d'En BerenguerÁrea de Canet d'En Berenguer")
  if (nb.length >= 4 && nb.length % 2 === 0) {
    const half = nb.length / 2;
    const left = nb.slice(0, half).trim();
    const right = nb.slice(half).trim();
    if (
      left &&
      stripDiacritics(left).toLowerCase() === stripDiacritics(right).toLowerCase()
    ) {
      return {
        neighborhood: left,
        city: left === 'València Ciudad' ? 'València' : left,
      };
    }
  }

  // 2. Glued "Área de ..." suffix (e.g., "Chiva CentroÁrea de Chiva")
  const areaSplit = nb.match(/^(.+?)([ÁA]rea\s+de\s+.+)$/);
  if (areaSplit && areaSplit[1].trim() && areaSplit[2].trim()) {
    const left = areaSplit[1].replace(/,\s*$/, '').trim();
    const right = areaSplit[2].trim();
    if (stripDiacritics(left).toLowerCase() === stripDiacritics(right).toLowerCase()) {
      return { neighborhood: left, city: left };
    }
    return { neighborhood: left, city: right };
  }

  // 3. Glued lowercase -> uppercase boundary (e.g., "BenimacletValencia", "Mareny BlauSueca", "Casco UrbanoNáquera")
  const camelMatches = Array.from(
    nb.matchAll(/([a-záéíóúüñç])([A-ZÁÉÍÓÚÜÑÇ])/g)
  );
  if (camelMatches.length > 0) {
    const lastMatch = camelMatches[camelMatches.length - 1];
    const splitIdx = (lastMatch.index ?? -1) + 1;
    const left = nb.slice(0, splitIdx).replace(/,\s*$/, '').trim();
    const right = nb.slice(splitIdx).trim();

    if (left.length >= 2 && right.length >= 3) {
      const rightNorm = stripDiacritics(right).toLowerCase();
      if (rightNorm === 'valencia' || rightNorm === 'valencia ciudad') {
        return { neighborhood: left, city: 'València' };
      }
      if (stripDiacritics(left).toLowerCase() === rightNorm) {
        return { neighborhood: left, city: left };
      }
      // Avoid splitting genuine compound words like "Benimaclet" (already handled) or "PlayaDe"
      const cityNorm = stripDiacritics(city).toLowerCase();
      if (
        !city ||
        cityNorm === 'valencia' ||
        cityNorm === 'valencia ciudad' ||
        cityNorm === rightNorm
      ) {
        return { neighborhood: left, city: right };
      }
      return { neighborhood: `${left} ${right}`, city };
    }
  }

  // 4. Normalize accidental doubled city too
  if (city.length >= 4 && city.length % 2 === 0) {
    const half = city.length / 2;
    const left = city.slice(0, half).trim();
    const right = city.slice(half).trim();
    if (
      left &&
      stripDiacritics(left).toLowerCase() === stripDiacritics(right).toLowerCase()
    ) {
      city = left;
    }
  }

  return { neighborhood: nb, city: city || 'València' };
}

/**
 * Formats a clean neighborhood/city place name for generated listing titles,
 * guaranteeing words are never glued together or duplicated.
 */
export function cleanPlaceForTitle(
  rawNeighborhood?: string,
  rawCity?: string
): string {
  const { neighborhood, city } = splitGluedZoneParts(
    rawNeighborhood || '',
    rawCity || ''
  );
  const candidate =
    neighborhood && neighborhood !== 'Zona sin especificar'
      ? neighborhood
      : city;
  return (candidate || 'tu zona')
    .replace(/([a-záéíóúüñç])([A-ZÁÉÍÓÚÜÑÇ])/g, '$1 $2')
    .replace(/\s{2,}/g, ' ')
    .trim();
}


