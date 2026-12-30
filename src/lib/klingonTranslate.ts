export const KLINGON_CODE = 'tlh';

export function isKlingonCode(code: string): boolean {
  const clean = code.trim().toLowerCase();
  return clean === 'tlh' || clean === 'tlh-latn' || clean === 'klingon';
}

/**
 * Longest-first phrase dictionary mapping RastreaPisos Spanish UI copy to
 * Klingon (tlhIngan Hol). Preserves numbers, prices, m², %, and brand names.
 */
const KLINGON_PHRASES: ReadonlyArray<readonly [string, string]> = [
  ['ver recorrido de ayuda para anuncio', 'De’ cha’meH qaS yIlegh'],
  ['ver recorrido de ayuda para', 'qaS yIlegh'],
  ['ver recorrido completo', 'qaS Hoch yIlegh'],
  ['ver fotos reales del anuncio original', 'cha’ghach ngo’ mIllogh yIlegh'],
  ['ver fotos reales', 'mIllogh yIlegh'],
  ['no tiene ascensor', 'wovbogh lI’wI’ ghajbe’'],
  ['sin ascensor', 'lI’wI’ Hutlh'],
  ['con ascensor', 'lI’wI’ ghaj'],
  ['ya he contactado', 'jIjatlhpu’'],
  ['no me interesa', 'jISaHbe’'],
  ['alquilado o no disponible', 'lughISpu’ pagh Hutlh'],
  ['todavía no has contactado', 'wej bIjatlhpu’'],
  ['mensajes enviados', 'QInmey ngeHta’'],
  ['ver descripción', 'QIjghach yIlegh'],
  ['agendar visita', 'much yIghItlh'],
  ['comprar este contacto', 'jatlhwI’vam yIje’'],
  ['añadir al carrito', 'ngaSwI’Daq yIchel'],
  ['limpiar filtros', 'yIvghach yIHoH'],
  ['aplicar filtros', 'yIvghach yIlo’'],
  ['ocultar filtros', 'yIvghach yISo’'],
  ['mostrar filtros', 'yIvghach yIcha’'],
  ['filtros de búsqueda', 'nejmeH yIvghachmey'],
  ['crear cuenta y probar', 'pong yIchenmoH ’ej yInID'],
  ['crear cuenta', 'pong yIchenmoH'],
  ['iniciar sesión', 'yI’el'],
  ['cerrar sesión', 'yImej'],
  ['mi cuenta', 'pongwIj'],
  ['panel de verificador', 'teHwI’ SeHghach'],
  ['tienda a la carta', 'ngevwI’ naQ'],
  ['tienda virtual', 'ngevwI’'],
  ['compra a la carta', 'yIje’'],
  ['ver ofertas', 'ngevwI’mey yIlegh'],
  ['ver como:', 'rur:'],
  ['ver como', 'rur'],
  ['seleccionar idioma', 'Hol yIwIv'],
  ['precio medio', 'Huch ’oH’a’'],
  ['más barato', 'Huch puS'],
  ['más caro', 'Huch law’'],
  ['referencia del anuncio', 'De’ pong'],
  ['fecha de publicación', 'maQ jaj'],
  ['antigüedad del anuncio', 'De’ ben'],
  ['sigue disponible', 'taHmeH'],
  ['porcentaje de', 'De’ SIbI’'],
  ['este anuncio', 'De’vam'],
  ['anuncio original', 'De’ ngo’'],
  ['imagen orientativa', 'mIllogh qeylIS'],
  ['ilustración creada', 'mIllogh chenmoHta’'],
  ['todos los idiomas', 'Hoch Holmey'],
  ['idiomas más usados', 'Holmey law’'],
  ['español (original)', 'ES ngo’'],
  ['reproducir voz', 'ghogh yIchu’'],
  ['pausar voz', 'ghogh yIyev'],
  ['voz desactivada', 'ghogh chu’be’'],
  ['voz activada', 'ghogh chu’'],
  ['ir al paso', 'mIwDaq yIjaH'],
  ['resultados', 'nejta’bogh'],
  ['habitaciones', 'pa’mey'],
  ['habitación', 'pa’'],
  ['baños', 'puchpa’mey'],
  ['baño', 'puchpa’'],
  ['propietario/a', 'juH pIn'],
  ['propietario', 'juH pIn'],
  ['propietaria', 'juH pIn'],
  ['ascensor', 'lI’wI’'],
  ['verificado', 'teHta’'],
  ['verificadores', 'teHwI’pu’'],
  ['verificador', 'teHwI’'],
  ['disponible', 'lajlaH'],
  ['alquilado', 'lughISpu’'],
  ['contactar', 'jatlh'],
  ['chatear', 'jatlhchuq'],
  ['descargar', 'Suq'],
  ['favoritos', 'parHa’bogh'],
  ['favorito', 'parHa’'],
  ['siguiente', 'veb'],
  ['anterior', 'pa’'],
  ['silencio', 'tam'],
  ['recorrido', 'qaS'],
  ['descripción', 'QIjghach'],
  ['teléfono', 'ghogh HablI’'],
  ['mensaje', 'QIn'],
  ['mensajes', 'QInmey'],
  ['visita', 'much'],
  ['informe', 'De’wI’'],
  ['carrito', 'ngaSwI’'],
  ['creditos', 'Huchmey'],
  ['créditos', 'Huchmey'],
  ['crédito', 'Huch'],
  ['comprar', 'yIje’'],
  ['ofertas', 'nobmey'],
  ['planes', 'nabmey'],
  ['buscar', 'yInej'],
  ['tienda', 'ngevwI’'],
  ['ayuda', 'QaH'],
  ['entrar', 'yI’el'],
  ['salir', 'yImej'],
  ['filtros', 'yIvghach'],
  ['filtro', 'yIvghach'],
  ['aplicar', 'yIlo’'],
  ['ocultar', 'yISo’'],
  ['mostrar', 'yIcha’'],
  ['limpiar', 'yIHoH'],
  ['precio', 'Huch'],
  ['barrio', 'vengHom'],
  ['zona', 'Sep'],
  ['ciudad', 'veng'],
  ['mapa', 'puH Duj'],
  ['ordenar', 'Duq'],
  ['recientes', 'chu’'],
  ['nuevo', 'chu’'],
  ['nueva', 'chu’'],
  ['todos', 'Hoch'],
  ['todas', 'Hoch'],
  ['todo', 'Hoch'],
  ['cerrar', 'yISoQ'],
  ['guardar', 'yIpol'],
  ['editar', 'yIchoH'],
  ['aceptar', 'yIlaj'],
  ['cancelar', 'yImej'],
  ['reintentar', 'yInIDqa’'],
  ['mínimo', 'mach'],
  ['máximo', 'tIn'],
  ['desde', 'vo’'],
  ['hasta', 'puS'],
  ['paso', 'mIw'],
  ['ahora', 'DaH'],
  ['aquí', 'naDev'],
  ['cuenta', 'pong'],
  ['gratis', 'DIlbe’'],
  ['contacto', 'jatlhwI’'],
  ['contactos', 'jatlhwI’pu’'],
  ['cliente', 'je’wI’'],
  ['anuncios', 'De’mey'],
  ['anuncio', 'De’'],
  ['fotos', 'mIllogh'],
  ['foto', 'mIllogh'],
  ['piso', 'Qoch'],
  ['pisos', 'Qochmey'],
  ['alquiler', 'ghISghach'],
  ['publicado', 'maQta’'],
  ['antigüedad', 'ben'],
  ['metros', 'juH’a’'],
  ['calidad', 'QaQ'],
  ['hola', 'nuqneH'],
  ['gracias', 'qatlho’'],
  ['sí', 'HISlaH'],
  ['no', 'ghobe’'],
  ['más', 'law’'],
  ['menos', 'puS'],
  ['ver', 'yIlegh'],
  ['con', 'tlhej'],
  ['sin', 'Hutlh'],
  ['para', 'meH'],
  ['por', 'vaD'],
  ['del', 'vo’'],
  ['de', 'vo’'],
  ['en', 'Daq'],
  ['el', '’oH'],
  ['la', '’oH'],
  ['los', 'bIH'],
  ['las', 'bIH'],
  ['un', 'wa’'],
  ['una', 'wa’'],
  ['y', '’ej'],
  ['o', 'pagh'],
];

