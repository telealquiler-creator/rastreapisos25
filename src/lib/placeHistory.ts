export type PlaceLevel = 'provincia' | 'localidad' | 'barrio';

export interface PlaceHistoryEntry {
  id: string;
  level: PlaceLevel;
  name: string;
  parentLabel?: string;
  nameOrigin: string;
  populationApprox: string;
  historySummary: string;
  atmosphere: string;
  quietVsLively: 'Muy tranquilo' | 'Tranquilo' | 'Equilibrado' | 'Animado' | 'Muy animado';
  leisureAndServices: string[];
  transportAndConnections: string[];
  bestFor: string[];
  isCurated: boolean;
  aliases?: string[];
}

export interface UnifiedPlaceHistory {
  provinceEntry: PlaceHistoryEntry;
  cityEntry: PlaceHistoryEntry;
  districtEntry: PlaceHistoryEntry | null;
}

export function normalizePlaceKey(value: string): string {
  return (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(barrio de|barri de|distrito|ciudad de|municipio de|l|el|la|los|las)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const PLACE_HISTORY_ENTRIES: ReadonlyArray<PlaceHistoryEntry> = [
  // === PROVINCIAS ===
  {
    id: 'prov:valencia',
    level: 'provincia',
    name: 'Provincia de Valencia',
    parentLabel: 'Comunitat Valenciana · España',
    nameOrigin: 'Del latín «Valentia Edetanorum» (tierra de valor y fortaleza), fundada por los romanos en el 138 a. C. en el antiguo territorio edetano.',
    populationApprox: '~2,65 millones hab.',
    historySummary: 'Cruza tres mundos muy distintos: la franja costera mediterránea (playas urbanas y Albufera), la fértil llanura de l’Horta con origen islámico de acequias, y el interior de sierra, castillos y viñedos (Requena-Utiel, Xàtiva).',
    atmosphere: 'Clima suave casi todo el año (más de 300 días de sol), ritmo de vida mediterráneo, fuerte tradición de calle, terrazas y Fallas.',
    quietVsLively: 'Equilibrado',
    leisureAndServices: ['Playas de arena fina', 'Parque Natural de la Albufera', 'Turismo cultural y gastronomía (paella)', 'Universidades públicas y hospitales de referencia'],
    transportAndConnections: ['Alta velocidad AVE / Ouigo / Iryo a Madrid (< 2 h)', 'Aeropuerto de Valencia (Manises)', 'Puerto comercial y de cruceros', 'Red de Cercanías Renfe y Metrovalencia'],
    bestFor: ['Familias que buscan sol y servicios', 'Estudiantes y teletrabajadores internacionales', 'Quienes prefieren pueblos tranquilos cerca de la costa o la capital'],
    isCurated: true,
    aliases: ['valencia', 'valència', 'provincia valencia'],
  },
  {
    id: 'prov:alicante',
    level: 'provincia',
    name: 'Provincia de Alicante',
    parentLabel: 'Comunitat Valenciana · España',
    nameOrigin: 'Del latín «Lucentum» (ciudad de la luz), arabizado como «Al-Laqant».',
    populationApprox: '~1,99 millones hab.',
    historySummary: 'Tierra de antiguos puertos mediterráneos, castillos fronterizos y fuerte crecimiento residencial costero desde el siglo XX.',
    atmosphere: 'Muy cosmopolita en costa (Costa Blanca), con pueblos blancos tranquilos e interior montañoso.',
    quietVsLively: 'Animado',
    leisureAndServices: ['Calas y playas', 'Comunidad internacional amplia', 'Deportes náuticos y senderismo'],
    transportAndConnections: ['Aeropuerto internacional Alicante-Elche', 'AVE a Madrid', 'Autopista AP-7'],
    bestFor: ['Jubilados y familias internacionales', 'Amantes de la costa y el sol invernal'],
    isCurated: true,
    aliases: ['alicante', 'alacant'],
  },
  {
    id: 'prov:castellon',
    level: 'provincia',
    name: 'Provincia de Castellón',
    parentLabel: 'Comunitat Valenciana · España',
    nameOrigin: 'De «Castelló» (pequeño castillo), alusivo a las antiguas fortificaciones del cerro de la Magdalena.',
    populationApprox: '~605.000 hab.',
    historySummary: 'Histórica tierra agrícola, marinera y cerámica con algunos de los tramos de costa más despejados y sierras más verdes de la región.',
    atmosphere: 'Más tranquila y menos masificada que Valencia o Alicante, con precios habitualmente más contenidos.',
    quietVsLively: 'Tranquilo',
    leisureAndServices: ['Costa del Azahar', 'Sierra de Espadán y Peñagolosa', 'Ambiente familiar'],
    transportAndConnections: ['Corredor ferroviario con Valencia y Barcelona', 'AP-7 y N-340'],
    bestFor: ['Quienes priorizan tranquilidad, naturaleza y presupuesto ajustado'],
    isCurated: true,
    aliases: ['castellon', 'castello'],
  },
  {
    id: 'prov:madrid',
    level: 'provincia',
    name: 'Comunidad de Madrid',
    parentLabel: 'Centro de España',
    nameOrigin: 'Del árabe «Mayrit» (lugar de abundantes aguas y manantiales), fundada en el siglo IX.',
    populationApprox: '~7 millones hab.',
    historySummary: 'Capital política, económica y cultural de España desde 1561, con gran dinamismo laboral y municipios residenciales muy bien conectados.',
    atmosphere: 'Vibrante, diversa y de ritmo rápido en la capital; más verde y sosegada en la sierra y corona metropolitana.',
    quietVsLively: 'Muy animado',
    leisureAndServices: ['Museos de primer nivel', 'Gran oferta laboral y tecnológica', 'Sierra de Guadarrama'],
    transportAndConnections: ['Red de Metro y Cercanías extensa', 'Aeropuerto Adolfo Suárez Madrid-Barajas', 'Red radial de AVE'],
    bestFor: ['Profesionales en busca de empleo', 'Estudiantes y perfiles urbanos'],
    isCurated: true,
    aliases: ['madrid'],
  },

  // === LOCALIDADES / CIUDADES ===
  {
    id: 'city:valencia',
    level: 'localidad',
    name: 'València (Ciudad)',
    parentLabel: 'Provincia de Valencia',
    nameOrigin: 'Fundada como «Valentia» en el 138 a. C. por soldados romanos veteranos en una isla fluvial del río Turia.',
    populationApprox: '~825.000 hab.',
    historySummary: 'Fue capital islámica de taifa, potencia comercial del Siglo de Oro valenciano (Lonja de la Seda, Patrimonio UNESCO) y hoy une casco histórico medieval con el mayor jardín urbano de Europa (el antiguo cauce del Turia) y la Ciudad de las Artes y las Ciencias.',
    atmosphere: 'Ciudad muy caminable y plana, ideal para bicicleta, con barrios de carácter muy distinto: desde bohemios y animados hasta muy residenciales junto a parques.',
    quietVsLively: 'Equilibrado',
    leisureAndServices: ['9 km de Jardín del Turia', 'Playas urbanas (Malvarrosa y Cabanyal)', 'Mercado Central', 'Fuerte comunidad nómada digital'],
    transportAndConnections: ['Metrovalencia + Tranvía + EMT', 'Estación Joaquín Sorolla (AVE)', 'Red extensa de carril bici Valenbisi', 'A 20 min del aeropuerto'],
    bestFor: ['Quienes quieren mar, parques y ciudad grande sin estrés excesivo', 'Estudiantes, familias y teletrabajadores'],
    isCurated: true,
    aliases: ['valencia', 'valència'],
  },
  {
    id: 'city:gandia',
    level: 'localidad',
    name: 'Gandia',
    parentLabel: 'Provincia de Valencia · La Safor',
    nameOrigin: 'Origen en topónimo íbero-romano relacionado con asentamientos agrícolas de la llanura de la Safor.',
    populationApprox: '~80.000 hab.',
    historySummary: 'Ciudad histórica ligada a la familia Borja (Palau Ducal) y gran referente de playa familiar en la costa sur valenciana.',
    atmosphere: 'Ciudad activa todo el año en el centro urbano y ambiente muy veraniego y animado en la Playa de Gandia.',
    quietVsLively: 'Animado',
    leisureAndServices: ['Playa amplia de arena fina', 'Palau Ducal', 'Universidad (campus UPV)', 'Centros comerciales'],
    transportAndConnections: ['Tren Cercanías C-1 directo a València (~1 h)', 'AP-7 y N-332'],
    bestFor: ['Familias, estudiantes del campus de Gandia y amantes de la playa con todos los servicios'],
    isCurated: true,
  },
  {
    id: 'city:torrent',
    level: 'localidad',
    name: 'Torrent',
    parentLabel: 'Provincia de Valencia · Horta Sud',
    nameOrigin: 'Del latín «torrentem» (torrente), en referencia a los barrancos y arroyos que bajan hacia la llanura.',
    populationApprox: '~89.000 hab.',
    historySummary: 'Segunda ciudad más poblada de la provincia, con raíz histórica en la Torre medieval musulmana y la huerta de secano y regadío.',
    atmosphere: 'Urbana, familiar y práctica, con zonas residenciales tranquilas (El Vedat) y centro comercial con mucha vida.',
    quietVsLively: 'Equilibrado',
    leisureAndServices: ['Bosque de El Vedat', 'Centro comercial y todos los servicios', 'Polideportivos'],
    transportAndConnections: ['Metrovalencia líneas 1, 2 y 7 (15–20 min al centro de València)', 'A-7 y CV-36'],
    bestFor: ['Familias y trabajadores que buscan más espacio o mejor precio cerca de València'],
    isCurated: true,
  },
  {
    id: 'city:paterna',
    level: 'localidad',
    name: 'Paterna',
    parentLabel: 'Provincia de Valencia · Horta Nord',
    nameOrigin: 'Del latín «Paterna» (villa o finca vinculada a un propietario romano llamado Paternus).',
    populationApprox: '~74.000 hab.',
    historySummary: 'Célebre por sus históricas cuevas-vivienda, su cerámica tradicional y por albergar hoy grandes parques tecnológicos y empresariales.',
    atmosphere: 'Muy heterogénea: casco tradicional animado, urbanizaciones tranquilas (La Cañada, Valterna) y polos de oficinas.',
    quietVsLively: 'Tranquilo',
    leisureAndServices: ['Bosque de la Vallesa', 'Parque Tecnológico', 'Polideportivos y centros de ocio'],
    transportAndConnections: ['Tranvía y Metro línea 2', 'A-7 / V-30 / CV-35', 'Muy cerca del aeropuerto'],
    bestFor: ['Familias, profesionales del Parque Tecnológico y quienes buscan chalets o pisos modernos'],
    isCurated: true,
  },
  {
    id: 'city:burjassot',
    level: 'localidad',
    name: 'Burjassot',
    parentLabel: 'Provincia de Valencia · Horta Nord',
    nameOrigin: 'Del árabe «Bury as-Sot» (torre de los silos o del soto), aludiendo a sus emblemáticos silos subterráneos históricos.',
    populationApprox: '~40.000 hab.',
    historySummary: 'Unida prácticamente al norte de València, acoge el campus de ciencias de la Universitat de València y los Silos del siglo XVI.',
    atmosphere: 'Ambiente joven, cercano y de barrio tradicional, con precios más contenidos que la capital.',
    quietVsLively: 'Equilibrado',
    leisureAndServices: ['Campus UV Burjassot', 'Parc de la Granja', 'Mercado y comercio local'],
    transportAndConnections: ['Metro línea 1 y Tranvía línea 4', 'CV-35 directa'],
    bestFor: ['Estudiantes universitarios y familias jóvenes'],
    isCurated: true,
  },
  {
    id: 'city:sagunt',
    level: 'localidad',
    name: 'Sagunt / Puerto de Sagunto',
    parentLabel: 'Provincia de Valencia · Camp de Morvedre',
    nameOrigin: 'De la antigua «Saguntum» ibero-romana, célebre en el Mediterráneo desde el siglo III a. C.',
    populationApprox: '~70.000 hab.',
    historySummary: 'Doble núcleo: casco histórico milenario bajo el Castillo y Teatro Romano, y núcleo costero moderno nacido con el puerto y la industria siderúrgica.',
    atmosphere: 'Cultura e historia en Sagunt pueblo; avenidas amplias, playa y comercio en Puerto de Sagunto.',
    quietVsLively: 'Equilibrado',
    leisureAndServices: ['Castillo y Teatro Romano', 'Playa de Puerto de Sagunto', 'Marjal del Moro'],
    transportAndConnections: ['Cercanías C-5/C-6 (~30 min a València)', 'V-21 y A-7'],
    bestFor: ['Familias que buscan playa amplia, historia y buena relación calidad-precio'],
    isCurated: true,
    aliases: ['sagunto', 'puerto de sagunto', 'port de sagunt'],
  },
  {
    id: 'city:mislata',
    level: 'localidad',
    name: 'Mislata',
    parentLabel: 'Provincia de Valencia · Horta Sud',
    nameOrigin: 'Del árabe «Manzil Ata» (alquería o parada de Ata) junto al antiguo cauce del Turia.',
    populationApprox: '~46.000 hab.',
    historySummary: 'Pegada físicamente al oeste de València, una de las poblaciones más densas pero muy cómoda por sus servicios y parques.',
    atmosphere: 'Muy práctica, de vida de calle tranquila y con el Parque de Cabecera a un paseo.',
    quietVsLively: 'Equilibrado',
    leisureAndServices: ['Parque de Cabecera / Bioparc muy cerca', 'Comercio de proximidad'],
    transportAndConnections: ['Metro líneas 3, 5 y 9 (10 min al centro y aeropuerto)'],
    bestFor: ['Quienes quieren vivir prácticamente dentro de València con metro en la puerta y precios algo menores'],
    isCurated: true,
  },
  {
    id: 'city:alboraia',
    level: 'localidad',
    name: 'Alboraia / Alboraya',
    parentLabel: 'Provincia de Valencia · Horta Nord',
    nameOrigin: 'Del árabe «Al-Burayya» (pequeña torre o atalaya), cuna histórica de la chufa y la horchata.',
    populationApprox: '~26.000 hab.',
    historySummary: 'Pueblo de huerta pegado al norte de València y famoso por Port Saplaya (la «Pequeña Venecia» valenciana) y la playa de la Patacona.',
    atmosphere: 'Muy agradable, luminosa y segura, con fuerte presencia de familias y amantes del mar.',
    quietVsLively: 'Tranquilo',
    leisureAndServices: ['Playa de la Patacona y Port Saplaya', 'Horchaterías históricas', 'Carril bici por la huerta'],
    transportAndConnections: ['Metro líneas 3 y 9', 'A minutos en bici del centro y universidades'],
    bestFor: ['Familias, deportistas y extranjeros que buscan playa tranquila pegada a València'],
    isCurated: true,
    aliases: ['alboraya', 'alboraia', 'patacona', 'port saplaya'],
  },
  {
    id: 'city:cullera',
    level: 'localidad',
    name: 'Cullera',
    parentLabel: 'Provincia de Valencia · Ribera Baixa',
    nameOrigin: 'Origen vinculado a la desembocadura del río Júcar y posibles raíces árabes/latinas («Qullaira»).',
    populationApprox: '~24.000 hab.',
    historySummary: 'Puerto fluvial y localidad costera presidida por un castillo en la montaña y 15 km de playas.',
    atmosphere: 'Muy tranquila entre octubre y mayo, muy animada y turística en verano.',
    quietVsLively: 'Equilibrado',
    leisureAndServices: ['Playas de San Antonio y El Racó', 'Castillo de Cullera', 'Faro y acantilados'],
    transportAndConnections: ['Cercanías C-1 (~38 min a València)', 'AP-7'],
    bestFor: ['Amantes del mar, segundas residencias o teletrabajo tranquilo fuera de temporada alta'],
    isCurated: true,
  },
  {
    id: 'city:xativa',
    level: 'localidad',
    name: 'Xàtiva',
    parentLabel: 'Provincia de Valencia · La Costera',
    nameOrigin: 'De la ibera «Saiti» y romana «Saetabis», histórica ciudad famosa por introducir el papel en Europa.',
    populationApprox: '~30.000 hab.',
    historySummary: 'Una de las ciudades monumentales más ricas de la provincia, coronada por un impresionante castillo doble y casco antiguo medieval.',
    atmosphere: 'Tradicional, calmada y muy auténtica, con todos los servicios de comarca.',
    quietVsLively: 'Tranquilo',
    leisureAndServices: ['Castillo de Xàtiva', 'Casco antiguo y fuentes', 'Entorno de montaña'],
    transportAndConnections: ['Cercanías C-2 (~50 min a València)', 'A-7'],
    bestFor: ['Quienes buscan historia, casas amplias y precios muy competitivos en interior'],
    isCurated: true,
    aliases: ['jativa', 'xativa'],
  },
  {
    id: 'city:turis',
    level: 'localidad',
    name: 'Turís',
    parentLabel: 'Provincia de Valencia · La Ribera Alta',
    nameOrigin: 'Topónimo de origen antiguo, con larga tradición agrícola de viña, olivo y algarrobo en tierras altas.',
    populationApprox: '~7.300 hab.',
    historySummary: 'Pueblo de interior valenciano rodeado de campos y urbanizaciones de chalets, famoso por su vino y su tranquilidad rural.',
    atmosphere: 'Muy tranquila, de pueblo auténtico, ideal si buscas espacio y naturaleza lejos del bullicio urbano.',
    quietVsLively: 'Muy tranquilo',
    leisureAndServices: ['Bodegas y rutas de campo', 'Ambiente de pueblo familiar', 'Buen precio por metro cuadrado'],
    transportAndConnections: ['A ~35–40 min en coche de València (CV-50 / A-3)'],
    bestFor: ['Familias con coche, compradores de chalet o vivienda económica y quienes priorizan silencio'],
    isCurated: true,
    aliases: ['turis', 'turís'],
  },
  {
    id: 'city:manises',
    level: 'localidad',
    name: 'Manises',
    parentLabel: 'Provincia de Valencia · Horta Sud',
    nameOrigin: 'Del árabe «Manazil» (paradas o posadas), mundialmente célebre por su cerámica desde la Edad Media.',
    populationApprox: '~32.000 hab.',
    historySummary: 'Capital histórica de la cerámica valenciana y sede del aeropuerto de Valencia, a un paso de la V-30 y la A-3.',
    atmosphere: 'Muy bien conectada, ambiente local de pueblo grande y práctica para quienes viajan mucho.',
    quietVsLively: 'Equilibrado',
    leisureAndServices: ['Museo de Cerámica', 'Acceso inmediato al aeropuerto', 'Comercio de barrio'],
    transportAndConnections: ['Metro líneas 3, 5 y 9 directas al centro', 'A-3 y V-30'],
    bestFor: ['Personal de aeropuerto, viajeros frecuentes y familias que buscan buena conexión'],
    isCurated: true,
  },

  // === BARRIOS Y DISTRITOS DE VALÈNCIA ===
  {
    id: 'barrio:russafa',
    level: 'barrio',
    name: 'Russafa (Ruzafa)',
    parentLabel: 'València · Distrito Eixample',
    nameOrigin: 'Del árabe «Ar-Rusafa» (jardín o finca de recreo), en recuerdo de un palacio de recreo islámico extramuros.',
    populationApprox: '~24.000 hab.',
    historySummary: 'Antiguo municipio independiente anexionado a València en 1877; pasó de barrio popular y mercado tradicional a ser el distrito creativo, gastronómico y multicultural más buscado de la ciudad.',
    atmosphere: 'Muy animado, cosmopolita y bohemio; calles con edificios modernistas, cafés de especialidad, galerías y vida nocturna activa (puede haber ruido en calles principales los fines de semana).',
    quietVsLively: 'Muy animado',
    leisureAndServices: ['Mercado de Ruzafa', 'Restauración internacional', 'Galerías y librerías', 'Parque Central a pie'],
    transportAndConnections: ['A 10 min andando de Estación del Norte y Xàtiva', 'Metro Ruzafa (L10) y Bailén (L7)'],
    bestFor: ['Jóvenes profesionales, extranjeros y quienes aman salir a pie a comer y tomar café'],
    isCurated: true,
    aliases: ['ruzafa', 'russafa'],
  },
  {
    id: 'barrio:benimaclet',
    level: 'barrio',
    name: 'Benimaclet',
    parentLabel: 'València · Distrito Benimaclet',
    nameOrigin: 'Del árabe «Bani Majlad» (hijos o familia de Majlad), antigua alquería rodeada de huerta.',
    populationApprox: '~30.000 hab.',
    historySummary: 'Conserva espíritu de pueblo independiente (plaza mayor, casas bajas y huerta urbana pegada a la ronda) y es desde hace décadas el barrio universitario y alternativo por excelencia.',
    atmosphere: 'Cercano, joven, cultural y muy amigable; tranquilo en sus callejuelas de casitas y animado alrededor de la plaza y locales de música.',
    quietVsLively: 'Animado',
    leisureAndServices: ['Huertos urbanos', 'Música en directo y bares alternativos', 'Cerca de UPV y UV', 'Supermercados y gimnasio'],
    transportAndConnections: ['Metro Benimaclet (L3 y L9) y Tranvía L4/L6 directo a playa y universidades'],
    bestFor: ['Estudiantes, recién llegados a España y quienes quieren ambiente de pueblo cerca de la universidad'],
    isCurated: true,
  },
  {
    id: 'barrio:cabanyal',
    level: 'barrio',
    name: 'El Cabanyal - Canyamelar',
    parentLabel: 'València · Poblats Marítims',
    nameOrigin: 'De «cabanes» (antiguas barracas y casas de pescadores junto a la orilla del mar).',
    populationApprox: '~20.000 hab.',
    historySummary: 'Histórico barrio marinero protegido por su arquitectura colorista de fachadas cerámicas y estilo modernista popular; hoy mezcla vida de vecinos de toda la vida con nuevos cafés y rehabilitación.',
    atmosphere: 'Brisa marina, luz intensa y carácter muy auténtico; calles tranquilas entre semana y ambiente animado junto al paseo y la playa.',
    quietVsLively: 'Animado',
    leisureAndServices: ['Playa del Cabanyal y Malvarrosa a pie', 'Mercado del Cabanyal', 'Paseo Marítimo y La Marina'],
    transportAndConnections: ['Tranvía L4/L6', 'Cercanías Cabanyal', 'Buses directos al centro y UPV'],
    bestFor: ['Amantes del mar, teletrabajadores y estudiantes de universidades cercanas a la costa'],
    isCurated: true,
    aliases: ['cabanyal', 'canyamelar', 'malvarrosa', 'poblats maritims', 'maritimo'],
  },
  {
    id: 'barrio:carmen',
    level: 'barrio',
    name: 'El Carmen (Ciutat Vella)',
    parentLabel: 'València · Distrito Ciutat Vella',
    nameOrigin: 'Toma su nombre del antiguo convento del Carmen Calzado (siglo XIII).',
    populationApprox: '~6.500 hab.',
    historySummary: 'Corazón medieval de València entre las antiguas murallas árabe y cristiana, junto a las Torres de Serranos y Quart.',
    atmosphere: 'Encanto histórico único, plazas con terrazas y arte urbano; muy concurrido de día y noche, conviene revisar ventanas acústicas si buscas dormir en silencio.',
    quietVsLively: 'Muy animado',
    leisureAndServices: ['Torres de Serranos', 'IVAM y museos', 'Jardín del Turia al lado', 'Restaurantes y comercios únicos'],
    transportAndConnections: ['Tranvía Pont de Fusta', 'Red de buses EMT', 'Totalmente caminable'],
    bestFor: ['Viajeros, amantes de la arquitectura histórica y quienes priorizan vivir en pleno centro'],
    isCurated: true,
    aliases: ['carmen', 'ciutat vella', 'centro historico', 'seu', 'xerea', 'pilar', 'mercad'],
  },
  {
    id: 'barrio:eixample',
    level: 'barrio',
    name: 'Pla del Remei / Gran Vía',
    parentLabel: 'València · Distrito Eixample',
    nameOrigin: 'Planificado en el siglo XIX como el «ensanche» burgués tras derribar las murallas medievales de la ciudad.',
    populationApprox: '~18.000 hab.',
    historySummary: 'Avenidas señoriales, fachadas modernistas elegantes y el emblemático Mercado de Colón.',
    atmosphere: 'Sofisticado, limpio, seguro y más tranquilo por la noche que Russafa o El Carmen; una de las zonas más valoradas (y de mayor precio) de València.',
    quietVsLively: 'Tranquilo',
    leisureAndServices: ['Mercado de Colón', 'Boutiques y comercio selecto', 'Jardín del Turia pegado'],
    transportAndConnections: ['Metro Colón (L3, L5, L7, L9) — nodo central directo al aeropuerto'],
    bestFor: ['Familias con presupuesto cómodo, ejecutivos y residentes que buscan elegancia y calma'],
    isCurated: true,
    aliases: ['eixample', 'pla del remei', 'gran via', 'colon'],
  },
  {
    id: 'barrio:campanar',
    level: 'barrio',
    name: 'Campanar / Nou Campanar',
    parentLabel: 'València · Distrito Campanar',
    nameOrigin: 'Del latín «campanariu» / alquería de campanario en la antigua huerta occidental de la ciudad.',
    populationApprox: '~38.000 hab.',
    historySummary: 'Conserva un precioso casco histórico con su plaza y además urbanizaciones modernas con piscina, jardines y zonas deportivas junto al Bioparc.',
    atmosphere: 'Muy tranquilo, seguro y familiar; edificios modernos, aceras amplias y mucho verde.',
    quietVsLively: 'Muy tranquilo',
    leisureAndServices: ['Parque de Cabecera y Bioparc', 'Complejos con piscina', 'Hospital 9 de Octubre'],
    transportAndConnections: ['Metro Campanar y Túria (L1/L2)', 'Salida rápida a V-30 y CV-35'],
    bestFor: ['Familias, teletrabajadores y quienes quieren edificios tranquilos y modernos cerca del Turia'],
    isCurated: true,
    aliases: ['campanar', 'nou campanar', 'sant pau'],
  },
  {
    id: 'barrio:benicalap',
    level: 'barrio',
    name: 'Benicalap',
    parentLabel: 'València · Distrito Benicalap',
    nameOrigin: 'Del árabe «Bani Calap» (linaje o alquería de Calap), histórico pueblo de la huerta norte.',
    populationApprox: '~48.000 hab.',
    historySummary: 'Barrio de raíces trabajadoras y tradicionales ampliado con grandes avenidas modernas al norte de la ciudad.',
    atmosphere: 'Práctico, tranquilo y con precios bastante más accesibles que el centro.',
    quietVsLively: 'Equilibrado',
    leisureAndServices: ['Parc de Benicalap (uno de los más grandes de la ciudad)', 'Palacio de Congresos cercano', 'Comercio de barrio'],
    transportAndConnections: ['Tranvía L4', 'Metro Beniferri / Empalme (L1/L2)', 'Salida directa a CV-35'],
    bestFor: ['Familias, parejas jóvenes y compradores/inquilinos con buena relación calidad-precio'],
    isCurated: true,
    aliases: ['benicalap', 'ciutat fallera'],
  },
  {
    id: 'barrio:patraix',
    level: 'barrio',
    name: 'Patraix',
    parentLabel: 'València · Distrito Patraix',
    nameOrigin: 'Del latín «Petracius» o villa agrícola romana convertida después en alquería islámica.',
    populationApprox: '~58.000 hab.',
    historySummary: 'Antiguo pueblo anexionado en 1870 que conserva su plaza tranquila, vida vecinal fuerte y una gran reputación como barrio habitable.',
    atmosphere: 'Muy agradable, calmado, familiar y seguro; sensación auténtica de barrio de toda la vida sin masificación turística.',
    quietVsLively: 'Tranquilo',
    leisureAndServices: ['Plaza de Patraix', 'Cafeterías y terrazas tranquilas', 'Hospital Peset cercano', 'Mercados y parques'],
    transportAndConnections: ['Metro Patraix y Safranar (L1, L2 y L7)', 'A 15 min andando de Estación Joaquín Sorolla (AVE)'],
    bestFor: ['Familias, parejas y extranjeros que buscan vida real valenciana tranquila y bien conectada'],
    isCurated: true,
    aliases: ['patraix', 'safranar', 'favara', 'san isidro'],
  },
  {
    id: 'barrio:extramurs',
    level: 'barrio',
    name: 'Extramurs (Arrancapins / Botànic)',
    parentLabel: 'València · Distrito Extramurs',
    nameOrigin: 'Literalmente «fuera de las murallas» (los barrios surgidos justo al oeste del antiguo recinto medieval).',
    populationApprox: '~49.000 hab.',
    historySummary: 'Zona consolidada y señorial que rodea el Jardín Botánico, la Estación del Norte y el acceso a la estación del AVE.',
    atmosphere: 'Muy equilibrada: tranquila en zonas residenciales (Arrancapins) con todo el centro cultural a menos de 10 minutos andando.',
    quietVsLively: 'Tranquilo',
    leisureAndServices: ['Jardín Botánico UV', 'Cines, cafés y bibliotecas', 'Acceso a pie a Ciutat Vella'],
    transportAndConnections: ['Metro Àngel Guimerà (nudo clave L1/L2/L3/L5/L9)', 'Estación del AVE Joaquín Sorolla cerca'],
    bestFor: ['Profesionales que viajan en AVE, familias y quienes quieren calma pegada al centro'],
    isCurated: true,
    aliases: ['extramurs', 'arrancapins', 'botanic', 'petxina', 'finca roja'],
  },
  {
    id: 'barrio:algirós',
    level: 'barrio',
    name: 'Algirós / Amistat / Ayora',
    parentLabel: 'València · Distrito Algirós y Camins al Grau',
    nameOrigin: 'De origen árabe ligado a los canales de riego y acequias que bajaban hacia el mar.',
    populationApprox: '~37.000 hab.',
    historySummary: 'Corredor estratégico que une el campus universitario de Tarongers (UPV y UV) con el paseo marítimo y el centro.',
    atmosphere: 'Muy práctico, luminoso y con energía estudiantil moderada; excelente equilibrio entre tranquilidad residencial y oferta de bares/cafés.',
    quietVsLively: 'Equilibrado',
    leisureAndServices: ['Jardín de Ayora', 'Proximidad a universidades UPV/UV', 'Piscinas y gimnasios', 'Mercado de Algirós'],
    transportAndConnections: ['Metro Amistat y Ayora (L5/L7 directas a aeropuerto y centro)', 'Tranvía a playa'],
    bestFor: ['Estudiantes, parejas jóvenes y teletrabajadores que quieren estar entre la universidad y el mar'],
    isCurated: true,
    aliases: ['algiros', 'algirós', 'amistat', 'ayora', 'blasco ibanez', 'la carrasca', 'lilla perduda'],
  },
  {
    id: 'barrio:camins',
    level: 'barrio',
    name: 'Camins al Grau / Penya-Roja',
    parentLabel: 'València · Distrito Camins al Grau',
    nameOrigin: 'Literalmente los «caminos al Grao» (las vías históricas que conectaban la ciudad amurallada con su puerto).',
    populationApprox: '~66.000 hab.',
    historySummary: 'Gran transformación urbana desde finales de los 90 gracias a la Ciudad de las Artes y las Ciencias y la Avenida de Francia.',
    atmosphere: 'Moderna, cómoda, de avenidas anchas y fincas tranquilas con zonas ajardinadas y centros comerciales.',
    quietVsLively: 'Tranquilo',
    leisureAndServices: ['Ciudad de las Artes y las Ciencias', 'CC Aqua y El Corte Inglés', 'Jardín del Turia'],
    transportAndConnections: ['Metro Ayora, Marítim y línea L10', 'Buen acceso al puerto y la playa'],
    bestFor: ['Familias, expatriados y quienes buscan pisos modernos con ascensor y garaje'],
    isCurated: true,
    aliases: ['camins al grau', 'penya roja', 'avenida francia', 'grao', 'el grau'],
  },
  {
    id: 'barrio:quatre_carreres',
    level: 'barrio',
    name: 'Quatre Carreres / Mont-olivet',
    parentLabel: 'València · Distrito Quatre Carreres',
    nameOrigin: 'Por los «cuatro caminos» históricos que salían desde Russafa hacia la Albufera y las huertas del sur.',
    populationApprox: '~74.000 hab.',
    historySummary: 'Abarca tanto barrios tradicionales (Mont-olivet, En Corts, Malilla) como áreas nuevas muy demandadas junto a la Ciudad de las Artes y el Hospital La Fe.',
    atmosphere: 'Residencial, tranquilo y en fuerte revalorización gracias al nuevo Parque de Malilla y el Roig Arena.',
    quietVsLively: 'Tranquilo',
    leisureAndServices: ['Hospital Universitario La Fe', 'Parque de Malilla', 'Cercanía a Russafa y el Turia'],
    transportAndConnections: ['Tranvía L10', 'Salida rápida al sur (V-30 / Pista de Silla)'],
    bestFor: ['Personal sanitario, familias y compradores que buscan potencial y tranquilidad'],
    isCurated: true,
    aliases: ['quatre carreras', 'quatre carreres', 'mont olivet', 'monte olivete', 'malilla', 'en corts', 'na rovella'],
  },
  {
    id: 'barrio:jesus',
    level: 'barrio',
    name: 'Jesús / La Raiosa',
    parentLabel: 'València · Distrito Jesús',
    nameOrigin: 'Toma nombre del antiguo convento de Santa María de Jesús, fundado en el siglo XV.',
    populationApprox: '~53.000 hab.',
    historySummary: 'Zona residencial tradicional al sur del centro, muy conectada con el Parque Central y las salidas hacia la V-30.',
    atmosphere: 'Tranquilo, cotidiano y muy bien equipado con colegios, mercados y precios razonables.',
    quietVsLively: 'Tranquilo',
    leisureAndServices: ['Parque Central cercano', 'Mercado de Jesús', 'Comercio diario'],
    transportAndConnections: ['Metro Jesús y Patraix (L1/L2/L7)', 'Cercanías y AVE a un paseo'],
    bestFor: ['Familias y trabajadores que buscan cercanía al centro con alquiler o compra más contenida'],
    isCurated: true,
    aliases: ['jesus', 'la raiosa', 'san marcelino', 'camino real'],
  },
  {
    id: 'barrio:saidía',
    level: 'barrio',
    name: 'La Saïdia / Marxalenes',
    parentLabel: 'València · Distrito La Saïdia',
    nameOrigin: 'Del árabe «Zaidía», por la residencia del gobernador islámico Sayyid Abu Zayd situada frente al río.',
    populationApprox: '~47.000 hab.',
    historySummary: 'Justo al otro lado del Jardín del Turia frente a Ciutat Vella; conserva tradición obrera, conventos históricos y el gran parque de Marxalenes.',
    atmosphere: 'Muy cómodo, local y tranquilo; excelente para pasear al centro cruzando un puente sin pagar precios de casco antiguo.',
    quietVsLively: 'Tranquilo',
    leisureAndServices: ['Parque de Marxalenes', 'Jardín del Turia al sur', 'Comercio tradicional'],
    transportAndConnections: ['Tranvía L4', 'Muchos buses EMT', 'A 10 min andando de Torres de Serranos'],
    bestFor: ['Familias, jubilados y recién llegados que quieren vivir muy cerca del centro con calma y buen precio'],
    isCurated: true,
    aliases: ['saidia', 'la saidia', 'marxalenes', 'trinitat', 'morvedre', 'tormos'],
  },
  {
    id: 'barrio:orriols_torrefiel',
    level: 'barrio',
    name: 'Torrefiel / Els Orriols',
    parentLabel: 'València · Distrito Rascanya',
    nameOrigin: 'Orriols procede de una antigua alquería valenciana junto al monasterio de San Miguel de los Reyes; Torrefiel de una antigua torre agrícola.',
    populationApprox: '~55.000 hab.',
    historySummary: 'Barrios multiculturales y muy populares al norte de la ciudad, junto al estadio del Levante UD y el monumental monasterio renacentista.',
    atmosphere: 'Animado de día por el comercio de proximidad, con pisos habitualmente más económicos.',
    quietVsLively: 'Equilibrado',
    leisureAndServices: ['Monasterio San Miguel de los Reyes', 'Estadio Ciutat de València', 'CC Arena cercano'],
    transportAndConnections: ['Tranvía L6', 'Metro Machado / Benimaclet cercano', 'Acceso Ronda Norte'],
    bestFor: ['Presupuestos ajustados, inversores y familias que buscan cercanía al norte de la ciudad'],
    isCurated: true,
    aliases: ['orriols', 'els orriols', 'torrefiel', 'rascanya'],
  },
  {
    id: 'barrio:mestalla',
    level: 'barrio',
    name: 'Mestalla / Pla del Real',
    parentLabel: 'València · Distrito El Pla del Real',
    nameOrigin: 'Mestalla toma el nombre de una acequia histórica de riego; Pla del Real alude a los jardines y antiguo Palacio Real junto al río.',
    populationApprox: '~30.000 hab.',
    historySummary: 'Distrito elegante con grandes zonas verdes (Jardines de Viveros), facultades de la Universitat de València y el icónico estadio de Mestalla.',
    atmosphere: 'Residencial, seguro, arbolado y muy valorado; solo animado los días de partido de fútbol.',
    quietVsLively: 'Tranquilo',
    leisureAndServices: ['Jardines de Viveros (Real)', 'Campus Blasco Ibáñez UV', 'Estadio de Mestalla'],
    transportAndConnections: ['Metro Aragón y Facultats (L3/L5/L7/L9)', 'Jardín del Turia pegado'],
    bestFor: ['Familias, estudiantes internacionales, médicos y profesores'],
    isCurated: true,
    aliases: ['mestalla', 'pla del real', 'exposicion', 'exposicio', 'jaume roig'],
  },
];

function findCuratedByQuery(
  level: PlaceLevel,
  rawName: string
): PlaceHistoryEntry | null {
  const key = normalizePlaceKey(rawName);
  if (!key) return null;
  for (const entry of PLACE_HISTORY_ENTRIES) {
    if (entry.level !== level) continue;
    const nameKey = normalizePlaceKey(entry.name);
    if (nameKey === key || nameKey.includes(key) || key.includes(nameKey)) {
      return entry;
    }
    if (
      entry.aliases?.some((alias) => {
        const aKey = normalizePlaceKey(alias);
        return aKey === key || key.includes(aKey) || aKey.includes(key);
      })
    ) {
      return entry;
    }
  }
  return null;
}

export function resolveListingPlaceHistory(input: {
  province?: string;
  city?: string;
  neighborhood?: string;
}): UnifiedPlaceHistory {
  const rawProvince = (input.province || 'Valencia').trim();
  const rawCity = (input.city || 'València').trim();
  const rawNeighborhood = (input.neighborhood || '').trim();

  const provinceEntry: PlaceHistoryEntry =
    findCuratedByQuery('provincia', rawProvince) || {
      id: `prov:fallback:${normalizePlaceKey(rawProvince) || 'provincia'}`,
      level: 'provincia',
      name: `Provincia de ${rawProvince}`,
      parentLabel: 'España',
      nameOrigin: `Denominación histórica del territorio provincial de ${rawProvince}.`,
      populationApprox: 'Consultar censo INE',
      historySummary: `${rawProvince} combina tradición local, servicios provinciales y distintos entornos urbanos o residenciales según municipio.`,
      atmosphere: 'Entorno variable según la localidad concreta: consulta también el nivel municipal y el barrio.',
      quietVsLively: 'Equilibrado',
      leisureAndServices: ['Comercio y servicios de capital provincial', 'Cultura y patrimonio local'],
      transportAndConnections: ['Red de carreteras estatales y transporte regional'],
      bestFor: ['Recomendado contrastar la ficha del municipio y visitar la zona en persona'],
      isCurated: false,
    };

  const cityEntry: PlaceHistoryEntry =
    findCuratedByQuery('localidad', rawCity) || {
      id: `city:fallback:${normalizePlaceKey(rawCity) || 'localidad'}`,
      level: 'localidad',
      name: rawCity,
      parentLabel: `Provincia de ${rawProvince}`,
      nameOrigin: `Topónimo municipal de ${rawCity}. Estamos ampliando su ficha histórica detallada.`,
      populationApprox: 'Municipio de tamaño medio/local',
      historySummary: `${rawCity} pertenece a la provincia de ${rawProvince}. En el mapa de RastreaPisos puedes ver su cercanía real a la playa, autovías y núcleo principal.`,
      atmosphere: 'Entorno local con comercio de proximidad; comprueba en la visita ruido, luz y servicios a pie.',
      quietVsLively: 'Tranquilo',
      leisureAndServices: ['Servicios básicos municipales', 'Acceso al entorno natural o comarcal'],
      transportAndConnections: ['Consulta en el mapa de RastreaPisos la distancia a entradas, salidas y estaciones cercanas'],
      bestFor: ['Quienes buscan vivienda en entorno municipal más calmado que el centro de capital'],
      isCurated: false,
    };

  const sameAsCity =
    !rawNeighborhood ||
    normalizePlaceKey(rawNeighborhood) === normalizePlaceKey(rawCity);

  const districtEntry: PlaceHistoryEntry | null = sameAsCity
    ? null
    : findCuratedByQuery('barrio', rawNeighborhood) || {
        id: `barrio:fallback:${normalizePlaceKey(rawNeighborhood)}`,
        level: 'barrio',
        name: rawNeighborhood,
        parentLabel: rawCity,
        nameOrigin: `Zona / distrito «${rawNeighborhood}» dentro de ${rawCity}.`,
        populationApprox: 'Consultar distrito municipal',
        historySummary: `Aún estamos redactando la reseña detallada de ${rawNeighborhood}. Mientras tanto, puedes apoyarte en la ficha de ${rawCity} y comprobar distancias en el mapa con círculo.`,
        atmosphere: 'Te recomendamos dar un paseo por la mañana y al atardecer para comprobar si el ambiente es tranquilo o animado.',
        quietVsLively: 'Equilibrado',
        leisureAndServices: ['Revisa supermercados, farmacias y parques en un radio de 500 m'],
        transportAndConnections: ['Usa el filtro por mapa para ver distancia a playa, salidas y transporte público'],
        bestFor: ['Ideal validar presencialmente según tu rutina diaria'],
        isCurated: false,
      };

  return { provinceEntry, cityEntry, districtEntry };
}

export function searchPlaceHistory(
  query: string,
  levelFilter: PlaceLevel | 'todas' = 'todas'
): PlaceHistoryEntry[] {
  const key = normalizePlaceKey(query);
  return PLACE_HISTORY_ENTRIES.filter((entry) => {
    if (levelFilter !== 'todas' && entry.level !== levelFilter) return false;
    if (!key) return true;
    const haystack = normalizePlaceKey(
      [
        entry.name,
        entry.parentLabel || '',
        entry.nameOrigin,
        entry.historySummary,
        entry.atmosphere,
        entry.leisureAndServices.join(' '),
        entry.bestFor.join(' '),
        (entry.aliases || []).join(' '),
      ].join(' ')
    );
    const tokens = key.split(' ').filter(Boolean);
    return tokens.every((t) => haystack.includes(t));
  });
}
