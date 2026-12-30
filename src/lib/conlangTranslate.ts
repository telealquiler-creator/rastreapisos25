export const ELVISH_CODE = 'sjn';
export const VULCAN_CODE = 'vul';
export const NAVI_CODE = 'x-navi';
export const BELTER_CODE = 'x-belter';
export const MANDOA_CODE = 'x-mandoa';
export const VALYRIAN_CODE = 'x-valyrian';
export const DOTHRAKI_CODE = 'x-dothraki';
export const YODA_CODE = 'x-yoda';
export const GUNGAN_CODE = 'x-gungan';
export const ANCIENT_GREEK_CODE = 'grc';
export const EGYPTIAN_CODE = 'x-egyptian';
export const MAYA_CODE = 'x-maya';

export const EXTRA_CONLANG_CODES = [
  ELVISH_CODE,
  VULCAN_CODE,
  NAVI_CODE,
  BELTER_CODE,
  MANDOA_CODE,
  VALYRIAN_CODE,
  DOTHRAKI_CODE,
  YODA_CODE,
  GUNGAN_CODE,
  ANCIENT_GREEK_CODE,
  EGYPTIAN_CODE,
  MAYA_CODE,
] as const;

export type ExtraConlangCode = (typeof EXTRA_CONLANG_CODES)[number];

export function isElvishCode(code: string): boolean {
  const clean = code.trim().toLowerCase();
  return (
    clean === 'sjn' ||
    clean === 'elfico' ||
    clean === 'élfico' ||
    clean === 'elvish' ||
    clean === 'sindarin' ||
    clean === 'edhellen' ||
    clean === 'quenya' ||
    clean === 'qya'
  );
}

export function isVulcanCode(code: string): boolean {
  const clean = code.trim().toLowerCase();
  return (
    clean === 'vul' ||
    clean === 'vulcano' ||
    clean === 'vulcan' ||
    clean === 'vuhlkansu' ||
    clean === 'vulcaniano'
  );
}

export function resolveExtraConlangCode(code: string): ExtraConlangCode | null {
  const clean = code.trim().toLowerCase();
  if (isElvishCode(clean)) return ELVISH_CODE;
  if (isVulcanCode(clean)) return VULCAN_CODE;
  if (clean === 'x-navi' || clean === 'navi' || clean === "na'vi" || clean === 'na’vi' || clean === 'pandora') {
    return NAVI_CODE;
  }
  if (
    clean === 'x-belter' ||
    clean === 'belter' ||
    clean === 'belter creole' ||
    clean === 'lang belta' ||
    clean === 'beltalowda' ||
    clean === 'expanse'
  ) {
    return BELTER_CODE;
  }
  if (
    clean === 'x-mandoa' ||
    clean === 'mandoa' ||
    clean === "mando'a" ||
    clean === 'mando’a' ||
    clean === 'mandaloriano' ||
    clean === 'mandalorian' ||
    clean === 'beskar'
  ) {
    return MANDOA_CODE;
  }
  if (
    clean === 'x-valyrian' ||
    clean === 'valyrian' ||
    clean === 'valyrio' ||
    clean === 'alto valyrio' ||
    clean === 'high valyrian' ||
    clean === 'valyrio mazis'
  ) {
    return VALYRIAN_CODE;
  }
  if (clean === 'x-dothraki' || clean === 'dothraki' || clean === 'khalasar') {
    return DOTHRAKI_CODE;
  }
  if (
    clean === 'x-yoda' ||
    clean === 'yoda' ||
    clean === 'yodish' ||
    clean === 'maestro yoda' ||
    clean === 'dialecto yoda' ||
    clean === 'dialecto de yoda'
  ) {
    return YODA_CODE;
  }
  if (
    clean === 'x-gungan' ||
    clean === 'gungan' ||
    clean === 'jar jar' ||
    clean === 'jarjar' ||
    clean === 'jar jar binks' ||
    clean === 'binks' ||
    clean === 'meesa'
  ) {
    return GUNGAN_CODE;
  }
  if (
    clean === 'grc' ||
    clean === 'griego antiguo' ||
    clean === 'ancient greek' ||
    clean === 'koine' ||
    clean === 'koiné' ||
    clean === 'atico' ||
    clean === 'ático'
  ) {
    return ANCIENT_GREEK_CODE;
  }
  if (
    clean === 'x-egyptian' ||
    clean === 'egipcio' ||
    clean === 'egyptian' ||
    clean === 'jeroglifico' ||
    clean === 'jeroglífico' ||
    clean === 'jeroglificos' ||
    clean === 'jeroglíficos' ||
    clean === 'jeroglificos egipcios' ||
    clean === 'jeroglíficos egipcios' ||
    clean === 'hieroglyphs'
  ) {
    return EGYPTIAN_CODE;
  }
  if (
    clean === 'x-maya' ||
    clean === 'maya' ||
    clean === 'mayan' ||
    clean === 'jeroglificos mayas' ||
    clean === 'jeroglíficos mayas' ||
    clean === 'glifos mayas'
  ) {
    return MAYA_CODE;
  }
  return null;
}

export function isExtraConlangCode(code: string): code is ExtraConlangCode {
  return resolveExtraConlangCode(code) !== null;
}

type PhraseList = ReadonlyArray<readonly [string, string]>;
type WordMap = Record<string, string>;

interface ConlangDictionary {
  phrases: PhraseList;
  words: WordMap;
}

/* -------------------------------------------------------------------------- */
/* Dictionaries                                                                */
/* -------------------------------------------------------------------------- */

const ELVISH_DICT: ConlangDictionary = {
  phrases: [
    ['ver recorrido de ayuda para anuncio', 'Tiro i randir nath ar an íl'],
    ['ver recorrido de ayuda para', 'Tiro i randir nath'],
    ['ver recorrido completo', 'Tiro i randir pân'],
    ['ver fotos reales del anuncio original', 'Tiro i thil annui en íl iaur'],
    ['ver fotos reales', 'Tiro i thil annui'],
    ['no tiene ascensor', 'û-gar i-arad'],
    ['sin ascensor', 'pen arad'],
    ['con ascensor', 'na arad'],
    ['ya he contactado', 'ephedinnen ahir'],
    ['no me interesa', 'û-inîdhon'],
    ['alquilado o no disponible', 'haelonnen egor û-vaur'],
    ['todavía no has contactado', 'û-pedich cîn'],
    ['mensajes enviados', 'nethir mînath'],
    ['ver descripción', 'Tiro i pedith'],
    ['agendar visita', 'Teitho i govad'],
    ['comprar este contacto', 'Mano i govad sin'],
    ['añadir al carrito', 'Onno vi gâr'],
    ['limpiar filtros', 'Puio i thêl'],
    ['aplicar filtros', 'Caro i thêl'],
    ['ocultar filtros', 'Delio i thêl'],
    ['mostrar filtros', 'Tanno i thêl'],
    ['filtros de búsqueda', 'thêl en cîr'],
    ['crear cuenta y probar', 'Echio thîr a thano'],
    ['crear cuenta', 'Echio thîr'],
    ['iniciar sesión', 'Minno'],
    ['cerrar sesión', 'Telio'],
    ['mi cuenta', 'nîn thîr'],
    ['panel de verificador', 'thâm en tírann'],
    ['tienda a la carta', 'mbâr-man pân'],
    ['tienda virtual', 'mbâr-man'],
    ['compra a la carta', 'mano'],
    ['ver ofertas', 'Tiro i nath'],
    ['ver como:', 'tiro sui:'],
    ['ver como', 'tiro sui'],
    ['seleccionar idioma', 'Cílo i lam'],
    ['precio medio', 'mîr ened'],
    ['más barato', 'mîr tithen'],
    ['más caro', 'mîr daer'],
    ['referencia del anuncio', 'ess en íl'],
    ['fecha de publicación', 'aur en neth'],
    ['antigüedad del anuncio', 'iaur en íl'],
    ['sigue disponible', 'dartha maur'],
    ['porcentaje de', 'edhellen o'],
    ['este anuncio', 'íl sin'],
    ['anuncio original', 'íl iaur'],
    ['imagen orientativa', 'thil hen'],
    ['ilustración creada', 'thil echannen'],
    ['todos los idiomas', 'pân i lîm'],
    ['idiomas más usados', 'lîm amren'],
    ['español (original)', 'ES iaur'],
    ['reproducir voz', 'Pado lam'],
    ['pausar voz', 'Dartho lam'],
    ['voz desactivada', 'lam lîn û-var'],
    ['voz activada', 'lam lîn var'],
    ['ir al paso', 'Bado na thind'],
    ['resultados', 'irchîr'],
    ['habitaciones', 'samb'],
    ['habitación', 'sam'],
    ['baños', 'lîw'],
    ['baño', 'lîw'],
    ['propietario/a', 'hîr/hîril bar'],
    ['propietario', 'hîr bar'],
    ['propietaria', 'hîril bar'],
    ['ascensor', 'arad'],
    ['verificado', 'tírannen'],
    ['verificadores', 'tírinn'],
    ['verificador', 'tírann'],
    ['disponible', 'maur'],
    ['alquilado', 'haelonnen'],
    ['contactar', 'govado'],
    ['chatear', 'pedith'],
    ['descargar', 'tulo'],
    ['favoritos', 'mellyn'],
    ['favorito', 'mellon'],
    ['siguiente', 'ab'],
    ['anterior', 'io'],
    ['silencio', 'dîn'],
    ['recorrido', 'randir'],
    ['descripción', 'pedith'],
    ['teléfono', 'rûth-lam'],
    ['mensaje', 'neth'],
    ['mensajes', 'nethir'],
    ['visita', 'govad'],
    ['informe', 'parf'],
    ['carrito', 'gâr'],
    ['creditos', 'mîr'],
    ['créditos', 'mîr'],
    ['crédito', 'mîr'],
    ['comprar', 'mano'],
    ['ofertas', 'nath'],
    ['planes', 'nîdh'],
    ['buscar', 'Cîro'],
    ['tienda', 'Mbâr'],
    ['ayuda', 'Rêd'],
    ['entrar', 'Minno'],
    ['salir', 'Gwenno'],
    ['filtros', 'Thêl'],
    ['filtro', 'Thêl'],
    ['aplicar', 'Caro'],
    ['ocultar', 'Delio'],
    ['mostrar', 'Tanno'],
    ['limpiar', 'Puio'],
    ['precio', 'mîr'],
    ['barrio', 'gondor-gwaith'],
    ['zona', 'ardh'],
    ['ciudad', 'ost'],
    ['mapa', 'parf-dor'],
    ['ordenar', 'têlo'],
    ['recientes', 'cîl'],
    ['nuevo', 'cîl'],
    ['nueva', 'cîl'],
    ['todos', 'pân'],
    ['todas', 'pân'],
    ['todo', 'pân'],
    ['cerrar', 'Sollo'],
    ['guardar', 'Hebo'],
    ['editar', 'Presto'],
    ['aceptar', 'Lavo'],
    ['cancelar', 'Avaro'],
    ['reintentar', 'Ad-thano'],
    ['mínimo', 'pîn'],
    ['máximo', 'beleg'],
    ['desde', 'o'],
    ['hasta', 'na'],
    ['paso', 'thind'],
    ['ahora', 'sí'],
    ['aquí', 'sí'],
    ['cuenta', 'thîr'],
    ['gratis', 'pen mîr'],
    ['contacto', 'govad'],
    ['contactos', 'govadir'],
    ['cliente', 'edhel'],
    ['anuncios', 'ílir'],
    ['anuncio', 'íl'],
    ['fotos', 'thil'],
    ['foto', 'thil'],
    ['piso', 'bar'],
    ['pisos', 'barad'],
    ['alquiler', 'haelon'],
    ['publicado', 'nethannen'],
    ['antigüedad', 'iaur'],
    ['metros', 'andrath'],
    ['calidad', 'maer'],
    ['hola', 'Mae govannen'],
    ['gracias', 'Hannon le'],
    ['sí', 'Mâ'],
    ['no', 'Lâ'],
    ['más', 'am'],
    ['menos', 'pen'],
    ['ver', 'Tiro'],
    ['con', 'na'],
    ['sin', 'pen'],
    ['para', 'an'],
    ['por', 'o'],
    ['del', 'en'],
    ['de', 'en'],
    ['en', 'vi'],
    ['el', 'i'],
    ['la', 'i'],
    ['los', 'in'],
    ['las', 'in'],
    ['un', 'mîn'],
    ['una', 'mîn'],
    ['y', 'a'],
    ['o', 'egor'],
  ],
  words: {
    este: 'sin', esta: 'sin', estos: 'sin', estas: 'sin', ese: 'en', esa: 'en',
    que: 'i', como: 'sui', pero: 'dan', muy: 'an-', solo: 'er', también: 'hîn',
    cuando: 'îr', donde: 'mas', puede: 'pol', puedes: 'polich', podrás: 'polathach',
    tienes: 'garich', tiene: 'gâr', tienen: 'garir', está: 'nâ', están: 'nar',
    son: 'nar', es: 'nâ', será: 'naetha', hay: 'nâ', hace: 'câr', hacer: 'caro',
    tu: 'lîn', tus: 'lîn', su: 'tîn', sus: 'tîn', mi: 'nîn', mis: 'nîn',
    hoy: 'sîr', ayer: 'iaur-aur', días: 'eryn', día: 'aur', mes: 'astar',
    meses: 'estair', año: 'îd', años: 'îdh', idioma: 'lam', idiomas: 'lîm',
    lista: 'teith', búsqueda: 'cîr', ayudar: 'rêdo', enviar: 'mento',
    enviado: 'mentannen', elegir: 'cílo', pulsa: 'daro', pulsar: 'daro',
    botón: 'gond', botones: 'gynd', pantalla: 'cenn', imagen: 'thil',
    imágenes: 'thil', original: 'iaur', nombre: 'ess', correo: 'parf-lam',
    contraseña: 'tang-ess', panel: 'thâm', opciones: 'cîl', opción: 'cîl',
    activa: 'cuin', activo: 'cuin', activado: 'cuinnen', desactivada: 'û-cuin',
    estado: 'ind', disponibles: 'maur', reales: 'annui', directamente: 'têw',
    mejor: 'maer', mejores: 'maer', siempre: 'ui', nunca: 'û-ui', bueno: 'maer',
    bien: 'mae', mal: 'faeg', listo: 'man', particulares: 'edhil',
    particular: 'edhel', verás: 'cenathach', guías: 'parf-nath', guía: 'parf-nath',
    premium: 'Vanya', ordenar: 'têlo', total: 'pân', dudas: 'athrad',
    precios: 'mîr', baratos: 'tithen', media: 'ened', encima: 'or',
    coloreados: 'thil-cîl', ayudarte: 'rêdo cîn', encuentra: 'hir', alquileres: 'haeloin',
  },
};