// Sort once by descending phrase length so multi-word phrases always match before single words
const SORTED_PHRASES: ReadonlyArray<readonly [string, string, RegExp]> = [...KLINGON_PHRASES]
  .sort((a, b) => b[0].length - a[0].length)
  .map(([es, tlh]) => {
    const escaped = es.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'giu');
    return [es, tlh, regex] as const;
  });

// Exact case-insensitive single-word lookup for any remaining Spanish words
const WORD_MAP: Record<string, string> = {
  este: 'vam',
  esta: 'vam',
  estos: 'mey',
  estas: 'mey',
  ese: 'vetlh',
  esa: 'vetlh',
  que: 'bogh',
  como: 'rur',
  pero: '’ach',
  muy: 'qu’',
  solo: 'neH',
  también: 'je',
  cuando: 'DI’',
  donde: 'Daq',
  puede: 'laH',
  puedes: 'laH',
  podrás: 'laH',
  tienes: 'ghaj',
  tiene: 'ghaj',
  tienen: 'ghaj',
  está: 'oH',
  están: 'bIH',
  son: 'bIH',
  es: 'oH',
  será: 'moH',
  hay: 'tu’lu’',
  hace: 'ta’',
  hacer: 'ta’',
  tu: 'lIj',
  tus: 'lIj',
  su: 'Daj',
  sus: 'Daj',
  mi: 'wIj',
  mis: 'wIj',
  hoy: 'DaHjaj',
  ayer: 'wa’Hu’',
  días: 'jajmey',
  día: 'jaj',
  mes: 'jar',
  meses: 'jarmey',
  año: 'DIS',
  años: 'DISmey',
  idioma: 'Hol',
  idiomas: 'Holmey',
  lista: 'pongmey',
  búsqueda: 'nejghach',
  ayudar: 'QaH',
  enviar: 'ngeH',
  enviado: 'ngeHta’',
  elegir: 'wIv',
  pulsa: 'yIuy',
  pulsar: 'uy',
  botón: 'tlhoS',
  botones: 'tlhoSmey',
  pantalla: 'jIH',
  imagen: 'mIllogh',
  imágenes: 'mIlloghmey',
  original: 'ngo’',
  nombre: 'pong',
  correo: 'QIn',
  contraseña: 'mu’ghom',
  panel: 'SeHghach',
  opciones: 'wIvghach',
  opción: 'wIv',
  activa: 'chu’',
  activo: 'chu’',
  activado: 'chu’ta’',
  desactivada: 'chu’be’',
  estado: 'Dotlh',
  disponibles: 'lajlaHbogh',
  reales: 'teHbogh',
  directamente: 'tlhoQ',
  mejor: 'Qapqu’',
  mejores: 'Qapqu’bogh',
  siempre: 'reH',
  nunca: 'not',
  bueno: 'QaQ',
  bien: 'QaQ',
  mal: 'qab',
  listo: 'ru’',
};

