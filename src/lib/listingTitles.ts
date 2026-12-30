import { PropertyListing } from '../types';
import {
  cleanPlaceForTitle,
  getListingSubTypeLabel,
  isSaleListing,
} from './listingFilters';

function hashListingKey(
  listing: Pick<PropertyListing, 'id' | 'reference' | 'neighborhood'> & {
    city?: string;
    street?: string;
    price?: number;
  }
): number {
  const raw = `${listing.id}|${listing.reference}|${listing.neighborhood}|${listing.city || ''}|${listing.price || 0}`;
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pick<T>(items: ReadonlyArray<T>, seed: number, salt = 0): T {
  const mixed = Math.imul(seed ^ (salt * 0x9e3779b1), 0x85ebca6b) >>> 0;
  return items[mixed % items.length];
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function capitalize(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

const FEMININE_SUBTYPES = new Set<string>([
  'Habitación',
  'Casa / Chalet',
  'Casa adosada',
  'Casa de campo',
  'Oficina',
  'Nave industrial',
]);

function getSubTypeNoun(subType: string): string {
  switch (subType) {
    case 'Casa / Chalet':
      return 'casa / chalet';
    case 'Casa adosada':
      return 'casa adosada';
    case 'Casa de campo':
      return 'casa de campo';
    case 'Garaje / Parking':
      return 'plaza de garaje';
    case 'Terreno / Parcela':
      return 'terreno';
    case 'Local comercial':
      return 'local comercial';
    case 'Nave industrial':
      return 'nave industrial';
    default:
      return subType.toLowerCase();
  }
}

function getSubTypeSynonyms(
  subType: string,
  isFeminine: boolean,
  isSale: boolean
): ReadonlyArray<{ noun: string; fem: boolean }> {
  switch (subType) {
    case 'Habitación':
      return [
        { noun: 'habitación', fem: true },
        { noun: 'estancia', fem: true },
        { noun: 'alcoba', fem: true },
        { noun: 'cuarto privado', fem: false },
        { noun: 'dormitorio', fem: false },
      ];
    case 'Piso':
      return [
        { noun: 'piso', fem: false },
        { noun: 'vivienda', fem: true },
        { noun: 'hogar', fem: false },
        { noun: 'residencia', fem: true },
        { noun: 'inmueble', fem: false },
      ];
    case 'Apartamento':
      return [
        { noun: 'apartamento', fem: false },
        { noun: 'vivienda', fem: true },
        { noun: 'piso', fem: false },
        { noun: 'hogar', fem: false },
      ];
    case 'Ático':
      return [
        { noun: 'ático', fem: false },
        { noun: 'vivienda en última planta', fem: true },
        { noun: 'ático con vistas', fem: false },
        { noun: 'hogar en las alturas', fem: false },
      ];
    case 'Estudio':
      return [
        { noun: 'estudio', fem: false },
        { noun: 'loft diáfano', fem: false },
        { noun: 'espacio abierto', fem: false },
        { noun: 'apartamento compacto', fem: false },
      ];
    case 'Dúplex':
      return [
        { noun: 'dúplex', fem: false },
        { noun: 'vivienda a dos alturas', fem: true },
        { noun: 'hogar en dos plantas', fem: false },
      ];
    case 'Casa / Chalet':
      return [
        { noun: 'casa', fem: true },
        { noun: 'chalet', fem: false },
        { noun: 'vivienda independiente', fem: true },
        { noun: 'residencia familiar', fem: true },
      ];
    case 'Casa adosada':
      return [
        { noun: 'casa adosada', fem: true },
        { noun: 'adosado', fem: false },
        { noun: 'vivienda familiar', fem: true },
      ];
    case 'Casa de campo':
      return [
        { noun: 'casa de campo', fem: true },
        { noun: 'finca residencial', fem: true },
        { noun: 'refugio rural', fem: false },
      ];
    case 'Garaje / Parking':
      return [
        { noun: 'plaza de garaje', fem: true },
        { noun: 'aparcamiento cubierto', fem: false },
        { noun: 'estacionamiento', fem: false },
        { noun: 'plaza de parking', fem: true },
      ];
    case 'Terreno / Parcela':
      return [
        { noun: 'terreno', fem: false },
        { noun: 'parcela', fem: true },
        { noun: 'solar', fem: false },
        { noun: 'superficie de suelo', fem: true },
      ];
    case 'Local comercial':
      return [
        { noun: 'local comercial', fem: false },
        { noun: 'espacio a pie de calle', fem: false },
        { noun: 'bajo comercial', fem: false },
      ];
    case 'Oficina':
      return [
        { noun: 'oficina', fem: true },
        { noun: 'despacho profesional', fem: false },
        { noun: 'espacio de trabajo', fem: false },
      ];
    case 'Nave industrial':
      return [
        { noun: 'nave industrial', fem: true },
        { noun: 'pabellón logístico', fem: false },
        { noun: 'recinto industrial', fem: false },
      ];
    case 'Trastero':
      return [
        { noun: 'trastero', fem: false },
        { noun: 'espacio de almacenaje', fem: false },
        { noun: 'cuarto auxiliar', fem: false },
      ];
    case 'Edificio':
      return [
        { noun: 'edificio completo', fem: false },
        { noun: 'finca entera', fem: true },
        { noun: 'inmueble singular', fem: false },
      ];
    default:
      return [
        {
          noun: isSale ? 'inmueble' : subType.toLowerCase(),
          fem: isFeminine,
        },
      ];
  }
}

interface ListingHighlights {
  badges: string[];
  profileTag: string | null;
  preAdjectives: string[];
  postAdjectives: string[];
}

function agree(fem: boolean, mascForm: string, femForm: string): string {
  return fem ? femForm : mascForm;
}

function extractHighlights(
  listing: PropertyListing,
  isFeminine: boolean
): ListingHighlights {
  const desc = normalizeText(listing.description || '');
  const badges: string[] = [];
  const preAdjectives: string[] = [];
  const postAdjectives: string[] = [];
  let profileTag: string | null = null;

  // Profile tags strictly backed by listing description
  if (
    /solo\s+(?:para\s+|a\s+)?chicas?/.test(desc) ||
    /chica\s+sola/.test(desc)
  ) {
    profileTag = 'solo para chicas';
  } else if (
    /solo\s+(?:para\s+|a\s+)?chicos?/.test(desc) ||
    /chico\s+solo/.test(desc)
  ) {
    profileTag = 'solo para chicos';
  } else if (
    /erasmus|estudiantes?/.test(desc) &&
    !/no\s+estudiantes/.test(desc)
  ) {
    profileTag = 'ideal para estudiantes';
  } else if (
    /\bparejas?\b/.test(desc) &&
    !/no\s+(?:se\s+aceptan\s+)?parejas/.test(desc)
  ) {
    profileTag = 'apta para parejas';
  }

  // Truthful description cues
  if (/bano\s+privado|bano\s+propio|en\s+suite|suite/.test(desc)) {
    badges.push('con baño privado');
  }
  if (/cama\s+doble|cama\s+de\s+matrimonio/.test(desc)) {
    badges.push('con cama doble');
  }
  if (/gastos\s+incluidos/.test(desc)) {
    badges.push('con gastos incluidos');
  }
  if (/escritorio|teletrabaj/.test(desc)) {
    badges.push('con zona de escritorio');
  }

  if (/a\s+estrenar/.test(desc)) {
    postAdjectives.push('a estrenar');
  } else if (/recien\s+reformad|reformad[oa]/.test(desc)) {
    postAdjectives.push(agree(isFeminine, 'reformado', 'reformada'));
    postAdjectives.push(agree(isFeminine, 'renovado', 'renovada'));
  }
  if (/muy\s+amplia|muy\s+amplio|espacios[oa]|amplia|amplio/.test(desc)) {
    preAdjectives.push(agree(isFeminine, 'amplio', 'amplia'));
    preAdjectives.push(agree(isFeminine, 'holgado', 'holgada'));
  }
  if (/luminos[oa]/.test(desc)) {
    preAdjectives.push(agree(isFeminine, 'luminoso', 'luminosa'));
    preAdjectives.push(agree(isFeminine, 'radiante', 'radiante'));
  }
  if (/\bexterior\b/.test(desc)) {
    postAdjectives.push('exterior');
  }

  // Structured boolean & numeric features (always 100% factual)
  if (listing.hasTerrace) badges.push('con terraza');
  if (listing.hasPool) badges.push('con piscina');
  if (listing.hasGarden) badges.push('con jardín');
  if (listing.hasBalcony) badges.push('con balcón');
  if (listing.hasAirConditioning) badges.push('con aire acondicionado');
  if (listing.hasParking || listing.hasGarage) badges.push('con garaje');
  if (listing.hasStorage) badges.push('con trastero');
  if (listing.hasElevator) badges.push('con ascensor');

  if (listing.bathrooms >= 2) {
    badges.push(`con ${listing.bathrooms} baños`);
  }

  if (listing.areaSqm >= 100) {
    preAdjectives.push(agree(isFeminine, 'espacioso', 'espaciosa'));
    preAdjectives.push(agree(isFeminine, 'desahogado', 'desahogada'));
  }
  if (listing.isFurnished) {
    postAdjectives.push(agree(isFeminine, 'amueblado', 'amueblada'));
    postAdjectives.push(agree(isFeminine, 'equipado', 'equipada'));
  }

  if (preAdjectives.length === 0) {
    preAdjectives.push(
      agree(isFeminine, 'acogedor', 'acogedora'),
      agree(isFeminine, 'práctico', 'práctica'),
      agree(isFeminine, 'sosegado', 'sosegada'),
      agree(isFeminine, 'atractivo', 'atractiva'),
      agree(isFeminine, 'cuidado', 'cuidada'),
      agree(isFeminine, 'notable', 'notable')
    );
  }
  if (postAdjectives.length === 0) {
    postAdjectives.push(
      agree(isFeminine, 'listo para entrar', 'lista para entrar'),
      agree(isFeminine, 'de trato directo', 'de trato directo'),
      agree(isFeminine, 'disponible ya', 'disponible ya'),
      agree(isFeminine, 'bien ubicado', 'bien ubicada'),
      agree(isFeminine, 'con carácter propio', 'con carácter propio')
    );
  }

  return {
    badges: Array.from(new Set(badges)),
    profileTag,
    preAdjectives: Array.from(new Set(preAdjectives)),
    postAdjectives: Array.from(new Set(postAdjectives)),
  };
}

export function generateListingTitle(listing: PropertyListing): string {
  const seed = hashListingKey(listing);
  const subType = getListingSubTypeLabel(listing);
  const isSale = isSaleListing(listing);
  const isResidentialRoom =
    subType === 'Habitación' && !isSale && listing.price <= 1500;
  const isFeminine =
    FEMININE_SUBTYPES.has(subType) || subType === 'Garaje / Parking';
  const place = cleanPlaceForTitle(listing.neighborhood, listing.city);

  const { badges, profileTag, preAdjectives, postAdjectives } =
    extractHighlights(listing, isFeminine);

  const hasPriceDrop =
    typeof listing.previousPrice === 'number' &&
    listing.previousPrice > listing.price &&
    listing.price > 0;
  const priceDropDiff = hasPriceDrop
    ? Math.round((listing.previousPrice as number) - listing.price)
    : 0;

  const mainBadge = badges[0];
  const secondaryBadge = badges.find((b) => b !== mainBadge);
  const preAdj = pick(preAdjectives, seed, 3);
  const postAdj = pick(postAdjectives, seed, 5);
  const baseNoun = getSubTypeNoun(subType);
  const nounLower = baseNoun;
  const titleType =
    subType === 'Garaje / Parking' ? 'Plaza de garaje' : subType;

  // Guard: never invent "habitación en piso de 800 m²" for absurd/non-room records
  const safeSharedFloorArea =
    isResidentialRoom && listing.areaSqm >= 45 && listing.areaSqm <= 300
      ? listing.areaSqm
      : 0;

  const openers = isSale
    ? [
        'Ocasión en',
        'A la venta en',
        'Hallazgo en',
        'Buena inversión en',
        'Tu futura propiedad en',
        'Singular oportunidad en',
        'Se ofrece en',
        'Estupenda opción en',
      ]
    : [
        'Vive en',
        'Descubre en',
        'Tu rincón en',
        'Estrena vida en',
        'Ocasión de alquiler en',
        'Encanto en',
        'A un paso de todo en',
        'Rincón singular en',
        'Propuesta en',
        'Alquiler directo en',
      ];
  const opener = pick(openers, seed, 17);

  const richTemplates: string[] = [];

  if (hasPriceDrop && priceDropDiff > 0) {
    richTemplates.push(
      `Rebaja de ${priceDropDiff} €: ${nounLower} ${postAdj} en ${place}${mainBadge ? ` ${mainBadge}` : ''}`,
      `Baja ${priceDropDiff} € en ${place}: ${nounLower} ${preAdj}${mainBadge ? ` ${mainBadge}` : ''}`
    );
  }

  if (profileTag && isResidentialRoom) {
    richTemplates.push(
      `${capitalize(profileTag)}: ${nounLower} ${postAdj} ${mainBadge ? `${mainBadge} ` : ''}en ${place}`,
      `${titleType} ${mainBadge ? `${mainBadge} ` : ''}en ${place} — ${profileTag}`
    );
  }

  // Non-residential bespoke titles (never speak of bedrooms or living room warmth)
  if (subType === 'Garaje / Parking') {
    const gTemplates = [
      `Plaza de garaje de trato directo en ${place}`,
      `Tu coche a resguardo en ${place}: aparcamiento ${isSale ? 'en venta' : 'en alquiler'}`,
      `Olvida dar vueltas en ${place}: ${listing.areaSqm > 0 ? `garaje de ${listing.areaSqm} m²` : 'plaza de garaje'}`,
      `Comodidad diaria en ${place}: plaza de parking disponible`,
      `Estaciona sin prisas en ${place} — ${isSale ? 'en propiedad' : 'alquiler directo'}`,
    ];
    return pick(gTemplates, seed, 13);
  }
  if (subType === 'Terreno / Parcela') {
    const tTemplates = [
      `Terreno ${listing.areaSqm > 0 ? `de ${listing.areaSqm} m² ` : ''}en ${place}`,
      `Oportunidad de suelo en ${place}: parcela ${isSale ? 'en venta' : 'en alquiler'}`,
      `Proyecta tu idea en ${place}: ${listing.areaSqm > 0 ? `solar de ${listing.areaSqm} m²` : 'parcela disponible'}`,
      `Parcela ${isSale ? 'en propiedad' : 'arrendable'} en ${place}`,
    ];
    return pick(tTemplates, seed, 13);
  }
  if (subType === 'Local comercial') {
    const lTemplates = [
      `Local comercial ${listing.areaSqm > 0 ? `de ${listing.areaSqm} m² ` : ''}en ${place}`,
      `Escaparate para tu negocio en ${place}`,
      `Bajo comercial ${isSale ? 'en venta' : 'en alquiler'} en ${place}`,
      `Emprende en ${place}: espacio comercial listo para adaptar`,
    ];
    return pick(lTemplates, seed, 13);
  }
  if (subType === 'Oficina') {
    const oTemplates = [
      `Oficina ${listing.areaSqm > 0 ? `de ${listing.areaSqm} m² ` : ''}en ${place}`,
      `Despacho profesional ${isSale ? 'en venta' : 'en alquiler'} en ${place}`,
      `Tu sede de trabajo en ${place}: oficina disponible`,
    ];
    return pick(oTemplates, seed, 13);
  }
  if (subType === 'Nave industrial') {
    const nTemplates = [
      `Nave industrial ${listing.areaSqm > 0 ? `de ${listing.areaSqm} m² ` : ''}en ${place}`,
      `Recinto industrial ${isSale ? 'en venta' : 'en alquiler'} en ${place}`,
      `Espacio logístico y de trabajo en ${place}`,
    ];
    return pick(nTemplates, seed, 13);
  }
  if (subType === 'Trastero') {
    return pick(
      [
        `Trastero ${listing.areaSqm > 0 ? `de ${listing.areaSqm} m² ` : ''}en ${place}`,
        `Espacio extra de almacenaje en ${place}`,
        `Desahoga tu casa en ${place}: trastero disponible`,
      ],
      seed,
      13
    );
  }
  if (subType === 'Edificio') {
    return pick(
      [
        `Edificio completo ${listing.areaSqm > 0 ? `de ${listing.areaSqm} m² ` : ''}en ${place}`,
        `Finca entera ${isSale ? 'en venta' : 'en alquiler'} en ${place}`,
        `Inmueble singular de varias plantas en ${place}`,
      ],
      seed,
      13
    );
  }

  if (mainBadge && secondaryBadge) {
    const combinedBadges = `${mainBadge} ${secondaryBadge.replace(/^con\s+/, 'y ')}`;
    richTemplates.push(
      `${titleType} ${combinedBadges} en ${place}`,
      `${opener} ${place}: ${nounLower} ${combinedBadges}`,
      `${capitalize(preAdj)} ${nounLower} ${combinedBadges} en ${place}`,
      `${place} te espera: ${nounLower} ${postAdj} ${combinedBadges}`
    );
  } else if (mainBadge) {
    richTemplates.push(
      `${capitalize(preAdj)} ${nounLower} ${mainBadge} en ${place}`,
      `${titleType} ${postAdj} ${mainBadge} en ${place}`,
      `${opener} ${place}: ${nounLower} ${mainBadge}`,
      `Buena sintonía en ${place}: ${nounLower} ${preAdj} ${mainBadge}`
    );
  }

  if (safeSharedFloorArea > 0) {
    richTemplates.push(
      `${opener} ${place}: habitación ${postAdj} en piso de ${safeSharedFloorArea} m²`,
      `Habitación en vivienda de ${safeSharedFloorArea} m² en ${place}${mainBadge ? ` ${mainBadge}` : ''}`,
      `Tu cuarto en ${place} (vivienda de ${safeSharedFloorArea} m²)${mainBadge ? ` ${mainBadge}` : ''}`
    );
  }

  if (listing.rooms >= 2 && !isResidentialRoom) {
    richTemplates.push(
      `${capitalize(preAdj)} ${nounLower} de ${listing.rooms} hab. en ${place}`,
      `${titleType} ${postAdj} de ${listing.rooms} habitaciones en ${place}`,
      `${opener} ${place}: ${nounLower} de ${listing.rooms} dormitorios`,
      `${listing.rooms} habitaciones en ${place} · ${nounLower} ${postAdj}`
    );
  }

  if (richTemplates.length > 0) {
    return pick(richTemplates, seed, 11).replace(/\s{2,}/g, ' ').trim();
  }

  const fallbackTemplates = [
    `${capitalize(preAdj)} ${nounLower} ${postAdj} en ${place}`,
    `${opener} ${place}: ${nounLower} ${postAdj}`,
    `${titleType} ${postAdj} en ${place}`,
    `Estrena tu espacio en ${place}: ${preAdj} ${nounLower}`,
    `De particular en ${place}: ${nounLower} ${postAdj}`,
  ];

  return pick(fallbackTemplates, seed, 11).replace(/\s{2,}/g, ' ').trim();
}

const BOILERPLATE_DESC_RE =
  /^(Habitación|Piso|Estudio|Ático)( amueblad[ao])? (en vivienda compartida|en alquiler|en venta) \(/i;

export function isBoilerplateDescription(description?: string): boolean {
  if (!description || !description.trim()) return true;
  const trimmed = description.trim();
  if (trimmed.toLowerCase() === 'sin descripción') return true;
  return BOILERPLATE_DESC_RE.test(trimmed);
}

/**
 * Generates a richly varied, Cervantine-flavored Spanish description using
 * ONLY factual attributes present on the listing (never inventing features).
 */
export function generateListingDescription(
  listing: Pick<
    PropertyListing,
    | 'id'
    | 'reference'
    | 'type'
    | 'rawPropertyType'
    | 'operation'
    | 'price'
    | 'neighborhood'
    | 'city'
    | 'areaSqm'
    | 'rooms'
    | 'bathrooms'
    | 'hasElevator'
    | 'isFurnished'
    | 'hasTerrace'
    | 'hasBalcony'
    | 'hasAirConditioning'
    | 'hasGarden'
    | 'hasPool'
    | 'hasParking'
    | 'hasGarage'
    | 'hasStorage'
    | 'listingUrl'
  >
): string {
  const seed = hashListingKey(listing);
  const subType = getListingSubTypeLabel(listing);
  const isSale = isSaleListing(listing);
  const isFem =
    FEMININE_SUBTYPES.has(subType) || subType === 'Garaje / Parking';
  const synonyms = getSubTypeSynonyms(subType, isFem, isSale);
  const chosen = pick(synonyms, seed, 2);
  const place = cleanPlaceForTitle(listing.neighborhood, listing.city);
  const isRoom =
    subType === 'Habitación' && !isSale && listing.price <= 1500;
  const safeArea =
    isRoom && listing.areaSqm > 350 ? 0 : listing.areaSqm > 0 ? listing.areaSqm : 0;

  const openings = isRoom
    ? [
        `Se brinda una ${chosen.noun} ${chosen.fem ? 'agradable' : 'agradable'} en el corazón de ${place}`,
        `En pleno enclave de ${place} aguarda una ${chosen.noun} dentro de vivienda compartida`,
        `A quienes buscan sosiego y buena ubicación en ${place}, les espera ${chosen.fem ? 'esta' : 'este'} ${chosen.noun}`,
        `Oportunidad de convivencia cuidada en ${place}: ${chosen.noun} disponible de particular a particular`,
        `Para entrar con maleta ligera en ${place}, se ofrece ${chosen.noun} en piso compartido`,
        `Rincón sereno en ${place}: ${chosen.noun} lista para ser habitada sin intermediarios`,
        `En una calle con pulso de barrio en ${place} sale a la luz ${chosen.fem ? 'esta' : 'este'} ${chosen.noun}`,
        `Trato directo con la propiedad en ${place} para ${chosen.fem ? 'una' : 'un'} ${chosen.noun} bien situada`,
      ]
    : isSale
    ? [
        `Sale a la venta en ${place} ${chosen.fem ? 'una' : 'un'} ${chosen.noun} de trato directo con su propietario`,
        `Singular ocasión de compra en ${place}: ${chosen.noun} con todo lo esencial a mano`,
        `En el mapa residencial de ${place} destaca ${chosen.fem ? 'esta' : 'este'} ${chosen.noun} en propiedad`,
        `Quien desee echar raíces en ${place} encontrará buen asiento en ${chosen.fem ? 'esta' : 'este'} ${chosen.noun}`,
        `Sin agencias de por medio en ${place}, se ofrece en venta ${chosen.fem ? 'esta' : 'este'} ${chosen.noun}`,
        `Atención a los buscadores de oportunidades en ${place}: ${chosen.noun} recién incorporada al catálogo`,
      ]
    : [
        `Disponible en alquiler en ${place} ${chosen.fem ? 'una' : 'un'} ${chosen.noun} con trato directo`,
        `En el entorno de ${place} aguarda ${chosen.fem ? 'esta' : 'este'} ${chosen.noun} para estrenar etapa`,
        `Brilla en el barrio de ${place} ${chosen.fem ? 'esta' : 'este'} ${chosen.noun} sin intermediarios`,
        `A un suspiro de la vida cotidiana de ${place}, se arrienda ${chosen.fem ? 'esta' : 'este'} ${chosen.noun}`,
        `Para mudarse sin sobresaltos a ${place}, aquí se ofrece ${chosen.fem ? 'esta' : 'este'} ${chosen.noun}`,
        `Propuesta directa de la propiedad en ${place}: ${chosen.noun} preparada para visita`,
      ];

  const detailClauses: string[] = [];
  if (safeArea > 0) {
    detailClauses.push(
      pick(
        [
          `cuenta con ${safeArea} m² de superficie`,
          `reúne ${safeArea} m² bien aprovechados`,
          `suma ${safeArea} m² en total`,
          `dispone de ${safeArea} m²`,
        ],
        seed,
        5
      )
    );
  }
  if (
    subType !== 'Garaje / Parking' &&
    subType !== 'Terreno / Parcela' &&
    subType !== 'Trastero' &&
    subType !== 'Nave industrial'
  ) {
    if (listing.rooms > 0) {
      detailClauses.push(
        `${listing.rooms} ${listing.rooms === 1 ? 'dormitorio' : 'habitaciones'}`
      );
    }
    if (listing.bathrooms > 0) {
      detailClauses.push(
        `${listing.bathrooms} ${listing.bathrooms === 1 ? 'cuarto de baño' : 'baños'}`
      );
    }
  }

  const featureParts: string[] = [];
  if (listing.isFurnished) featureParts.push('mobiliario incluido');
  if (listing.hasTerrace) featureParts.push('terraza propia');
  if (listing.hasBalcony) featureParts.push('balcón al exterior');
  if (listing.hasAirConditioning) featureParts.push('climatización');
  if (listing.hasGarden) featureParts.push('espacio ajardinado');
  if (listing.hasPool) featureParts.push('piscina');
  if (listing.hasGarage || listing.hasParking) featureParts.push('plaza de garaje');
  if (listing.hasStorage) featureParts.push('trastero auxiliar');

  const elevatorLine =
    subType === 'Garaje / Parking' ||
    subType === 'Terreno / Parcela' ||
    subType === 'Casa de campo' ||
    subType === 'Casa / Chalet' ||
    subType === 'Casa adosada' ||
    subType === 'Nave industrial'
      ? ''
      : listing.hasElevator
      ? pick(
          [
            'La finca disfruta de ascensor.',
            'El edificio dispone de ascensor para mayor comodidad.',
            'Acceso cómodo gracias al ascensor de la finca.',
          ],
          seed,
          7
        )
      : pick(
          [
            'Edificio sin ascensor.',
            'La finca no cuenta con ascensor.',
            'Acceso por escalera (sin ascensor).',
          ],
          seed,
          7
        );

  const closings = [
    'Pulsa en el anuncio original para admirar las fotografías reales y consultar los últimos detalles del propietario.',
    'Puedes revisar el resto de condiciones y las imágenes auténticas directamente en el portal de origen.',
    'La conversación es directa con la propiedad: conviene concertar visita pronto si encaja con tu búsqueda.',
    'Abre la ficha original para comprobar las fotos reales y escribir sin intermediarios.',
    'Toda la información ampliada y el álbum fotográfico aguardan en la publicación del propietario.',
  ];

  const middleSentence =
    detailClauses.length > 0
      ? `${pick(
          [
            'En cuanto a sus medidas,',
            'Sobre el plano,',
            'En lo tocante al espacio,',
            'A nivel de distribución,',
          ],
          seed,
          9
        )} ${detailClauses.join(', ')}.`
      : '';

  const featuresSentence =
    featureParts.length > 0
      ? `${pick(
          ['Entre sus alicientes figuran', 'Aporta además', 'Completa el conjunto con'],
          seed,
          13
        )} ${featureParts.join(', ')}.`
      : '';

  return [
    `${pick(openings, seed, 3)}.`,
    middleSentence,
    featuresSentence,
    elevatorLine,
    pick(closings, seed, 19),
  ]
    .filter(Boolean)
    .join(' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Returns the original owner description whenever it is genuine prose,
 * or upgrades repetitive/empty boilerplate into rich spun Spanish text.
 */
export function getDisplayListingDescription(listing: PropertyListing): string {
  if (!isBoilerplateDescription(listing.description)) {
    return listing.description.trim();
  }
  return generateListingDescription(listing);
}