const VULCAN_DICT: ConlangDictionary = {
  phrases: [
    ['ver recorrido de ayuda para anuncio', 'Tor heh-torik wak-lar nosh'],
    ['ver recorrido de ayuda para', 'Tor heh-torik wak-lar'],
    ['ver recorrido completo', 'Tor heh-torik kal'],
    ['ver fotos reales del anuncio original', 'Tor skann-tra nosh teret'],
    ['ver fotos reales', 'Tor skann-tra'],
    ['no tiene ascensor', 'ri-vesh kal-tukh'],
    ['sin ascensor', 'ri kal-tukh'],
    ['con ascensor', 'ma kal-tukh'],
    ['ya he contactado', 'nam-tor fosh-veh'],
    ['no me interesa', 'ri-nash-veh'],
    ['alquilado o no disponible', 'shek-tukh eh ri-fosh'],
    ['todavía no has contactado', 'ri-tor fosh-nosh'],
    ['mensajes enviados', 'fosh-lar t’kan'],
    ['ver descripción', 'Tor t’kan-lar'],
    ['agendar visita', 'Shahtau kahr'],
    ['comprar este contacto', 'Vesh fosh-sa-t’ek'],
    ['añadir al carrito', 'T’kel na-pak'],
    ['limpiar filtros', 'Pash kal-shon'],
    ['aplicar filtros', 'Tor kal-shon'],
    ['ocultar filtros', 'Sehl kal-shon'],
    ['mostrar filtros', 'Tor kal-shon'],
    ['filtros de búsqueda', 'shon-lar weh'],
    ['crear cuenta y probar', 'Kov t’kan-ek eh shat'],
    ['crear cuenta', 'Kov t’kan-ek'],
    ['iniciar sesión', 'Min-tor'],
    ['cerrar sesión', 'Kal-tor'],
    ['mi cuenta', 'nosh-t’kan'],
    ['panel de verificador', 'sakh-torik t’plauk'],
    ['tienda a la carta', 'vesh-pak kal'],
    ['tienda virtual', 'vesh-pak'],
    ['compra a la carta', 'vesh'],
    ['ver ofertas', 'Tor vesh-lar'],
    ['ver como:', 'tor sui:'],
    ['ver como', 'tor sui'],
    ['seleccionar idioma', 'Kov-torik nash-veh'],
    ['precio medio', 'kahr-ek enet'],
    ['más barato', 'kahr-ek t’pa'],
    ['más caro', 'kahr-ek t’su'],
    ['referencia del anuncio', 'ek-nosh'],
    ['fecha de publicación', 'shal-tor nosh'],
    ['antigüedad del anuncio', 'teret nosh'],
    ['sigue disponible', 'fosh-tor'],
    ['porcentaje de', 'kal-ek du'],
    ['este anuncio', 'nosh sa'],
    ['anuncio original', 'nosh teret'],
    ['imagen orientativa', 'skann t’shat'],
    ['ilustración creada', 'skann kov-tor'],
    ['todos los idiomas', 'kal nash-veh-lar'],
    ['idiomas más usados', 'nash-veh-lar t’su'],
    ['español (original)', 'ES teret'],
    ['reproducir voz', 'Fosh-khaf'],
    ['pausar voz', 'Dar-khaf'],
    ['voz desactivada', 'khaf ri-tor'],
    ['voz activada', 'khaf tor'],
    ['ir al paso', 'Shau na-t’lar'],
    ['resultados', 'weh-torik'],
    ['habitaciones', 'kahr-lar'],
    ['habitación', 'kahr'],
    ['baños', 'shav-lar'],
    ['baño', 'shav'],
    ['propietario/a', 'sarek-ek'],
    ['propietario', 'sarek'],
    ['propietaria', 'sarek-sa'],
    ['ascensor', 'kal-tukh'],
    ['verificado', 't’plauk-tor'],
    ['verificadores', 't’plauk-lar'],
    ['verificador', 't’plauk'],
    ['disponible', 'fosh'],
    ['alquilado', 'shek-tukh'],
    ['contactar', 'fosh-tor'],
    ['chatear', 'khaf-tor'],
    ['descargar', 't’vok'],
    ['favoritos', 'ashau-lar'],
    ['favorito', 'ashau'],
    ['siguiente', 'ab-tor'],
    ['anterior', 'ter-tor'],
    ['silencio', 'd’ash'],
    ['recorrido', 'heh-torik'],
    ['descripción', 't’kan-lar'],
    ['teléfono', 'khaf-ek'],
    ['mensaje', 'fosh-ek'],
    ['mensajes', 'fosh-lar'],
    ['visita', 'kahr-tor'],
    ['informe', 'sakh-ek'],
    ['carrito', 'na-pak'],
    ['creditos', 'kal-ek-lar'],
    ['créditos', 'kal-ek-lar'],
    ['crédito', 'kal-ek'],
    ['comprar', 'vesh'],
    ['ofertas', 'vesh-lar'],
    ['planes', 't’shon-lar'],
    ['buscar', 'Weh'],
    ['tienda', 'Vesh-pak'],
    ['ayuda', 'Wak'],
    ['entrar', 'Min-tor'],
    ['salir', 'Kal-tor'],
    ['filtros', 'Shon-lar'],
    ['filtro', 'Shon'],
    ['aplicar', 'Tor'],
    ['ocultar', 'Sehl'],
    ['mostrar', 'Torik'],
    ['limpiar', 'Pash'],
    ['precio', 'kahr-ek'],
    ['barrio', 'shi-kahr'],
    ['zona', 't’kal'],
    ['ciudad', 'shi-tor'],
    ['mapa', 'sakh-dor'],
    ['ordenar', 't’shal'],
    ['recientes', 't’kahr'],
    ['nuevo', 't’kahr'],
    ['nueva', 't’kahr'],
    ['todos', 'kal'],
    ['todas', 'kal'],
    ['todo', 'kal'],
    ['cerrar', 'Sol'],
    ['guardar', 'Heh'],
    ['editar', 'Pre'],
    ['aceptar', 'Dif-tor'],
    ['cancelar', 'Ri-tor'],
    ['reintentar', 'Ad-shat'],
    ['mínimo', 't’pa'],
    ['máximo', 't’su'],
    ['desde', 'du'],
    ['hasta', 'na'],
    ['paso', 't’lar'],
    ['ahora', 'shek'],
    ['aquí', 'sakh'],
    ['cuenta', 't’kan'],
    ['gratis', 'ri-kahr'],
    ['contacto', 'fosh-ek'],
    ['contactos', 'fosh-ek-lar'],
    ['cliente', 'vesh-veh'],
    ['anuncios', 'nosh-lar'],
    ['anuncio', 'nosh'],
    ['fotos', 'skann-lar'],
    ['foto', 'skann'],
    ['piso', 'vok-kahr'],
    ['pisos', 'vok-kahr-lar'],
    ['alquiler', 'shek'],
    ['publicado', 'shal-tor'],
    ['antigüedad', 'teret'],
    ['metros', 't’vok-m'],
    ['calidad', 't’plauk'],
    ['hola', 'Dif-tor heh smusma'],
    ['gracias', 'K’dath'],
    ['sí', 'Ha'],
    ['no', 'Ri'],
    ['más', 't’su'],
    ['menos', 't’pa'],
    ['ver', 'Tor'],
    ['con', 'ma'],
    ['sin', 'ri'],
    ['para', 'lar'],
    ['por', 'du'],
    ['del', 'du'],
    ['de', 'du'],
    ['en', 'na'],
    ['el', 't’'],
    ['la', 't’'],
    ['los', 't’lar'],
    ['las', 't’lar'],
    ['un', 'sa'],
    ['una', 'sa'],
    ['y', 'eh'],
    ['o', 'eh-ri'],
  ],
  words: {
    este: 'sa', esta: 'sa', estos: 'sa-lar', estas: 'sa-lar', ese: 'ek', esa: 'ek',
    que: 'ku', como: 'sui', pero: 'dan', muy: 't’su', solo: 'esh', también: 'eh-sa',
    cuando: 'shal', donde: 'sakh', puede: 'pol', puedes: 'pol-tor', podrás: 'pol-t’ek',
    tienes: 'vesh-tor', tiene: 'vesh-ek', tienen: 'vesh-lar', está: 'tor', están: 'tor-lar',
    son: 'tor-lar', es: 'tor', será: 'shek-tor', hay: 'tor', hace: 'kar', hacer: 'kar-tor',
    tu: 'ek', tus: 'ek-lar', su: 'sa', sus: 'sa-lar', mi: 'nosh', mis: 'nosh-lar',
    hoy: 'shek-aur', ayer: 'ter-aur', días: 'aur-lar', día: 'aur', mes: 'mon',
    meses: 'mon-lar', año: 'kal-aur', años: 'kal-aur-lar', idioma: 'nash-veh',
    idiomas: 'nash-veh-lar', lista: 'sakh-lar', búsqueda: 'weh-tor', ayudar: 'wak-tor',
    enviar: 'kan-tor', enviado: 't’kan', elegir: 'kov-tor', pulsa: 't’ek', pulsar: 't’ek',
    botón: 'kahr-t’ek', botones: 'kahr-t’ek-lar', pantalla: 'sakh-skann', imagen: 'skann',
    imágenes: 'skann-lar', original: 'teret', nombre: 'es-ek', correo: 'khaf-parf',
    contraseña: 'sehl-ek', panel: 'sakh-torik', opciones: 'kov-lar', opción: 'kov',
    activa: 'tor', activo: 'tor', activado: 'torik', desactivada: 'ri-tor',
    estado: 'shal-ek', disponibles: 'fosh-lar', reales: 'tra', directamente: 't’plauk',
    mejor: 't’su-plauk', mejores: 't’su-plauk', siempre: 'kal-shal', nunca: 'ri-shal',
    bueno: 'plauk', bien: 'plauk', mal: 'ri-plauk', listo: 'shek',
    particulares: 'sar-ek-lar', particular: 'sar-ek', verás: 'tor-t’ek',
    guías: 'sakh-parf-lar', guía: 'sakh-parf', premium: 'Kolinahr', ordenar: 't’shal',
    total: 'kal', dudas: 'ri-t’plauk', precios: 'kahr-ek-lar', baratos: 't’pa-kahr',
    media: 'enet', encima: 'or-tor', coloreados: 'skann-t’ek', ayudarte: 'wak ek',
    encuentra: 'weh', alquileres: 'shek-lar',
  },
};

