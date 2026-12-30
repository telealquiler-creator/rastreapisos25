import type { AppView, FilterState } from '../types';
import type { RentalGuideId } from './rentalGuides';

export type LupaSortOption = 'recent' | 'price-asc' | 'price-desc';

export type LupaAction =
  | {
      type: 'apply_filters';
      label: string;
      patch: Partial<FilterState>;
      propertyTypes?: string[];
      replacePropertyTypes?: boolean;
      replaceLocations?: boolean;
    }
  | { type: 'reset_filters'; label: string }
  | { type: 'set_sort'; label: string; sortBy: LupaSortOption }
  | { type: 'open_guide'; label: string; guideId: RentalGuideId }
  | { type: 'navigate'; label: string; view: AppView }
  | { type: 'open_cart'; label: string }
  | { type: 'open_tour'; label: string; fullMode?: boolean }
  | { type: 'open_filters_drawer'; label: string };

export interface LupaAssistantContext {
  provinces: string[];
  cities: string[];
  neighborhoods: string[];
  totalListings: number;
  filteredCount: number;
}

export interface LupaReply {
  matched: boolean;
  reply: string;
  actions: LupaAction[];
  suggestions?: string[];
}

export const LUPA_DEFAULT_SUGGESTIONS: string[] = [
  'Habitaciones hasta 500 €',
  'Pisos en Benimaclet',
  'Ordenar más baratos',
  '¿Cuánto hay que ganar?',
  'Anuncios verificados',
  'Quitar filtros',
];

export function normalizeSpanishSearch(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s€.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseEuroAmount(raw: string): number | null {
  const cleaned = raw.replace(/\./g, '').replace(',', '.').trim();
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 50 || value > 20000) return null;
  return Math.round(value);
}

function findMatchingLocations(
  normalizedText: string,
  candidates: string[],
  maxMatches = 3
): string[] {
  const padded = ` ${normalizedText} `;
  const scored = candidates
    .map((label) => ({
      label,
      norm: normalizeSpanishSearch(label),
    }))
    .filter((entry) => entry.norm.length >= 3)
    .sort((a, b) => b.norm.length - a.norm.length);

  const matched: string[] = [];
  const usedNorms: string[] = [];
  for (const entry of scored) {
    if (matched.length >= maxMatches) break;
    if (usedNorms.some((u) => u.includes(entry.norm))) continue;
    if (padded.includes(` ${entry.norm} `)) {
      matched.push(entry.label);
      usedNorms.push(entry.norm);
    }
  }
  return matched;
}

function parsePropertyTypes(norm: string): string[] {
  const out: string[] = [];
  if (/\b(habitacion|habitaciones|hab|cuarto|cuartos)\b/.test(norm)) {
    out.push('Habitación');
  }
  if (/\b(piso|pisos|vivienda|viviendas)\b/.test(norm)) {
    out.push('Piso');
  }
  if (/\b(apartamento|apartamentos|apto|aptos)\b/.test(norm)) {
    out.push('Apartamento');
  }
  if (/\b(estudio|estudios|loft)\b/.test(norm)) {
    out.push('Estudio');
  }
  if (/\b(atico|aticos)\b/.test(norm)) {
    out.push('Ático');
  }
  if (/\b(duplex)\b/.test(norm)) {
    out.push('Dúplex');
  }
  if (/\b(casa|casas|chalet|chalets|adosado)\b/.test(norm)) {
    out.push('Casa / Chalet');
  }
  return out;
}