const WORD_REGEX = /[\p{L}]+/gu;

function shouldSkipText(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (/^[\d\s€$£.,:;!?()[\]{}/\\+—–·•_%|-]+$/.test(trimmed)) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(trimmed)) return true;
  return false;
}

/**
 * Pure Spanish → Klingon (tlhIngan Hol) text translator for RastreaPisos UI.
 * Protects brand names (RastreaPisos, WhatsApp, Google), URLs, emails, and numbers.
 */
export function translateTextToKlingon(text: string): string {
  if (shouldSkipText(text)) return text;

  const leadingMatch = text.match(/^\s*/);
  const trailingMatch = text.match(/\s*$/);
  const leading = leadingMatch ? leadingMatch[0] : '';
  const trailing = trailingMatch ? trailingMatch[0] : '';
  const core = text.slice(leading.length, text.length - trailing.length);

  // Protect proper brand names with temporary tokens
  const tokens: string[] = [];
  let work = core.replace(/\b(RastreaPisos|WhatsApp|Google Translate|Google|tlhIngan Hol|Klingon)\b/gi, (m) => {
    const idx = tokens.push(m) - 1;
    return `\u0000${idx}\u0000`;
  });

  // Replace longest matching Spanish phrases first (protect replacements from re-matching)
  for (const [, tlh, regex] of SORTED_PHRASES) {
    regex.lastIndex = 0;
    work = work.replace(regex, (matched) => {
      const replacement =
        matched === matched.toUpperCase() && matched.length > 1
          ? tlh.toUpperCase()
          : tlh;
      const idx = tokens.push(replacement) - 1;
      return `\u0000${idx}\u0000`;
    });
  }

  // Fallback word-level substitution for remaining Spanish UI words
  work = work.replace(WORD_REGEX, (word) => {
    const lower = word.toLowerCase();
    const mapped = WORD_MAP[lower];
    if (!mapped) return word;
    if (word === word.toUpperCase() && word.length > 1) return mapped.toUpperCase();
    return mapped;
  });

  // Restore protected tokens
  work = work.replace(/\u0000(\d+)\u0000/g, (_, idxStr) => tokens[Number(idxStr)] ?? '');

  return `${leading}${work}${trailing}`;
}

/* -------------------------------------------------------------------------- */
/* Browser DOM applier with clean, lossless Spanish restoration                */
/* -------------------------------------------------------------------------- */

const SKIP_SELECTOR =
  '.notranslate, [translate="no"], script, style, noscript, code, pre, textarea, select, option, svg, #google_translate_element';

const TRANSLATED_ATTRS = ['placeholder', 'title', 'aria-label'] as const;