const NAVI_DICT: ConlangDictionary = {
  phrases: [
    ['ver recorrido completo', "Tse'a muntxa holpxay"],
    ['ver recorrido de ayuda para anuncio', "Tse'a srung-tseng fyape"],
    ['ver fotos reales del anuncio original', "Tse'a aysìlpxìng nìngay"],
    ['ver fotos reales', "Tse'a aysìlpxìng"],
    ['sin ascensor', "ke'u sätswa"],
    ['con ascensor', 'hu sätswa'],
    ['ya he contactado', 'oel tìng-fpxìl'],
    ['no me interesa', "ke'u oe-srane"],
    ['todavía no has contactado', "ke'u ngal tìng-fpxìl"],
    ['mensajes enviados', "ayfpxìl a-fpom"],
    ['ver descripción', "Tse'a aypamrel"],
    ['agendar visita', 'Mìftxele kä'],
    ['limpiar filtros', 'Pey aysäkxel'],
    ['aplicar filtros', 'Nìn aysäkxel'],
    ['ocultar filtros', 'Kìm aysäkxel'],
    ['mostrar filtros', "Tse'a aysäkxel"],
    ['filtros de búsqueda', 'aysäkxel fwew-ä'],
    ['crear cuenta', 'Ngop tìngay'],
    ['iniciar sesión', 'Kä-txìn'],
    ['cerrar sesión', 'Hüm-txìn'],
    ['mi cuenta', 'ohe-tìngay'],
    ['ver ofertas', "Tse'a ayfpxìl"],
    ['seleccionar idioma', 'Ftxey fpxìl'],
    ['precio medio', 'tsimpxì net'],
    ['más barato', 'tsimpxì syaw'],
    ['más caro', 'tsimpxì nìpxi'],
    ['fecha de publicación', 'trr a-fpom'],
    ['anuncio original', 'tìngay nìngay'],
    ['todos los idiomas', 'fra-fpxìl'],
    ['español (original)', 'ES nìngay'],
    ['habitaciones', 'aykelku-tseng'],
    ['habitación', 'kelku-tseng'],
    ['baños', 'aypay-tseng'],
    ['baño', 'pay-tseng'],
    ['propietario/a', 'olo’eyktan'],
    ['propietario', 'olo’eyktan'],
    ['propietaria', 'tsahìk'],
    ['ascensor', 'sätswa'],
    ['verificado', 'nìngay-lu'],
    ['disponible', 'ngop-lu'],
    ['alquilado', 'kä-tìng'],
    ['contactar', 'plltxe'],
    ['chatear', 'fpom-plltxe'],
    ['favoritos', 'ayyìheyu'],
    ['favorito', 'yìheyu'],
    ['siguiente', 'trr-lìu'],
    ['anterior', 'trr-mì'],
    ['recorrido', 'muntxa'],
    ['descripción', 'pamrel'],
    ['teléfono', 'lì’fya-tseng'],
    ['mensaje', 'fpxìl'],
    ['mensajes', 'ayfpxìl'],
    ['visita', 'mìftxele'],
    ['carrito', 'vrrtep-tseng'],
    ['comprar', 'mawey-tìng'],
    ['ofertas', 'ayti’ng'],
    ['buscar', 'Fwew'],
    ['tienda', 'Tìkangkem'],
    ['ayuda', 'Srung'],
    ['entrar', 'Kä-txìn'],
    ['salir', 'Hüm'],
    ['filtros', 'Säkxel'],
    ['filtro', 'Säkxel'],
    ['aplicar', 'Nìn'],
    ['ocultar', 'Kìm'],
    ['mostrar', "Tse'a"],
    ['limpiar', 'Pey'],
    ['precio', 'tsimpxì'],
    ['barrio', 'kelku-na’vi'],
    ['zona', 'tseng'],
    ['ciudad', 'hometree'],
    ['ordenar', 'tìm'],
    ['recientes', 'mip'],
    ['todos', 'fra'],
    ['todas', 'fra'],
    ['todo', 'fra'],
    ['cerrar', 'Hìm'],
    ['guardar', 'Zong'],
    ['desde', 'ta'],
    ['hasta', 'ne'],
    ['aquí', 'tseng-mì'],
    ['cuenta', 'tìngay'],
    ['contacto', 'tì-plltxe'],
    ['anuncios', 'aytìngay'],
    ['anuncio', 'tìngay'],
    ['fotos', 'aysìlpxìng'],
    ['piso', 'kelku'],
    ['pisos', 'aykelku'],
    ['alquiler', 'kelku-tìng'],
    ['publicado', 'fpom-lu'],
    ['antigüedad', 'mawfwa'],
    ['hola', 'Kaltxì'],
    ['gracias', 'Irayo'],
    ['sí', 'Srane'],
    ['no', "Ke'u"],
    ['más', 'nì’it-am'],
    ['menos', 'syaw'],
    ['ver', "Tse'a"],
    ['con', 'hu'],
    ['sin', 'fa'],
    ['para', 'fpi'],
    ['por', 'lì’'],
    ['del', 'yä'],
    ['de', 'ä'],
    ['en', 'mì'],
    ['el', 'a'],
    ['la', 'a'],
    ['los', 'ay'],
    ['las', 'ay'],
    ['un', '’aw'],
    ['una', '’aw'],
    ['y', 'sì'],
    ['o', 'fu'],
  ],
  words: {
    particulares: "Na'vi-tìng", particular: "Na'vi", verás: "tse'a-ay",
    guías: 'aytsahìk-pamrel', guía: 'tsahìk-pamrel', premium: 'Tìyora',
    total: 'fra', dudas: 'ayfpxìl-ke', precios: 'aytsimpxì', baratos: 'syaw',
    media: 'net', encima: 'nu', coloreados: 'sìlpxìng', días: 'aytrr',
    día: 'trr', mes: 'tsawke', hoy: 'setrr', hace: 'tìm', solo: 'nì’aw',
    es: 'lu', está: 'lu', son: 'lu', tiene: 'fì-lu', puedes: 'tsun',
    tu: 'ngey', tus: 'ngey', mi: 'ohe', mis: 'ohe', mejor: 'sìltsan',
    enviar: 'fpom', enviado: 'fpom-lu', disponible: 'ngop-lu',
  },
};

const BELTER_DICT: ConlangDictionary = {
  phrases: [
    ['ver recorrido completo', 'Luk da hol tur, kopeng'],
    ['ver recorrido de ayuda para anuncio', 'Luk da help tur fo diswan'],
    ['ver fotos reales del anuncio original', 'Luk da rial pik fo original'],
    ['ver fotos reales', 'Luk da rial pik'],
    ['sin ascensor', 'no lifta'],
    ['con ascensor', 'wit lifta'],
    ['ya he contactado', 'Mi alredi tök'],
    ['no me interesa', 'No fo mi, beratna'],
    ['todavía no has contactado', 'Yu no tök yet'],
    ['mensajes enviados', 'Mesej sent'],
    ['ver descripción', 'Luk da info'],
    ['agendar visita', 'Buk da vizit'],
    ['limpiar filtros', 'Klin da filta'],
    ['aplicar filtros', 'Yuz da filta'],
    ['ocultar filtros', 'Haid da filta'],
    ['mostrar filtros', 'Sho da filta'],
    ['filtros de búsqueda', 'sésata filta'],
    ['crear cuenta', 'Mek yu akaunt'],
    ['iniciar sesión', 'Go in'],
    ['cerrar sesión', 'Go aut'],
    ['mi cuenta', 'mi akaunt'],
    ['ver ofertas', 'Luk da dilz'],
    ['seleccionar idioma', 'Pík da lang'],
    ['precio medio', 'midel prais'],
    ['más barato', 'chípa'],
    ['más caro', 'expensiva'],
    ['fecha de publicación', 'dei it drop'],
    ['anuncio original', 'original post'],
    ['todos los idiomas', 'ol lang'],
    ['español (original)', 'ES original'],
    ['habitaciones', 'rúmz'],
    ['habitación', 'rúm'],
    ['baños', 'wosh-rúmz'],
    ['baño', 'wosh-rúm'],
    ['propietario/a', 'bossmang'],
    ['propietario', 'bossmang'],
    ['propietaria', 'bossmang'],
    ['ascensor', 'lifta'],
    ['verificado', 'checkt gut'],
    ['disponible', 'redi fo yu'],
    ['alquilado', 'teiken'],
    ['contactar', 'tök'],
    ['chatear', 'chat'],
    ['favoritos', 'fevritz'],
    ['favorito', 'fevrit'],
    ['siguiente', 'nekst'],
    ['anterior', 'bak'],
    ['recorrido', 'tur'],
    ['descripción', 'info'],
    ['teléfono', 'hand-term'],
    ['mensaje', 'mesej'],
    ['mensajes', 'mesejz'],
    ['visita', 'vizit'],
    ['carrito', 'kargo'],
    ['comprar', 'bai'],
    ['ofertas', 'dilz'],
    ['buscar', 'Sésata'],
    ['tienda', 'Shop'],
    ['ayuda', 'Help'],
    ['entrar', 'Go in'],
    ['salir', 'Go aut'],
    ['filtros', 'Filtaz'],
    ['filtro', 'Filta'],
    ['aplicar', 'Yuz'],
    ['ocultar', 'Haid'],
    ['mostrar', 'Sho'],
    ['limpiar', 'Klin'],
    ['precio', 'prais'],
    ['barrio', 'sektor'],
    ['zona', 'belt'],
    ['ciudad', 'steshon'],
    ['ordenar', 'sort'],
    ['recientes', 'nyu'],
    ['todos', 'ol'],
    ['todas', 'ol'],
    ['todo', 'ol'],
    ['cerrar', 'Kloz'],
    ['guardar', 'Sev'],
    ['desde', 'from'],
    ['hasta', 'til'],
    ['aquí', 'hir'],
    ['cuenta', 'akaunt'],
    ['contacto', 'tök-wan'],
    ['anuncios', 'postz'],
    ['anuncio', 'post'],
    ['fotos', 'pikz'],
    ['piso', 'háb'],
    ['pisos', 'hábz'],
    ['alquiler', 'rent'],
    ['publicado', 'dropt'],
    ['antigüedad', 'old'],
    ['hola', 'Oye, beltalowda'],
    ['gracias', 'Taki taki'],
    ['sí', 'Ya'],
    ['no', 'Na'],
    ['más', 'mo'],
    ['menos', 'les'],
    ['ver', 'Luk'],
    ['con', 'wit'],
    ['sin', 'witout'],
    ['para', 'fo'],
    ['por', 'bi'],
    ['del', 'of'],
    ['de', 'of'],
    ['en', 'in'],
    ['el', 'da'],
    ['la', 'da'],
    ['los', 'da'],
    ['las', 'da'],
    ['un', 'wan'],
    ['una', 'wan'],
    ['y', 'an'],
    ['o', 'or'],
  ],
  words: {
    particulares: 'belter-folks', particular: 'belter', verás: 'go si',
    guías: 'gaidz', guía: 'gaid', premium: 'Bossmang', total: 'ol',
    dudas: 'kweschonz', precios: 'praisz', baratos: 'chípa', media: 'midel',
    encima: 'op', coloreados: 'kolor', días: 'deiz', día: 'dei', mes: 'munt',
    hoy: 'tudei', hace: 'mek', solo: 'onli', es: 'iz', está: 'iz', son: 'iz',
    tiene: 'gat', puedes: 'ken', tu: 'yu', tus: 'yu', mi: 'mi', mis: 'mi',
    mejor: 'beter', enviar: 'send', enviado: 'sent', amigo: 'kopeng',
    hermano: 'beratna', hermana: 'sésata',
  },
};