function parsePriceBounds(norm: string): { minPrice?: string; maxPrice?: string } {
  const numPattern = '(\\d{1,2}\\.\\d{3}|\\d{3,5})';
  const betweenRegex = new RegExp(
    `\\bentre\\s+${numPattern}\\s*(?:€|eur|euros?)?\\s*(?:y|a|-)\\s+${numPattern}`,
    'i'
  );
  const betweenMatch = norm.match(betweenRegex);
  if (betweenMatch) {
    const a = parseEuroAmount(betweenMatch[1]);
    const b = parseEuroAmount(betweenMatch[2]);
    if (a !== null && b !== null) {
      const min = Math.min(a, b);
      const max = Math.max(a, b);
      return { minPrice: String(min), maxPrice: String(max) };
    }
  }

  let minPrice: string | undefined;
  let maxPrice: string | undefined;

  const maxRegex = new RegExp(
    `\\b(?:menos de|hasta|maximo|max|por debajo de|no supere|tope|presupuesto de|bajo|inferior a)\\s+${numPattern}`,
    'i'
  );
  const maxMatch = norm.match(maxRegex);
  if (maxMatch) {
    const val = parseEuroAmount(maxMatch[1]);
    if (val !== null) maxPrice = String(val);
  }

  const minRegex = new RegExp(
    `\\b(?:mas de|desde|minimo|min|a partir de|superior a|por encima de)\\s+${numPattern}`,
    'i'
  );
  const minMatch = norm.match(minRegex);
  if (minMatch) {
    const val = parseEuroAmount(minMatch[1]);
    if (val !== null) minPrice = String(val);
  }

  return { minPrice, maxPrice };
}

function parseDirectLookup(rawText: string): {
  referenceQuery?: string;
  phoneQuery?: string;
} {
  const refMatch = rawText.match(/\bRP[-\s]?(\d{2,6})\b/i);
  if (refMatch) {
    return { referenceQuery: `RP-${refMatch[1]}` };
  }
  const phoneMatch = rawText.match(/\b([6789](?:[\s.-]?\d){8})\b/);
  if (phoneMatch) {
    return { phoneQuery: phoneMatch[1].replace(/\D/g, '') };
  }
  return {};
}