const originalTextMap = new WeakMap<Text, string>();
const appliedTextMap = new WeakMap<Text, string>();
const trackedTextNodes = new Set<Text>();

const originalAttrMap = new WeakMap<Element, Partial<Record<(typeof TRANSLATED_ATTRS)[number], string>>>();
const trackedAttrElements = new Set<Element>();

let observer: MutationObserver | null = null;
let isApplying = false;
let isActive = false;

function isInsideSkippedElement(node: Node): boolean {
  const el = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
  if (!el) return true;
  return Boolean(el.closest(SKIP_SELECTOR));
}

function translateSingleTextNode(node: Text): void {
  if (isInsideSkippedElement(node)) return;
  const current = node.nodeValue ?? '';
  if (!current.trim()) return;

  // Skip if we already applied Klingon and React hasn't changed it back
  if (appliedTextMap.get(node) === current) return;

  // Record latest Spanish source value before translating
  const translated = translateTextToKlingon(current);
  if (translated === current) return;

  originalTextMap.set(node, current);
  appliedTextMap.set(node, translated);
  trackedTextNodes.add(node);
  node.nodeValue = translated;
}

function translateElementAttrs(el: Element): void {
  if (isInsideSkippedElement(el)) return;
  for (const attr of TRANSLATED_ATTRS) {
    const val = el.getAttribute(attr);
    if (!val || !val.trim()) continue;
    const translated = translateTextToKlingon(val);
    if (translated === val) continue;

    let saved = originalAttrMap.get(el);
    if (!saved) {
      saved = {};
      originalAttrMap.set(el, saved);
    }
    if (!(attr in saved)) {
      saved[attr] = val;
    }
    trackedAttrElements.add(el);
    el.setAttribute(attr, translated);
  }
}

function walkAndTranslate(root: Node): void {
  if (typeof document === 'undefined') return;
  if (root.nodeType === Node.TEXT_NODE) {
    translateSingleTextNode(root as Text);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) {
    return;
  }
  if (root.nodeType === Node.ELEMENT_NODE && isInsideSkippedElement(root)) {
    return;
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (isInsideSkippedElement(node)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  let current = walker.nextNode();
  while (current) {
    translateSingleTextNode(current as Text);
    current = walker.nextNode();
  }

  if (root.nodeType === Node.ELEMENT_NODE) {
    const rootEl = root as Element;
    translateElementAttrs(rootEl);
    rootEl.querySelectorAll('[placeholder], [title], [aria-label]').forEach((el) => {
      translateElementAttrs(el);
    });
  }
}

function startObserver(): void {
  if (observer || typeof MutationObserver === 'undefined' || typeof document === 'undefined') {
    return;
  }
  observer = new MutationObserver((mutations) => {
    if (!isActive || isApplying) return;
    isApplying = true;
    try {
      for (const m of mutations) {
        if (m.type === 'characterData' && m.target.nodeType === Node.TEXT_NODE) {
          translateSingleTextNode(m.target as Text);
        } else if (m.type === 'childList') {
          m.addedNodes.forEach((added) => walkAndTranslate(added));
        }
      }
    } finally {
      isApplying = false;
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });
}

export function isKlingonTranslationActive(): boolean {
  return isActive;
}

export function applyKlingonDomTranslation(): void {
  if (typeof document === 'undefined') return;
  isActive = true;
  document.documentElement.setAttribute('data-rp-klingon', '1');
  isApplying = true;
  try {
    walkAndTranslate(document.body);
  } finally {
    isApplying = false;
  }
  startObserver();
}

export function restoreKlingonDomTranslation(): void {
  if (typeof document === 'undefined') return;
  isActive = false;
  document.documentElement.removeAttribute('data-rp-klingon');

  if (observer) {
    observer.disconnect();
    observer = null;
  }

  isApplying = true;
  try {
    for (const node of trackedTextNodes) {
      if (node.isConnected) {
        const original = originalTextMap.get(node);
        if (original !== undefined && node.nodeValue === appliedTextMap.get(node)) {
          node.nodeValue = original;
        }
      }
      originalTextMap.delete(node);
      appliedTextMap.delete(node);
    }
    trackedTextNodes.clear();

    for (const el of trackedAttrElements) {
      if (el.isConnected) {
        const saved = originalAttrMap.get(el);
        if (saved) {
          for (const attr of TRANSLATED_ATTRS) {
            if (saved[attr] !== undefined) {
              el.setAttribute(attr, saved[attr] as string);
            }
          }
        }
      }
      originalAttrMap.delete(el);
    }
    trackedAttrElements.clear();
  } finally {
    isApplying = false;
  }
}