const MANDOA_DICT: ConlangDictionary = {
  phrases: [
    ['ver recorrido completo', "Hibirar be'yaim gaan"],
    ['ver recorrido de ayuda para anuncio', "Hibirar be'alor ad"],
    ['ver fotos reales del anuncio original', 'Hibirar akaanir ori’beskar'],
    ['ver fotos reales', 'Hibirar akaanir'],
    ['sin ascensor', "nu'beskar-lift"],
    ['con ascensor', 'be’beskar-lift'],
    ['ya he contactado', "Ni jorhaa'ir-yc"],
    ['no me interesa', "Nu'kandosii"],
    ['todavía no has contactado', "Nu'jorhaa'ir gar"],
    ['mensajes enviados', 'Mando-koor sent'],
    ['ver descripción', 'Hibirar beskar-tal'],
    ['agendar visita', 'Aay’han yaim'],
    ['limpiar filtros', 'Kyr’tsad balac'],
    ['aplicar filtros', 'Dura balac'],
    ['ocultar filtros', 'Dar’yaim balac'],
    ['mostrar filtros', 'Hibirar balac'],
    ['filtros de búsqueda', 'jahaatir balac'],
    ['crear cuenta', 'Oya aliit-skir'],
    ['iniciar sesión', "Cuy'gar"],
    ['cerrar sesión', 'Slanar'],
    ['mi cuenta', 'ner aliit'],
    ['ver ofertas', 'Hibirar kandosii'],
    ['seleccionar idioma', "Tion Mando'a"],
    ['precio medio', 'kandosii en'],
    ['más barato', 'chí-kandosii'],
    ['más caro', 'ori-kandosii'],
    ['fecha de publicación', 'tuur be’koor'],
    ['anuncio original', 'koor ori’yc'],
    ['todos los idiomas', 'gaan jorhaa’ir'],
    ['español (original)', 'ES ori’yc'],
    ['habitaciones', 'oya-yaim’e'],
    ['habitación', 'oya-yaim'],
    ['baños', 'ba’yaim’e'],
    ['baño', 'ba’yaim'],
    ['propietario/a', 'alor'],
    ['propietario', 'alor'],
    ['propietaria', 'alor'],
    ['ascensor', 'beskar-lift'],
    ['verificado', 'beskar-te'],
    ['disponible', 'oya-red'],
    ['alquilado', 'dar’yaim'],
    ['contactar', "jorhaa'ir"],
    ['chatear', 'koor-tal'],
    ['favoritos', 'cyare’e'],
    ['favorito', 'cyare'],
    ['siguiente', 'ori’next'],
    ['anterior', 'ba’sol'],
    ['recorrido', 'be’yaim'],
    ['descripción', 'beskar-tal'],
    ['teléfono', 'comlink'],
    ['mensaje', 'koor'],
    ['mensajes', 'koor’e'],
    ['visita', 'aay’han'],
    ['carrito', 'buy’ce-pak'],
    ['comprar', 'par’jila'],
    ['ofertas', 'kandosii’e'],
    ['buscar', 'Jahaatir'],
    ['tienda', 'Beskar-yaim'],
    ['ayuda', 'Riduur'],
    ['entrar', "Cuy'gar"],
    ['salir', 'Slanar'],
    ['filtros', 'Balac’e'],
    ['filtro', 'Balac'],
    ['aplicar', 'Dura'],
    ['ocultar', 'Dar’yaim'],
    ['mostrar', 'Hibirar'],
    ['limpiar', 'Kyr’tsad'],
    ['precio', 'kandosii'],
    ['barrio', 'vode-tseng'],
    ['zona', 'yaim-bal'],
    ['ciudad', 'keldabe'],
    ['ordenar', 't’ad-tal'],
    ['recientes', 'evay’yc'],
    ['todos', 'gaan'],
    ['todas', 'gaan'],
    ['todo', 'gaan'],
    ['cerrar', 'Kyr’am'],
    ['guardar', 'Beskar-heb'],
    ['desde', 'ba’'],
    ['hasta', 'na’'],
    ['aquí', 'ibac-yaim'],
    ['cuenta', 'aliit'],
    ['contacto', 'vod-koor'],
    ['anuncios', 'koor’e'],
    ['anuncio', 'koor'],
    ['fotos', 'akaanir’e'],
    ['piso', 'yaim'],
    ['pisos', 'yaim’e'],
    ['alquiler', 'yaim-kandos'],
    ['publicado', 'koor-yc'],
    ['antigüedad', 'tuur-ori'],
    ['hola', "Su cuy'gar"],
    ['gracias', "Vor'e"],
    ['sí', 'Elek'],
    ['no', "Nayc"],
    ['más', 'ori'],
    ['menos', 'chí'],
    ['ver', 'Hibirar'],
    ['con', 'be’'],
    ['sin', "nu'"],
    ['para', 'par'],
    ['por', 'mando'],
    ['del', 'be'],
    ['de', 'be'],
    ['en', 'ti'],
    ['el', 'te'],
    ['la', 'te'],
    ['los', 'te'],
    ['las', 'te'],
    ['un', 'sol'],
    ['una', 'sol'],
    ['y', 'bal'],
    ['o', 'eh'],
  ],
  words: {
    particulares: 'vod’e', particular: 'vod', verás: 'hibirar-ven',
    guías: 'alor-tal’e', guía: 'alor-tal', premium: 'Beskar', total: 'gaan',
    dudas: 'aruetii-tal', precios: 'kandosii’e', baratos: 'chí-kandos',
    media: 'en', encima: 'or', coloreados: 'beskar-kal', días: 'tuur’e',
    día: 'tuur', mes: 're’tur', hoy: 'ibac-tuur', hace: 't’ad', solo: 'sol',
    es: 'cuyi', está: 'cuyi', son: 'cuyi', tiene: 'ga’yc', puedes: 'liser',
    tu: 'gar', tus: 'gar', mi: 'ner', mis: 'ner', mejor: 'ori’kandosii',
    enviar: 'koor-ti', enviado: 'koor-yc',
  },
};

const VALYRIAN_DICT: ConlangDictionary = {
  phrases: [
    ['ver recorrido completo', 'Udrir syt bantis'],
    ['ver recorrido de ayuda para anuncio', 'Udrir syt rūsīr'],
    ['ver fotos reales del anuncio original', 'Udrir jēda prūmia māzis'],
    ['ver fotos reales', 'Udrir jēda prūmia'],
    ['sin ascensor', 'daor drēje'],
    ['con ascensor', 'tolī drēje'],
    ['ya he contactado', 'Ñuha udligon issa'],
    ['no me interesa', 'Daor ñuha jorrāelagon'],
    ['todavía no has contactado', 'Daor ao udligon'],
    ['mensajes enviados', 'Mēre jēda'],
    ['ver descripción', 'Udrir tolī-valyre'],
    ['agendar visita', 'Māzīlar lentor'],
    ['limpiar filtros', 'Zūgo drēje'],
    ['aplicar filtros', 'Sīrū drēje'],
    ['ocultar filtros', 'Vīlībāz drēje'],
    ['mostrar filtros', 'Udrir drēje'],
    ['filtros de búsqueda', 'drēje sīrū'],
    ['crear cuenta', 'Pārī ñuha-id'],
    ['iniciar sesión', 'Māzīl'],
    ['cerrar sesión', 'Drēj'],
    ['mi cuenta', 'ñuha-id'],
    ['ver ofertas', 'Udrir jēda-kēlio'],
    ['seleccionar idioma', 'Kīvio Valyrio'],
    ['precio medio', 'jēda rholī'],
    ['más barato', 'jēda byka'],
    ['más caro', 'jēda rōva'],
    ['fecha de publicación', 'tīkun jēda'],
    ['anuncio original', 'mēre māzis'],
    ['todos los idiomas', 'bantis valyrio'],
    ['español (original)', 'ES māzis'],
    ['habitaciones', 'hūrenki'],
    ['habitación', 'hūrenkon'],
    ['baños', 'bātī'],
    ['baño', 'bātis'],
    ['propietario/a', 'dārys'],
    ['propietario', 'dārys'],
    ['propietaria', 'dāria'],
    ['ascensor', 'drēje-māz'],
    ['verificado', 'valyrio-tīk'],
    ['disponible', 'māzis'],
    ['alquilado', 'dārilaros'],
    ['contactar', 'udligon'],
    ['chatear', 'udli-mēre'],
    ['favoritos', 'jorrāelī'],
    ['favorito', 'jorrāel'],
    ['siguiente', 'tolī'],
    ['anterior', 'va'],
    ['recorrido', 'bantis'],
    ['descripción', 'valyre-mēre'],
    ['teléfono', 'lēkia-māz'],
    ['mensaje', 'mēre'],
    ['mensajes', 'mēri'],
    ['visita', 'māzīlar'],
    ['carrito', 'kēlio-syr'],
    ['comprar', 'gōntī'],
    ['ofertas', 'kēlio'],
    ['buscar', 'Sīrū'],
    ['tienda', 'Kēlio'],
    ['ayuda', 'Rūsīr'],
    ['entrar', 'Māzīl'],
    ['salir', 'Drēj'],
    ['filtros', 'Drēji'],
    ['filtro', 'Drēje'],
    ['aplicar', 'Sīrū'],
    ['ocultar', 'Vīlībāz'],
    ['mostrar', 'Udrir'],
    ['limpiar', 'Zūgo'],
    ['precio', 'jēda'],
    ['barrio', 'lent-vȳs'],
    ['zona', 'tegor'],
    ['ciudad', 'valyria'],
    ['ordenar', 'rūs'],
    ['recientes', 'syz'],
    ['todos', 'bantis'],
    ['todas', 'bantis'],
    ['todo', 'bantis'],
    ['cerrar', 'Sīrg'],
    ['guardar', 'Zōbr'],
    ['desde', 'zy'],
    ['hasta', 'va'],
    ['aquí', 'kē'],
    ['cuenta', 'ñuha-id'],
    ['contacto', 'udlig'],
    ['anuncios', 'mērī'],
    ['anuncio', 'mēre'],
    ['fotos', 'prūmia'],
    ['piso', 'lentor'],
    ['pisos', 'lenti'],
    ['alquiler', 'dāris-lent'],
    ['publicado', 'māz-tīk'],
    ['antigüedad', 'pēk'],
    ['hola', 'Rytsas'],
    ['gracias', 'Kirimvose'],
    ['sí', 'Kessa'],
    ['no', 'Daor'],
    ['más', 'rōva'],
    ['menos', 'byka'],
    ['ver', 'Udrir'],
    ['con', 'tolī'],
    ['sin', 'daor'],
    ['para', 'syt'],
    ['por', 'zāl'],
    ['del', 'sȳ'],
    ['de', 'sȳ'],
    ['en', 'vā'],
    ['el', 'zȳ'],
    ['la', 'zȳ'],
    ['los', 'zȳ'],
    ['las', 'zȳ'],
    ['un', 'mēre'],
    ['una', 'mēre'],
    ['y', 'se'],
    ['o', 'se-daor'],
  ],
  words: {
    particulares: 'dārī-valyrī', particular: 'dārys', verás: 'udrir',
    guías: 'septa-mērī', guía: 'septa-mēre', premium: 'Dracarys', total: 'bantis',
    dudas: 'daor-tīk', precios: 'jēdi', baratos: 'byka', media: 'rholī',
    encima: 'or', coloreados: 'prūm', días: 'tīki', día: 'tīk', mes: 'hūz',
    hoy: 'syz-tīk', hace: 'tīk', solo: 'mēr', es: 'issa', está: 'issa',
    son: 'issi', tiene: 'gōnt', puedes: 'kostagon', tu: 'ao', tus: 'ao',
    mi: 'ñuha', mis: 'ñuha', mejor: 'syz-rōva', enviar: 'māz', enviado: 'māz-tīk',
  },
};