export function parseLocalLupaCommand(
  rawText: string,
  context: LupaAssistantContext
): LupaReply {
  const trimmed = rawText.trim();
  const norm = normalizeSpanishSearch(trimmed);

  if (!norm) {
    return {
      matched: true,
      reply:
        '¡Hola! Soy Lupita. Dime qué piso o habitación buscas, un precio máximo, un barrio o pregúntame cualquier duda.',
      actions: [],
      suggestions: LUPA_DEFAULT_SUGGESTIONS,
    };
  }

  // 1) Pure greeting
  if (/^(hola|buenas|hey|ey|buenos dias|buenas tardes|buenas noches|que tal)$/.test(norm)) {
    return {
      matched: true,
      reply:
        `¡Hola! Soy Lupita, la lupa de RastreaPisos. Ahora tienes ${context.filteredCount} anuncios en pantalla. Dime o háblame por el micro: «habitaciones hasta 500 €», «pisos en Benimaclet», «verificados» o «¿cómo funciona?».`,
      actions: [],
      suggestions: LUPA_DEFAULT_SUGGESTIONS,
    };
  }

  // 2) Reset filters
  if (
    /\b(limpiar|quitar|borrar|resetear|restablecer|quita|borra|elimina)\b.*\b(filtro|filtros)\b/.test(
      norm
    ) ||
    /^(ver todos|todos los anuncios|mostrar todos|sin filtros|reiniciar filtros)$/.test(norm)
  ) {
    return {
      matched: true,
      reply: '¡Listo! He quitado todos los filtros para que vuelvas a ver el listado completo.',
      actions: [{ type: 'reset_filters', label: 'Filtros restablecidos' }],
      suggestions: ['Habitaciones hasta 500 €', 'Ordenar más baratos', 'Anuncios verificados'],
    };
  }

  // 3) Guides detection
  if (
    /\b(estafa|estafan|timo|fraude|falso|senales de alerta)\b/.test(norm) &&
    !/\b(buscar|filtrar|piso en)\b/.test(norm)
  ) {
    return {
      matched: true,
      reply:
        '¡Ojo con las estafas! Te abro la guía para alquilar sin que te estafen (señales de alarma, qué no pagar antes de ver y cómo comprobar que es particular).',
      actions: [
        {
          type: 'open_guide',
          label: 'Abrir guía anti-estafa',
          guideId: 'anti-estafa',
        },
      ],
    };
  }
  if (
    /\b(cuanto.*ganar|ganar.*propietario|solvencia|calculadora.*sueldo|sueldo.*necesito|ingresos.*necesito|regla del 35|35%|40%)\b/.test(
      norm
    )
  ) {
    return {
      matched: true,
      reply:
        '¡Te llevo directa a la guía «¿Cuánto tienes que ganar para que el propietario te acepte?», donde además tienes la calculadora rápida!',
      actions: [
        {
          type: 'open_guide',
          label: 'Abrir guía ¿Cuánto ganar?',
          guideId: 'cuanto-ganar',
        },
      ],
    };
  }
  if (
    /\b(documentos|papel|papeles|nomina|nominas|dossier|contrato de trabajo|que te pide)\b/.test(
      norm
    )
  ) {
    return {
      matched: true,
      reply:
        'Aquí tienes la guía con todos los documentos que suele pedir el propietario y cómo preparar tu carpeta para destacar el primero.',
      actions: [
        {
          type: 'open_guide',
          label: 'Abrir guía de documentos',
          guideId: 'documentos',
        },
      ],
    };
  }
  if (
    /\b(motivos.*no alquilan|por que no me alquilan|me rechazan|no me aceptan|trucos.*propietario)\b/.test(
      norm
    )
  ) {
    return {
      matched: true,
      reply:
        'Te abro la guía con los motivos reales por los que los propietarios descartan candidatos y cómo darle la vuelta.',
      actions: [
        {
          type: 'open_guide',
          label: 'Abrir guía de motivos',
          guideId: 'motivos-rechazo',
        },
      ],
    };
  }
  if (/\b(guia|guias)\b/.test(norm)) {
    return {
      matched: true,
      reply:
        'Las 5 guías prácticas de RastreaPisos están incluidas en cualquier pase Premium. Te abro la primera y desde ahí puedes cambiar entre las 5 o descargarlas en HTML o PDF.',
      actions: [
        {
          type: 'open_guide',
          label: 'Ver las 5 guías',
          guideId: 'anti-estafa',
        },
      ],
    };
  }

  // 4) Direct navigation / utility actions
  if (/\b(abrir|ver|ir al|ensena|muestra)\b.*\bcarrito\b/.test(norm) || norm === 'carrito') {
    return {
      matched: true,
      reply: 'Te abro el carrito para que revises tus artículos o pases.',
      actions: [{ type: 'open_cart', label: 'Abrir carrito' }],
    };
  }
  if (/\b(recorrido|tutorial|tour|ensename la web|como se usa|como funciona esto)\b/.test(norm)) {
    return {
      matched: true,
      reply: '¡Te lanzo el recorrido guiado paso a paso para que le saques todo el partido a RastreaPisos!',
      actions: [{ type: 'open_tour', label: 'Iniciar recorrido completo', fullMode: true }],
    };
  }
  if (/\b(abrir|ver|mostrar|ir a)\b.*\b(filtros|panel de filtros)\b/.test(norm)) {
    return {
      matched: true,
      reply: 'Te abro el panel de filtros para que puedas afinar cada detalle.',
      actions: [{ type: 'open_filters_drawer', label: 'Abrir filtros' }],
    };
  }
  if (/\b(tienda|pases|cuanto cuesta|precios de los pases|tarifas|hacerme premium|suscripcion)\b/.test(norm)) {
    return {
      matched: true,
      reply:
        'Todos los pases son de pago único y sin renovaciones automáticas. Te llevo a la Tienda para que veas precios y pases.',
      actions: [{ type: 'navigate', label: 'Ir a la Tienda', view: 'tienda' }],
    };
  }
  if (/\b(agenda|mis visitas|calendario|visitas agendadas)\b/.test(norm)) {
    return {
      matched: true,
      reply: 'Te abro tu Agenda de visitas para ver o editar tus citas.',
      actions: [{ type: 'navigate', label: 'Ir a Mis visitas', view: 'visitas' }],
    };
  }
  if (/\b(mis facturas|factura|facturas)\b/.test(norm)) {
    return {
      matched: true,
      reply: 'Te llevo a la sección de Facturas de tu cuenta.',
      actions: [{ type: 'navigate', label: 'Ir a Facturas', view: 'facturas' }],
    };
  }
  if (/\b(mi cuenta|mi perfil|perfil)\b/.test(norm)) {
    return {
      matched: true,
      reply: 'Te llevo a tu perfil de usuario.',
      actions: [{ type: 'navigate', label: 'Ir a Mi perfil', view: 'perfil' }],
    };
  }
  if (/\b(ir a|ver|mis)\s+contactados\b/.test(norm) || norm === 'contactados') {
    return {
      matched: true,
      reply: 'Te abro tu lista de anuncios contactados.',
      actions: [{ type: 'navigate', label: 'Ver contactados', view: 'contactados' }],
    };
  }
  if (/\b(ir a|ver|mis)\s+favoritos\b/.test(norm) && !/\bfiltrar|solo\b/.test(norm)) {
    return {
      matched: true,
      reply: 'Te abro tu lista de anuncios favoritos.',
      actions: [{ type: 'navigate', label: 'Ver favoritos', view: 'favoritos' }],
    };
  }

  // 5) Compound filter & sort parser
  const actions: LupaAction[] = [];
  const summaryParts: string[] = [];

  const lookup = parseDirectLookup(trimmed);
  const propTypes = parsePropertyTypes(norm);
  const priceBounds = parsePriceBounds(norm);
  const matchedNeighborhoods = findMatchingLocations(norm, context.neighborhoods);
  const matchedCities = findMatchingLocations(norm, context.cities);
  const matchedProvinces = findMatchingLocations(norm, context.provinces);

  const filterPatch: Partial<FilterState> = {};
  let hasFilterChange = false;

  if (lookup.referenceQuery) {
    filterPatch.referenceQuery = lookup.referenceQuery;
    hasFilterChange = true;
    summaryParts.push(`referencia ${lookup.referenceQuery}`);
  }
  if (lookup.phoneQuery) {
    filterPatch.phoneQuery = lookup.phoneQuery;
    hasFilterChange = true;
    summaryParts.push(`teléfono ${lookup.phoneQuery}`);
  }
  if (propTypes.length > 0) {
    hasFilterChange = true;
    summaryParts.push(propTypes.join(', '));
  }
  if (matchedNeighborhoods.length > 0) {
    filterPatch.neighborhoods = matchedNeighborhoods;
    hasFilterChange = true;
    summaryParts.push(`barrio ${matchedNeighborhoods.join(', ')}`);
  } else if (matchedCities.length > 0) {
    filterPatch.cities = matchedCities;
    hasFilterChange = true;
    summaryParts.push(`localidad ${matchedCities.join(', ')}`);
  } else if (matchedProvinces.length > 0) {
    filterPatch.provinces = matchedProvinces;
    hasFilterChange = true;
    summaryParts.push(`provincia ${matchedProvinces.join(', ')}`);
  }
  if (priceBounds.minPrice) {
    filterPatch.minPrice = priceBounds.minPrice;
    hasFilterChange = true;
    summaryParts.push(`desde ${priceBounds.minPrice} €`);
  }
  if (priceBounds.maxPrice) {
    filterPatch.maxPrice = priceBounds.maxPrice;
    hasFilterChange = true;
    summaryParts.push(`hasta ${priceBounds.maxPrice} €`);
  }

  if (/\b(solo\s+favoritos|mis favoritos|filtrar favoritos)\b/.test(norm)) {
    filterPatch.onlyFavorites = true;
    hasFilterChange = true;
    summaryParts.push('solo favoritos');
  }
  if (/\b(verificado|verificados|anuncios verificados|con informe)\b/.test(norm)) {
    filterPatch.onlyVerified = true;
    hasFilterChange = true;
    summaryParts.push('solo verificados');
  }
  if (/\b(whatsapp|con whatsapp|contactables por whatsapp)\b/.test(norm)) {
    filterPatch.onlyWhatsAppContactable = true;
    hasFilterChange = true;
    summaryParts.push('contactables por WhatsApp');
  }
  if (/\b(responde|responden)\b/.test(norm) && /\b(propietario|dueno)\b/.test(norm)) {
    filterPatch.onlyOwnerReplies = true;
    hasFilterChange = true;
    summaryParts.push('propietarios que responden');
  }
  if (/\b(ocultar|sin|quita|quitar|esconde|esconder)\b.*\bcontactad/.test(norm)) {
    filterPatch.hideContacted = true;
    hasFilterChange = true;
    summaryParts.push('ocultar contactados');
  }
  if (/\b(ocultar|sin|quita|quitar|esconde|esconder)\b.*\bdescartad/.test(norm)) {
    filterPatch.hideDiscarded = true;
    hasFilterChange = true;
    summaryParts.push('ocultar descartados');
  }
  if (/\b(ocultar|sin|quita|quitar|esconde|esconder)\b.*\bno contesta/.test(norm)) {
    filterPatch.hideNoAnswer = true;
    hasFilterChange = true;
    summaryParts.push('ocultar no contesta');
  }
  if (/\b(sin repetir|un anuncio por telefono|no repetir|unicos)\b/.test(norm)) {
    filterPatch.ownerRepeatFilter = 'unique';
    hasFilterChange = true;
    summaryParts.push('1 anuncio por teléfono');
  }

  let sortBy: LupaSortOption | null = null;
  if (/\b(mas barat|baratos|barato|menor a mayor|precio bajo|economico|economicos)\b/.test(norm)) {
    sortBy = 'price-asc';
  } else if (/\b(mas car|caros|caro|mayor a menor|precio alto)\b/.test(norm)) {
    sortBy = 'price-desc';
  } else if (/\b(mas recient|recientes|mas nuevo|ultimos|ordenar por fecha)\b/.test(norm)) {
    sortBy = 'recent';
  }

  // Only treat plain "solo favoritos" / filter command without FAQ question mark unless explicit action
  if (hasFilterChange || sortBy) {
    if (hasFilterChange) {
      actions.push({
        type: 'apply_filters',
        label: `Aplicado: ${summaryParts.join(' · ')}`,
        patch: filterPatch,
        propertyTypes: propTypes.length > 0 ? propTypes : undefined,
        replacePropertyTypes: propTypes.length > 0,
        replaceLocations:
          matchedNeighborhoods.length > 0 ||
          matchedCities.length > 0 ||
          matchedProvinces.length > 0,
      });
    }
    if (sortBy) {
      const sortLabel =
        sortBy === 'price-asc'
          ? 'Orden: más baratos'
          : sortBy === 'price-desc'
          ? 'Orden: más caros'
          : 'Orden: más recientes';
      actions.push({ type: 'set_sort', label: sortLabel, sortBy });
      summaryParts.push(sortLabel.toLowerCase());
    }
    return {
      matched: true,
      reply: `¡Hecho! He actualizado el listado con: ${summaryParts.join(' · ')}. Si quieres ajustar algo más o quitar los filtros, ¡pídemelo!`,
      actions,
      suggestions: ['Ordenar más baratos', 'Anuncios verificados', 'Quitar filtros'],
    };
  }

  // 6) Instant FAQs (no API cost!)
  if (/\b(colores|verde|azul|naranja|porcentaje|media)\b.*\b(precio|precios)?\b/.test(norm)) {
    return {
      matched: true,
      reply:
        'Los colores te ayudan a detectar chollos de un vistazo: verde = por debajo de la media (barato), azul = en la media, y naranja = por encima de la media.',
      actions: [],
      suggestions: ['Ordenar más baratos', 'Habitaciones hasta 500 €'],
    };
  }
  if (/\b(whatsapp|mensaje|contactar|chatear|escribir al propietario)\b/.test(norm)) {
    return {
      matched: true,
      reply:
        'Pulsa el botón verde «CHATEAR» o cualquiera de los 3 mensajes TOP sugeridos dentro del anuncio para abrir WhatsApp con un texto ya redactado para ti.',
      actions: [],
      suggestions: ['Abrir guía de documentos', 'Ver las 5 guías'],
    };
  }
  if (/\b(renueva|renovacion|automatica|permanencia|cancelar)\b/.test(norm)) {
    return {
      matched: true,
      reply:
        '¡Tranquilidad total! En RastreaPisos todos los pases y desbloqueos son de pago único, sin suscripciones ni renovaciones automáticas.',
      actions: [{ type: 'navigate', label: 'Ver pases en Tienda', view: 'tienda' }],
    };
  }
  if (/\b(disponibilidad|estimada|antiguedad)\b/.test(norm)) {
    return {
      matched: true,
      reply:
        'La disponibilidad estimada es un porcentaje orientativo según los días que lleva publicado el anuncio: cuanto más reciente es, más probable es que siga libre.',
      actions: [],
      suggestions: ['Ordenar más recientes', 'Anuncios verificados'],
    };
  }

  // Not matched locally -> let server-side Gemini answer naturally!
  return {
    matched: false,
    reply: '',
    actions: [],
  };
}