const DOTHRAKI_DICT: ConlangDictionary = {
  phrases: [
    ['ver recorrido completo', 'Thirat hash yer'],
    ['ver recorrido de ayuda para anuncio', 'Thirat hash kash'],
    ['ver fotos reales del anuncio original', 'Thirat shieraki zhorre'],
    ['ver fotos reales', 'Thirat shieraki'],
    ['sin ascensor', 'vos arakh-lift'],
    ['con ascensor', 'ma arakh-lift'],
    ['ya he contactado', 'Anha astolat'],
    ['no me interesa', 'Vos anha dothrae'],
    ['todavía no has contactado', 'Vos yer astolat'],
    ['mensajes enviados', 'Zhorre-mra doth'],
    ['ver descripción', 'Thirat dothrae-tal'],
    ['agendar visita', 'Dothrae kash-mra'],
    ['limpiar filtros', 'Zhorre-ok shafkiat'],
    ['aplicar filtros', 'Dothrae shafkiat'],
    ['ocultar filtros', 'Vos-thirat shafkiat'],
    ['mostrar filtros', 'Thirat shafkiat'],
    ['filtros de búsqueda', 'shafkiat-mra'],
    ['crear cuenta', 'Oshk khal-id'],
    ['iniciar sesión', 'Dothrae'],
    ['cerrar sesión', 'Hrazef'],
    ['mi cuenta', 'anha khal-id'],
    ['ver ofertas', 'Thirat hraz-khal'],
    ['seleccionar idioma', 'Thirat Dothraki'],
    ['precio medio', 'doth-ki en'],
    ['más barato', 'doth-ki chek'],
    ['más caro', 'doth-ki khal'],
    ['fecha de publicación', 'assa shieraki'],
    ['anuncio original', 'kash zhorre'],
    ['todos los idiomas', 'mra Dothraki'],
    ['español (original)', 'ES zhorre'],
    ['habitaciones', 'chek-mra’e'],
    ['habitación', 'chek-mra'],
    ['baños', 'qoy-mra’e'],
    ['baño', 'qoy-mra'],
    ['propietario/a', 'khal'],
    ['propietario', 'khal'],
    ['propietaria', 'khaleesi'],
    ['ascensor', 'arakh-lift'],
    ['verificado', 'khal-ok'],
    ['disponible', 'shieraki'],
    ['alquilado', 'doth-mra'],
    ['contactar', 'astolat'],
    ['chatear', 'astol-mra'],
    ['favoritos', 'zhalia’e'],
    ['favorito', 'zhalia'],
    ['siguiente', 'nem'],
    ['anterior', 'ma'],
    ['recorrido', 'doth-hash'],
    ['descripción', 'dothrae-tal'],
    ['teléfono', 'lajak-com'],
    ['mensaje', 'zhorre'],
    ['mensajes', 'zhorre’e'],
    ['visita', 'doth-mra'],
    ['carrito', 'arakh-pak'],
    ['comprar', 'khal-gakh'],
    ['ofertas', 'hraz-khal'],
    ['buscar', 'Shafkiat'],
    ['tienda', 'Khal-bazar'],
    ['ayuda', 'Kash'],
    ['entrar', 'Dothrae'],
    ['salir', 'Hrazef'],
    ['filtros', 'Shafkiat’e'],
    ['filtro', 'Shafkiat'],
    ['aplicar', 'Dothrae'],
    ['ocultar', 'Vos-thirat'],
    ['mostrar', 'Thirat'],
    ['limpiar', 'Zhorre-ok'],
    ['precio', 'doth-ki'],
    ['barrio', 'vaes-khal'],
    ['zona', 'dothraki-dor'],
    ['ciudad', 'vaes dothrak'],
    ['ordenar', 'hraz'],
    ['recientes', 'shierak'],
    ['todos', 'mra'],
    ['todas', 'mra'],
    ['todo', 'mra'],
    ['cerrar', 'Vos'],
    ['guardar', 'Rakh'],
    ['desde', 'ma'],
    ['hasta', 'va'],
    ['aquí', 'kash-mra'],
    ['cuenta', 'khal-id'],
    ['contacto', 'astol'],
    ['anuncios', 'kash’e'],
    ['anuncio', 'kash'],
    ['fotos', 'shieraki’e'],
    ['piso', 'lajak-mra'],
    ['pisos', 'lajak-mra’e'],
    ['alquiler', 'khal-mra'],
    ['publicado', 'assa-ok'],
    ['antigüedad', 'qoy-assa'],
    ['hola', "M'athchomaroon"],
    ['gracias', 'San athchomari'],
    ['sí', 'Sek'],
    ['no', 'Vos'],
    ['más', 'khal'],
    ['menos', 'chek'],
    ['ver', 'Thirat'],
    ['con', 'ma'],
    ['sin', 'vos'],
    ['para', 'hraz'],
    ['por', 'ki'],
    ['del', 'ki'],
    ['de', 'ki'],
    ['en', 'va'],
    ['el', 'ma'],
    ['la', 'ma'],
    ['los', 'ma'],
    ['las', 'ma'],
    ['un', 'at'],
    ['una', 'at'],
    ['y', 'ma'],
    ['o', 'vos-ma'],
  ],
  words: {
    particulares: 'khalasar', particular: 'dothraki', verás: 'thirat',
    guías: 'khaleesi-tal', guía: 'khaleesi-tal', premium: 'Khalasar',
    total: 'mra', dudas: 'vos-sek', precios: 'doth-ki’e', baratos: 'chek',
    media: 'en', encima: 'or', coloreados: 'shieraki', días: 'assa’e',
    día: 'assa', mes: 'shierak', hoy: 'assa-me', hace: 't’ad', solo: 'at',
    es: 'mra', está: 'mra', son: 'mra', tiene: 'ma', puedes: 'dothrae',
    tu: 'yer', tus: 'yer', mi: 'anha', mis: 'anha', mejor: 'khal-ok',
    enviar: 'doth', enviado: 'doth-ok',
  },
};

const GUNGAN_DICT: ConlangDictionary = {
  phrases: [
    ['ver recorrido de ayuda para anuncio', 'Help tour for dis anuncio'],
    ['ver recorrido de ayuda para', 'Help tour for'],
    ['ver recorrido completo', 'See big bombad tour'],
    ['ver fotos reales del anuncio original', 'See real-real fotos of da original anuncio'],
    ['ver fotos reales', 'See real-real fotos'],
    ['no tiene ascensor', 'No havin elevador, oh no!'],
    ['sin ascensor', 'No elevador'],
    ['con ascensor', 'Wif bombad elevador'],
    ['ya he contactado', 'Meesa already talked!'],
    ['no me interesa', 'Meesa no likey dis'],
    ['todavía no has contactado', 'Yousa no talked yet, okieday'],
    ['mensajes enviados', 'Messages go-go!'],
    ['ver descripción', 'Looky-looky descripshun'],
    ['agendar visita', 'Go visity soon-soon!'],
    ['comprar este contacto', 'Buy dis bombad contacto'],
    ['añadir al carrito', 'Put in da carrito'],
    ['limpiar filtros', 'Washy-washy filtros'],
    ['aplicar filtros', 'Do da filtros, okieday!'],
    ['ocultar filtros', 'Hidey da filtros'],
    ['mostrar filtros', 'Showy da filtros'],
    ['filtros de búsqueda', 'Huntin-huntin filtros'],
    ['crear cuenta', 'Make new cuenta'],
    ['iniciar sesión', 'Come inside sesión'],
    ['cerrar sesión', 'Bye-bye sesión'],
    ['mi cuenta', 'Meesa cuenta'],
    ['ver ofertas', 'Looky bombad ofertas'],
    ['seleccionar idioma', 'Picky-picky lingo'],
    ['precio medio', 'Middle-middle precio'],
    ['más barato', 'Cheapy-cheapy!'],
    ['más caro', 'Mui-mui expensive!'],
    ['fecha de publicación', 'When anuncio popped up'],
    ['sigue disponible', 'Still here-here!'],
    ['anuncio original', 'Original anuncio'],
    ['todos los idiomas', 'All-all da lingos'],
    ['no disponible', 'Gone-gone, how wude!'],
    ['¡aquí solo verás particulares!', 'Exsqueeze me! Only bombad particulares here-here!'],
    ['aquí solo verás particulares', 'Only bombad particulares here-here'],
    ['guías premium', 'Bombad guías'],
    ['anuncios en pantalla', 'anuncios on da screeny'],
    ['pregúntame o háblame', 'Asky-asky meesa!'],
    ['busco, filtro y resuelvo dudas', 'Meesa looky, filtery and helpy!'],
    ['recorrido guiado', 'Bombad tour'],
    ['habitaciones', 'sleepy rooms'],
    ['habitación', 'sleepy room'],
    ['pisos', 'bombad pisos'],
    ['piso', 'bombad piso'],
    ['alquiler', 'renty-rent'],
    ['buscar', 'Looky'],
    ['tienda', 'Shoppy'],
    ['ayuda', 'Helpy'],
    ['entrar', 'Come in'],
    ['salir', 'Bye-bye'],
    ['filtros', 'Filtros'],
    ['aplicar', 'Okieday'],
    ['ocultar', 'Hidey'],
    ['mostrar', 'Showy'],
    ['limpiar', 'Washy'],
    ['disponible', 'Here-here'],
    ['alquilado', 'Taken-gone'],
    ['contactar', 'Talky-talky'],
    ['chatear', 'Chatty'],
    ['favoritos', 'Favsies'],
    ['gracias', 'Bombad gracias'],
    ['hola', 'Wesa! Exsqueeze me!'],
    ['cargando', 'Waitin-waitin…'],
    ['guardar', 'Keepy'],
    ['cerrar', 'Bye-bye'],
    ['sí', 'Okieday'],
    ['ok', 'Okieday'],
  ],
  words: {
    yo: 'meesa', me: 'meesa', mi: 'meesa', mis: 'meesa', mío: 'meesa', mía: 'meesa',
    tú: 'yousa', tu: 'yousa', tus: 'yousa', te: 'yousa', ti: 'yousa', usted: 'yousa',
    él: 'hesa', ella: 'shesa', nosotros: 'wesa', nos: 'wesa', nuestro: 'wesa',
    muy: 'mui-mui', mucho: 'bombad', mucha: 'bombad', gran: 'bombad', grande: 'bombad',
    genial: 'bombad', excelente: 'bombad', bueno: 'okieday', bien: 'okieday',
    malo: 'how-wude', no: 'no-no', esta: 'dis', este: 'dis', esto: 'dis',
    ese: 'dat', esa: 'dat', eso: 'dat', qué: 'watta', quién: 'whosa', aquí: 'here-here',
    hoy: 'today-day', ver: 'looky', verás: 'looky-see', casa: 'homey', casas: 'homeys',
    piso: 'piso', pisos: 'pisos', baño: 'splashy-room', cocina: 'eat-room',
    terraza: 'sun-deck', garaje: 'speeder-park', precio: 'shiny-precio', precios: 'shiny-precios',
    baratos: 'cheapy', barato: 'cheapy', caros: 'ouch-price', dudas: 'thinkies',
    solo: 'only-only', para: 'for', con: 'wif', sin: 'no-wif', pero: 'but-but',
    amigo: 'palo', amigos: 'palos', ayuda: 'helpy', rápido: 'zoom-zoom',
    nuevo: 'new-new', nueva: 'new-new', todos: 'all-all', todas: 'all-all',
    mejor: 'bombadest', favoritos: 'favsies', enviar: 'sendy', enviado: 'sent-sent',
    total: 'big-total', mes: 'moony', día: 'sunny', días: 'sunnies',
  },
};

const ANCIENT_GREEK_DICT: ConlangDictionary = {
  phrases: [
    ['ver recorrido de ayuda para anuncio', 'Θέα τῆς βοηθείας περιόδου περὶ ἀγγελίας'],
    ['ver recorrido de ayuda para', 'Θέα τῆς βοηθείας περιόδου περὶ'],
    ['ver recorrido completo', 'Θέα ὅλης τῆς περιόδου'],
    ['ver fotos reales del anuncio original', 'Εἰκόνας ἀληθεῖς τῆς πρώτης ἀγγελίας θέα'],
    ['ver fotos reales', 'Εἰκόνας ἀληθεῖς θέα'],
    ['no tiene ascensor', 'Οὐκ ἔχει ἀναβατῆρα'],
    ['sin ascensor', 'ἄνευ ἀναβατῆρος'],
    ['con ascensor', 'σὺν ἀναβατῆρι'],
    ['ya he contactado', 'Ἤδη προσωμίλησα'],
    ['no me interesa', 'Οὐ μέλει μοι'],
    ['todavía no has contactado', 'Οὔπω προσωμίλησας'],
    ['mensajes enviados', 'Ἐπιστολαὶ πεμφθεῖσαι'],
    ['ver descripción', 'Διήγησιν θέα'],
    ['agendar visita', 'Ἐπίσκεψιν τάξαι'],
    ['comprar este contacto', 'Τοῦτον τὸν σύνδεσμον ὠνήσασθαι'],
    ['añadir al carrito', 'Εἰς τὸν κόφινον βάλλειν'],
    ['limpiar filtros', 'Καθαρίζειν τὰ ἠθμοὺς'],
    ['aplicar filtros', 'Τὰ ἠθμοὺς ἐφαρμόζειν'],
    ['ocultar filtros', 'Κρύπτειν τὰ ἠθμοὺς'],
    ['mostrar filtros', 'Δεικνύναι τὰ ἠθμοὺς'],
    ['filtros de búsqueda', 'Ἠθμοὶ ζητήσεως'],
    ['crear cuenta', 'Λογαριασμὸν ποιεῖν'],
    ['iniciar sesión', 'Εἰσελθεῖν'],
    ['cerrar sesión', 'Ἐξελθεῖν'],
    ['mi cuenta', 'Ὁ ἐμὸς λόγος'],
    ['ver ofertas', 'Τὰς προσφορὰς θέα'],
    ['seleccionar idioma', 'Γλῶσσαν ἐκλέγειν'],
    ['precio medio', 'Μέση τιμή'],
    ['más barato', 'Εὐωνότερον'],
    ['más caro', 'Τιμιώτερον'],
    ['fecha de publicación', 'Ἡμέρα ἀνακηρύξεως'],
    ['sigue disponible', 'Ἔτι πρόχειρον ἐστί'],
    ['anuncio original', 'Πρώτη ἀγγελία'],
    ['todos los idiomas', 'Πᾶσαι αἱ γλῶσσαι'],
    ['no disponible', 'Οὐ πρόχειρον'],
    ['¡aquí solo verás particulares!', 'Ἐνθάδε μόνον ἰδιώτας ὄψει!'],
    ['aquí solo verás particulares', 'Ἐνθάδε μόνον ἰδιώτας ὄψει'],
    ['guías premium', 'Ἄριστοι ὁδηγοί'],
    ['anuncios en pantalla', 'ἀγγελίαι ἐν ὁράσει'],
    ['recorrido guiado', 'Ὁδηγουμένη περίοδος'],
    ['habitaciones', 'θάλαμοι'],
    ['habitación', 'θάλαμος'],
    ['pisos', 'οἰκίαι'],
    ['piso', 'οἰκία'],
    ['alquiler', 'μίσθωσις'],
    ['buscar', 'Ζητεῖν'],
    ['tienda', 'Ἀγορά'],
    ['ayuda', 'Βοήθεια'],
    ['entrar', 'Εἰσελθεῖν'],
    ['salir', 'Ἐξελθεῖν'],
    ['filtros', 'Ἠθμοί'],
    ['aplicar', 'Ἐφαρμόζειν'],
    ['ocultar', 'Κρύπτειν'],
    ['mostrar', 'Δεικνύναι'],
    ['limpiar', 'Καθαρίζειν'],
    ['disponible', 'Πρόχειρον'],
    ['alquilado', 'Μεμισθωμένον'],
    ['contactar', 'Προσομιλεῖν'],
    ['chatear', 'Διαλέγεσθαι'],
    ['favoritos', 'Φίλτατα'],
    ['gracias', 'Χάρις σοι'],
    ['hola', 'Χαῖρε'],
    ['cargando', 'Φορτίζεται…'],
    ['guardar', 'Φυλάττειν'],
    ['cerrar', 'Κλείειν'],
    ['sí', 'Ναί'],
    ['no', 'Οὔ'],
  ],
  words: {
    casa: 'οἶκος', casas: 'οἶκοι', piso: 'οἰκία', pisos: 'οἰκίαι',
    habitación: 'θάλαμος', habitaciones: 'θάλαμοι', precio: 'τιμή', precios: 'τιμαί',
    ver: 'βλέπειν', verás: 'ὄψει', solo: 'μόνον', aquí: 'ἐνθάδε',
    con: 'σύν', sin: 'ἄνευ', de: 'ἐκ', del: 'τοῦ', en: 'ἐν', para: 'πρός',
    por: 'διά', y: 'καί', o: 'ἤ', el: 'ὁ', la: 'ἡ', los: 'οἱ', las: 'αἱ',
    un: 'εἷς', una: 'μία', es: 'ἐστί', está: 'ἐστί', son: 'εἰσί',
    día: 'ἡμέρα', días: 'ἡμέραι', mes: 'μήν', hoy: 'σήμερον',
    nuevo: 'νέος', nueva: 'νέα', mejor: 'ἄριστος', total: 'πᾶν',
    baratos: 'εὔωνα', barato: 'εὔωνον', media: 'μέση', dudas: 'ἀπορίαι',
    particulares: 'ἰδιῶται', particular: 'ἰδιώτης', guía: 'ὁδηγός', guías: 'ὁδηγοί',
    baño: 'λουτρόν', cocina: 'μαγειρεῖον', terraza: 'αἴθριον', garaje: 'σταθμός',
    enviar: 'πέμπειν', enviado: 'πεμφθέν', mi: 'ἐμός', tu: 'σός',
  },
};

const EGYPTIAN_DICT: ConlangDictionary = {
  phrases: [
    ['ver recorrido de ayuda para anuncio', '𓁹 𓈖 𓉐 𓆣 𓂀 𓏤'],
    ['ver recorrido de ayuda para', '𓁹 𓈖 𓆣 𓂀'],
    ['ver recorrido completo', '𓁹 𓇳 𓏤 𓋹'],
    ['ver fotos reales del anuncio original', '𓁹 𓏏 𓇳 𓉐 𓂀'],
    ['ver fotos reales', '𓁹 𓏏 𓇳'],
    ['no tiene ascensor', '𓂜 𓉐 𓂀'],
    ['sin ascensor', '𓂜 𓉐'],
    ['con ascensor', '𓋹 𓉐 𓂀'],
    ['ya he contactado', '𓀀 𓂋 𓊖 𓋹'],
    ['no me interesa', '𓂜 𓄣 𓀀'],
    ['todavía no has contactado', '𓂜 𓂋 𓊖 𓀀'],
    ['mensajes enviados', '𓏞 𓏥 𓂋 𓇳'],
    ['ver descripción', '𓁹 𓏞 𓏤'],
    ['agendar visita', '𓂋 𓇳 𓉐 𓏤'],
    ['comprar este contacto', '𓋞 𓈖 𓀀 𓂋'],
    ['añadir al carrito', '𓏏 𓈖 𓊖'],
    ['limpiar filtros', '𓈗 𓏥 𓐍'],
    ['aplicar filtros', '𓆣 𓏥 𓐍'],
    ['ocultar filtros', '𓂜 𓁹 𓐍'],
    ['mostrar filtros', '𓁹 𓏥 𓐍'],
    ['filtros de búsqueda', '𓐍 𓈖 𓁹'],
    ['crear cuenta', '𓆣 𓏞 𓀀'],
    ['iniciar sesión', '𓂋 𓉐 𓋹'],
    ['cerrar sesión', '𓐍 𓉐'],
    ['mi cuenta', '𓀀 𓏞'],
    ['ver ofertas', '𓁹 𓋞 𓏥'],
    ['seleccionar idioma', '𓏞 𓂋 𓇳'],
    ['precio medio', '𓋞 𓇳'],
    ['más barato', '𓋞 𓈗'],
    ['más caro', '𓋞 𓇳 𓇳'],
    ['fecha de publicación', '𓇳 𓏞'],
    ['sigue disponible', '𓋹 𓉐 𓇳'],
    ['anuncio original', '𓏞 𓇳 𓀀'],
    ['todos los idiomas', '𓏞 𓏥 𓇳'],
    ['no disponible', '𓂜 𓉐'],
    ['¡aquí solo verás particulares!', '𓉐 𓀀 𓁹 𓋹!'],
    ['aquí solo verás particulares', '𓉐 𓀀 𓁹 𓋹'],
    ['guías premium', '𓏞 𓋞 𓇳'],
    ['anuncios en pantalla', '𓏞 𓏥 𓁹'],
    ['recorrido guiado', '𓂋 𓆣 𓇳'],
    ['habitaciones', '𓉐 𓉐 𓏥'],
    ['habitación', '𓉐 𓏤'],
    ['pisos', '𓉐 𓏥'],
    ['piso', '𓉐'],
    ['alquiler', '𓋞 𓉐'],
    ['buscar', '𓁹 𓂋'],
    ['tienda', '𓊖 𓋞'],
    ['ayuda', '𓋹 𓂀'],
    ['entrar', '𓂋 𓉐'],
    ['salir', '𓐍 𓉐'],
    ['filtros', '𓐍 𓏥'],
    ['aplicar', '𓆣'],
    ['ocultar', '𓂜 𓁹'],
    ['mostrar', '𓁹'],
    ['limpiar', '𓈗'],
    ['disponible', '𓋹'],
    ['alquilado', '𓂜 𓋹'],
    ['contactar', '𓂋 𓀀'],
    ['chatear', '𓂋 𓏞'],
    ['favoritos', '𓄣 𓏥'],
    ['gracias', '𓋹 𓄣'],
    ['hola', '𓋹 𓀀'],
    ['cargando', '𓇳 𓈗…'],
    ['guardar', '𓏞 𓏤'],
    ['cerrar', '𓐍'],
    ['sí', '𓋹'],
    ['no', '𓂜'],
  ],
  words: {
    casa: '𓉐', casas: '𓉐𓏥', piso: '𓉐', pisos: '𓉐𓏥',
    habitación: '𓉐𓏤', habitaciones: '𓉐𓏥', precio: '𓋞', precios: '𓋞𓏥',
    ver: '𓁹', verás: '𓁹', solo: '𓏤', aquí: '𓊖',
    con: '𓋹', sin: '𓂜', de: '𓈖', del: '𓈖', en: '𓅓', para: '𓂋',
    por: '𓈖', y: '𓏤', o: '𓇳', el: '𓊖', la: '𓏏', los: '𓏥', las: '𓏥',
    un: '𓏤', una: '𓏏', es: '𓆣', está: '𓊖', son: '𓏥',
    día: '𓇳', días: '𓇳𓏥', mes: '𓇹', hoy: '𓇳𓏤',
    nuevo: '𓆣', nueva: '𓆣', mejor: '𓄤', total: '𓋞𓏥',
    baratos: '𓋞𓈗', barato: '𓋞𓈗', media: '𓇳', dudas: '𓂀',
    particulares: '𓀀𓏥', particular: '𓀀', guía: '𓏞', guías: '𓏞𓏥',
    baño: '𓈗', cocina: '𓊮', terraza: '𓇳', garaje: '𓊖',
    enviar: '𓂋', enviado: '𓂋𓏤', mi: '𓀀', tu: '𓎡',
    sol: '𓇳', agua: '𓈗', vida: '𓋹', corazón: '𓄣', ojo: '𓂀',
  },
};

const MAYA_DICT: ConlangDictionary = {
  phrases: [
    ['ver recorrido de ayuda para anuncio', '⟐ Ilah · K’ul · Naah ━'],
    ['ver recorrido de ayuda para', '⟐ Ilah · K’ul'],
    ['ver recorrido de ayuda para filtros', '⟐ Ilah · K’ul · May'],
    ['ver recorrido completo', '⟐ Ilah · Tuláakal ▪'],
    ['ver fotos reales del anuncio original', '◈ Ilah · Ja’aj Naah ••'],
    ['ver fotos reales', '◈ Ilah · Ja’aj'],
    ['no tiene ascensor', '◉ Ma’ · Na’akal'],
    ['sin ascensor', '◉ Ma’ Na’akal'],
    ['con ascensor', '⟐ Yetel Na’akal'],
    ['ya he contactado', '✦ Ts’o’ok T’aan'],
    ['no me interesa', '◉ Ma’ Uts In’'],
    ['todavía no has contactado', '◉ Ma’ T’aan Bejla’e’'],
    ['mensajes enviados', '◈ T’aan-oob ••'],
    ['ver descripción', '⟐ Ilah · Ts’íib'],
    ['agendar visita', '✦ K’in · Xíimbal'],
    ['comprar este contacto', '◆ Man · T’aan'],
    ['añadir al carrito', '⟐ Ts’áa · P’óok'],
    ['limpiar filtros', '◈ P’o’ · May-oob'],
    ['aplicar filtros', '✦ Beet · May-oob'],
    ['ocultar filtros', '◉ Ta’ak · May-oob'],
    ['mostrar filtros', '⟐ E’es · May-oob'],
    ['filtros de búsqueda', '◈ May-oob · Kaxan'],
    ['crear cuenta', '✦ Beet · K’aaba’'],
    ['iniciar sesión', '⟐ Okol · Naah'],
    ['cerrar sesión', '◉ Jóok’ol'],
    ['mi cuenta', '✦ In K’aaba’'],
    ['ver ofertas', '◆ Ilah · Tojol'],
    ['seleccionar idioma', '⟐ Yéey · T’aan ━•'],
    ['precio medio', '◆ Chúumuk Tojol'],
    ['más barato', '◈ Ma’ K’aab'],
    ['más caro', '◆ Jach Tojol'],
    ['fecha de publicación', '✦ K’in · Ts’íib'],
    ['sigue disponible', '⟐ Yaan · Naah'],
    ['anuncio original', '◈ Yáax Ts’íib'],
    ['todos los idiomas', '✦ Tuláakal T’aan ▪'],
    ['no disponible', '◉ Ma’ Yaan'],
    ['¡aquí solo verás particulares!', '⟐ ¡Wayé’ Chéen Máak-oob Naah!'],
    ['aquí solo verás particulares', '⟐ Wayé’ Chéen Máak-oob Naah'],
    ['guías premium', '◆ Ajaw Ts’íib'],
    ['anuncios en pantalla', '◈ Ts’íib-oob Ilah'],
    ['recorrido guiado', '✦ Balam Béej'],
    ['habitaciones', '⟐ Naah-oob ••'],
    ['habitación', '⟐ Naah ▪'],
    ['pisos', '◈ Otoch-oob ━'],
    ['piso', '◈ Otoch'],
    ['alquiler', '◆ Tojol Otoch'],
    ['buscar', '⟐ Kaxan'],
    ['tienda', '◆ K’íiwik'],
    ['ayuda', '✦ Áantaj'],
    ['entrar', '⟐ Okol'],
    ['salir', '◉ Jóok’ol'],
    ['filtros', '◈ May-oob'],
    ['aplicar', '✦ Beet'],
    ['ocultar', '◉ Ta’ak'],
    ['mostrar', '⟐ E’es'],
    ['limpiar', '◈ P’o’'],
    ['disponible', '⟐ Yaan'],
    ['alquilado', '◉ Ts’o’ok'],
    ['contactar', '✦ T’aan'],
    ['chatear', '✦ T’aan-b'],
    ['favoritos', '◆ Yaj-oob'],
    ['gracias', '⟐ Dios Bo’otik'],
    ['hola', '✦ Ba’ax Ka Wa’alik'],
    ['cargando', '◈ K’in…'],
    ['guardar', '◆ Ta’ak'],
    ['cerrar', '◉ K’al'],
    ['sí', '✦ Je’el'],
    ['no', '◉ Ma’'],
  ],
  words: {
    casa: '⟐Naah', casas: '⟐Naah-oob', piso: '◈Otoch', pisos: '◈Otoch-oob',
    habitación: '⟐Naah', habitaciones: '⟐Naah-oob', precio: '◆Tojol', precios: '◆Tojol-oob',
    ver: 'Ilah', verás: 'Ilah', solo: 'Chéen', aquí: 'Wayé’',
    con: 'Yetel', sin: 'Ma’', de: 'Ti’', del: 'Ti’', en: 'Ich', para: 'Utia’al',
    por: 'Tu', y: 'Yéetel', o: 'Wa', el: 'Le', la: 'Le', los: 'Le', las: 'Le',
    un: '▪Jun', una: '▪Jun', es: 'U', está: 'Yaan', son: 'U',
    día: 'K’in', días: 'K’in-oob', mes: 'Uinal', hoy: 'Bejla’e’',
    nuevo: 'Túumben', nueva: 'Túumben', mejor: 'Uts', total: 'Tuláakal',
    baratos: 'K’as-tojol', barato: 'K’as-tojol', media: 'Chúumuk', dudas: 'K’áat-oob',
    particulares: 'Máak-oob', particular: 'Máak', guía: 'Ajaw-ts’íib', guías: 'Ajaw-ts’íib',
    baño: 'Ja’', cocina: 'K’óoben', terraza: 'K’in-pak', garaje: 'Béej-naah',
    enviar: 'Túuxt', enviado: 'Túuxta’an', mi: 'In', tu: 'A',
    sol: 'K’in', agua: 'Ja’', jaguar: 'Balam', rey: 'Ajaw',
  },
};

const DICTIONARIES: Record<Exclude<ExtraConlangCode, typeof YODA_CODE>, ConlangDictionary> = {
  [ELVISH_CODE]: ELVISH_DICT,
  [VULCAN_CODE]: VULCAN_DICT,
  [NAVI_CODE]: NAVI_DICT,
  [BELTER_CODE]: BELTER_DICT,
  [MANDOA_CODE]: MANDOA_DICT,
  [VALYRIAN_CODE]: VALYRIAN_DICT,
  [DOTHRAKI_CODE]: DOTHRAKI_DICT,
  [GUNGAN_CODE]: GUNGAN_DICT,
  [ANCIENT_GREEK_CODE]: ANCIENT_GREEK_DICT,
  [EGYPTIAN_CODE]: EGYPTIAN_DICT,
  [MAYA_CODE]: MAYA_DICT,
};

/* -------------------------------------------------------------------------- */
/* Yodish (Maestro Yoda) clause-inversion translator                           */
/* -------------------------------------------------------------------------- */

const YODA_PHRASES: ReadonlyArray<readonly [string, string]> = [
  ['ver recorrido de ayuda para anuncio', 'Del anuncio, el recorrido de ayuda ver, debes'],
  ['ver recorrido de ayuda para', 'El recorrido de ayuda ver, para'],
  ['ver recorrido completo', 'Completo el recorrido ver, debes'],
  ['ver fotos reales del anuncio original', 'Del anuncio original, fotos reales ver'],
  ['ver fotos reales', 'Reales las fotos ver'],
  ['no tiene ascensor', 'Ascensor no tiene, hmm'],
  ['sin ascensor', 'Ascensor sin'],
  ['con ascensor', 'Ascensor con'],
  ['ya he contactado', 'Contactado ya he, sí'],
  ['no me interesa', 'Interesarme esto no'],
  ['todavía no has contactado', 'Contactado todavía no has, hmm'],
  ['mensajes enviados', 'Enviados mensajes'],
  ['ver descripción', 'Descripción ver'],
  ['agendar visita', 'Visita agendar, debes'],
  ['comprar este contacto', 'Este contacto comprar, tú puedes'],
  ['añadir al carrito', 'Al carrito añadir'],
  ['limpiar filtros', 'Los filtros limpiar'],
  ['aplicar filtros', 'Los filtros aplicar, debes'],
  ['ocultar filtros', 'Los filtros ocultar'],
  ['mostrar filtros', 'Los filtros mostrar'],
  ['filtros de búsqueda', 'De búsqueda, los filtros'],
  ['crear cuenta', 'Cuenta crear, debes'],
  ['iniciar sesión', 'Sesión iniciar'],
  ['cerrar sesión', 'Sesión cerrar'],
  ['mi cuenta', 'Cuenta mía'],
  ['ver ofertas', 'Ofertas ver'],
  ['seleccionar idioma', 'El idioma elegir, debes'],
  ['precio medio', 'Medio el precio es'],
  ['más barato', 'Más barato es, sí'],
  ['más caro', 'Más caro es, hmm'],
  ['fecha de publicación', 'De publicación, la fecha'],
  ['sigue disponible', 'Disponible aún está'],
  ['anuncio original', 'Original el anuncio es'],
  ['todos los idiomas', 'Idiomas todos'],
  ['no disponible', 'Disponible no está'],
  ['buscar', 'Buscar, debes'],
  ['tienda', 'La Tienda'],
  ['ayuda', 'Ayuda, encontrarás'],
  ['entrar', 'Entrar, puedes'],
  ['salir', 'Salir, debes'],
  ['filtros', 'Filtros'],
  ['aplicar', 'Aplicar, sí'],
  ['ocultar', 'Ocultar'],
  ['mostrar', 'Mostrar'],
  ['limpiar', 'Limpiar'],
  ['disponible', 'Disponible es'],
  ['alquilado', 'Alquilado ya está'],
  ['contactar', 'Contactar, debes'],
  ['chatear', 'Chatear, puedes'],
  ['favoritos', 'Favoritos tuyos'],
  ['gracias', 'Agradecido estoy, hmm'],
  ['hola', 'Saludos, joven padawan'],
  ['cargando', 'Cargando está, paciencia ten'],
  ['guardar', 'Guardar, debes'],
  ['cerrar', 'Cerrar'],
  ['guías premium', 'Premium las Guías son'],
  ['¡aquí solo verás particulares!', '¡Particulares solo, aquí verás!'],
  ['aquí solo verás particulares', 'Particulares solo, aquí verás'],
];

const SORTED_YODA_PHRASES: ReadonlyArray<readonly [string, string, RegExp]> = [...YODA_PHRASES]
  .sort((a, b) => b[0].length - a[0].length)
  .map(([es, yoda]) => {
    const escaped = es.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'giu');
    return [es, yoda, regex] as const;
  });

function lowerFirstIfNeeded(str: string): string {
  if (!str) return str;
  if (str.length > 1 && str[0] === str[0].toUpperCase() && str[1] === str[1].toUpperCase()) {
    return str;
  }
  return str.charAt(0).toLowerCase() + str.slice(1);
}

function upperFirst(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function invertClauseToYodish(clause: string): string {
  const trimmed = clause.trim();
  if (!trimmed) return clause;
  const words = trimmed.split(/\s+/);
  // Only algorithmically invert natural 4..12 word Spanish clauses
  if (words.length < 4 || words.length > 14) return trimmed;
  // Preserve leading exclamation/question mark
  const leadPunctMatch = trimmed.match(/^[¡¿]+/);
  const tailPunctMatch = trimmed.match(/[.!?]+$/);
  const leadPunct = leadPunctMatch ? leadPunctMatch[0] : '';
  const tailPunct = tailPunctMatch ? tailPunctMatch[0] : '';
  const body = trimmed.slice(leadPunct.length, trimmed.length - tailPunct.length).trim();
  const bodyWords = body.split(/\s+/);
  if (bodyWords.length < 4) return trimmed;

  // Classic Yoda split: move the tail (last 2-3 words / prepositional phrase) to the front
  const pivot = bodyWords.findIndex(
    (w, i) =>
      i >= 2 &&
      i <= bodyWords.length - 2 &&
      /^(en|con|sin|para|por|del|de)$/i.test(w)
  );
  const splitAt = pivot >= 2 ? pivot : Math.ceil(bodyWords.length / 2);
  const firstPart = lowerFirstIfNeeded(bodyWords.slice(0, splitAt).join(' '));
  const secondPart = upperFirst(bodyWords.slice(splitAt).join(' '));
  return `${leadPunct}${secondPart}, ${firstPart}${tailPunct}`;
}

/** Pure Spanish → Yoda (Yodish) UI translator combining curated phrases and clause inversion. */
export function translateTextToYoda(text: string): string {
  if (shouldSkipText(text)) return text;

  const leadingMatch = text.match(/^\s*/);
  const trailingMatch = text.match(/\s*$/);
  const leading = leadingMatch ? leadingMatch[0] : '';
  const trailing = trailingMatch ? trailingMatch[0] : '';
  const core = text.slice(leading.length, text.length - trailing.length);

  // Protect exact matches against brand names first
  for (const [, yoda, regex] of SORTED_YODA_PHRASES) {
    regex.lastIndex = 0;
    const match = core.match(regex);
    if (match && match[0].length === core.length) {
      const replacement =
        core === core.toUpperCase() && core.length > 1 ? yoda.toUpperCase() : yoda;
      return `${leading}${replacement}${trailing}`;
    }
  }

  // Replace embedded exact Yoda UI phrases
  const tokens: string[] = [];
  let work = core.replace(
    /\b(RastreaPisos|WhatsApp|Google Translate|Google|Yodish|Yoda)\b/gi,
    (m) => {
      const idx = tokens.push(m) - 1;
      return `\u0000${idx}\u0000`;
    }
  );

  let phraseMatched = false;
  for (const [, yoda, regex] of SORTED_YODA_PHRASES) {
    regex.lastIndex = 0;
    if (regex.test(work)) {
      regex.lastIndex = 0;
      work = work.replace(regex, (matched) => {
        phraseMatched = true;
        const replacement =
          matched === matched.toUpperCase() && matched.length > 1 ? yoda.toUpperCase() : yoda;
        const idx = tokens.push(replacement) - 1;
        return `\u0000${idx}\u0000`;
      });
    }
  }

  // For untouched multi-word Spanish sentences/headings, apply Yoda clause inversion!
  if (!phraseMatched && !work.includes('\u0000')) {
    work = invertClauseToYodish(work);
  }

  work = work.replace(/\u0000(\d+)\u0000/g, (_, idxStr) => tokens[Number(idxStr)] ?? '');
  return `${leading}${work}${trailing}`;
}

/* -------------------------------------------------------------------------- */
/* Shared compiler & pure translation runner                                   */
/* -------------------------------------------------------------------------- */

function compilePhrases(phrases: PhraseList): ReadonlyArray<readonly [string, string, RegExp]> {
  return [...phrases]
    .sort((a, b) => b[0].length - a[0].length)
    .map(([es, target]) => {
      const escaped = es.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'giu');
      return [es, target, regex] as const;
    });
}

const COMPILED_DICTS: Record<
  Exclude<ExtraConlangCode, typeof YODA_CODE>,
  { phrases: ReadonlyArray<readonly [string, string, RegExp]>; words: WordMap }
> = {
  [ELVISH_CODE]: { phrases: compilePhrases(DICTIONARIES[ELVISH_CODE].phrases), words: DICTIONARIES[ELVISH_CODE].words },
  [VULCAN_CODE]: { phrases: compilePhrases(DICTIONARIES[VULCAN_CODE].phrases), words: DICTIONARIES[VULCAN_CODE].words },
  [NAVI_CODE]: { phrases: compilePhrases(DICTIONARIES[NAVI_CODE].phrases), words: DICTIONARIES[NAVI_CODE].words },
  [BELTER_CODE]: { phrases: compilePhrases(DICTIONARIES[BELTER_CODE].phrases), words: DICTIONARIES[BELTER_CODE].words },
  [MANDOA_CODE]: { phrases: compilePhrases(DICTIONARIES[MANDOA_CODE].phrases), words: DICTIONARIES[MANDOA_CODE].words },
  [VALYRIAN_CODE]: { phrases: compilePhrases(DICTIONARIES[VALYRIAN_CODE].phrases), words: DICTIONARIES[VALYRIAN_CODE].words },
  [DOTHRAKI_CODE]: { phrases: compilePhrases(DICTIONARIES[DOTHRAKI_CODE].phrases), words: DICTIONARIES[DOTHRAKI_CODE].words },
  [GUNGAN_CODE]: { phrases: compilePhrases(DICTIONARIES[GUNGAN_CODE].phrases), words: DICTIONARIES[GUNGAN_CODE].words },
  [ANCIENT_GREEK_CODE]: { phrases: compilePhrases(DICTIONARIES[ANCIENT_GREEK_CODE].phrases), words: DICTIONARIES[ANCIENT_GREEK_CODE].words },
  [EGYPTIAN_CODE]: { phrases: compilePhrases(DICTIONARIES[EGYPTIAN_CODE].phrases), words: DICTIONARIES[EGYPTIAN_CODE].words },
  [MAYA_CODE]: { phrases: compilePhrases(DICTIONARIES[MAYA_CODE].phrases), words: DICTIONARIES[MAYA_CODE].words },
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

function translateWithDictionary(
  text: string,
  sortedPhrases: ReadonlyArray<readonly [string, string, RegExp]>,
  wordMap: WordMap
): string {
  if (shouldSkipText(text)) return text;

  const leadingMatch = text.match(/^\s*/);
  const trailingMatch = text.match(/\s*$/);
  const leading = leadingMatch ? leadingMatch[0] : '';
  const trailing = trailingMatch ? trailingMatch[0] : '';
  const core = text.slice(leading.length, text.length - trailing.length);

  // Protect brand names and constructed language self-names
  const tokens: string[] = [];
  let work = core.replace(
    /\b(RastreaPisos|WhatsApp|Google Translate|Google|tlhIngan Hol|Klingon|Sindarin|Edhellen|Élfico|Vuhlkansu|Vulcano|Na'vi|Pandora|Belter Creole|Lang Belta|Beltalowda|Mando'a|Mandaloriano|Alto Valyrio|Valyrio Māzis|Dothraki|Esperanto|Yodish|Yoda|Jar Jar Binks|Jar Jar|Gungan|Latín|Griego antiguo|Jeroglíficos|Maya)\b/gi,
    (m) => {
      const idx = tokens.push(m) - 1;
      return `\u0000${idx}\u0000`;
    }
  );

  for (const [, target, regex] of sortedPhrases) {
    regex.lastIndex = 0;
    work = work.replace(regex, (matched) => {
      const replacement =
        matched === matched.toUpperCase() && matched.length > 1
          ? target.toUpperCase()
          : target;
      const idx = tokens.push(replacement) - 1;
      return `\u0000${idx}\u0000`;
    });
  }

  work = work.replace(WORD_REGEX, (word) => {
    const lower = word.toLowerCase();
    const mapped = wordMap[lower];
    if (!mapped) return word;
    if (word === word.toUpperCase() && word.length > 1) return mapped.toUpperCase();
    return mapped;
  });

  work = work.replace(/\u0000(\d+)\u0000/g, (_, idxStr) => tokens[Number(idxStr)] ?? '');

  return `${leading}${work}${trailing}`;
}

export function translateTextToElvish(text: string): string {
  return translateWithDictionary(text, COMPILED_DICTS[ELVISH_CODE].phrases, COMPILED_DICTS[ELVISH_CODE].words);
}

export function translateTextToVulcan(text: string): string {
  return translateWithDictionary(text, COMPILED_DICTS[VULCAN_CODE].phrases, COMPILED_DICTS[VULCAN_CODE].words);
}

export function translateTextToNavi(text: string): string {
  return translateWithDictionary(text, COMPILED_DICTS[NAVI_CODE].phrases, COMPILED_DICTS[NAVI_CODE].words);
}

export function translateTextToBelter(text: string): string {
  return translateWithDictionary(text, COMPILED_DICTS[BELTER_CODE].phrases, COMPILED_DICTS[BELTER_CODE].words);
}

export function translateTextToMandoa(text: string): string {
  return translateWithDictionary(text, COMPILED_DICTS[MANDOA_CODE].phrases, COMPILED_DICTS[MANDOA_CODE].words);
}

export function translateTextToValyrian(text: string): string {
  return translateWithDictionary(text, COMPILED_DICTS[VALYRIAN_CODE].phrases, COMPILED_DICTS[VALYRIAN_CODE].words);
}

export function translateTextToDothraki(text: string): string {
  return translateWithDictionary(text, COMPILED_DICTS[DOTHRAKI_CODE].phrases, COMPILED_DICTS[DOTHRAKI_CODE].words);
}

export function translateTextToGungan(text: string): string {
  return translateWithDictionary(text, COMPILED_DICTS[GUNGAN_CODE].phrases, COMPILED_DICTS[GUNGAN_CODE].words);
}

export function translateTextToAncientGreek(text: string): string {
  return translateWithDictionary(text, COMPILED_DICTS[ANCIENT_GREEK_CODE].phrases, COMPILED_DICTS[ANCIENT_GREEK_CODE].words);
}

export function translateTextToEgyptian(text: string): string {
  return translateWithDictionary(text, COMPILED_DICTS[EGYPTIAN_CODE].phrases, COMPILED_DICTS[EGYPTIAN_CODE].words);
}

export function translateTextToMaya(text: string): string {
  return translateWithDictionary(text, COMPILED_DICTS[MAYA_CODE].phrases, COMPILED_DICTS[MAYA_CODE].words);
}

export function translateTextToConlang(lang: ExtraConlangCode, text: string): string {
  if (lang === YODA_CODE) return translateTextToYoda(text);
  const compiled = COMPILED_DICTS[lang];
  return translateWithDictionary(text, compiled.phrases, compiled.words);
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
let activeLang: ExtraConlangCode | null = null;

function isInsideSkippedElement(node: Node): boolean {
  const el = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
  if (!el) return true;
  return Boolean(el.closest(SKIP_SELECTOR));
}

function translateSingleTextNode(node: Text): void {
  if (!activeLang || isInsideSkippedElement(node)) return;
  const current = node.nodeValue ?? '';
  if (!current.trim()) return;

  if (appliedTextMap.get(node) === current) return;

  const translated = translateTextToConlang(activeLang, current);
  if (translated === current) return;

  originalTextMap.set(node, current);
  appliedTextMap.set(node, translated);
  trackedTextNodes.add(node);
  node.nodeValue = translated;
}

function translateElementAttrs(el: Element): void {
  if (!activeLang || isInsideSkippedElement(el)) return;
  for (const attr of TRANSLATED_ATTRS) {
    const val = el.getAttribute(attr);
    if (!val || !val.trim()) continue;
    const translated = translateTextToConlang(activeLang, val);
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
  if (typeof document === 'undefined' || !activeLang) return;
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
    if (!activeLang || isApplying) return;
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

export function getActiveConlangTranslation(): ExtraConlangCode | null {
  return activeLang;
}

export function applyConlangDomTranslation(lang: ExtraConlangCode): void {
  if (typeof document === 'undefined') return;
  if (activeLang && activeLang !== lang) {
    restoreConlangDomTranslation();
  }
  activeLang = lang;
  document.documentElement.setAttribute('data-rp-conlang', lang);
  isApplying = true;
  try {
    walkAndTranslate(document.body);
  } finally {
    isApplying = false;
  }
  startObserver();
}

export function restoreConlangDomTranslation(): void {
  if (typeof document === 'undefined') return;
  activeLang = null;
  document.documentElement.removeAttribute('data-rp-conlang');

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
