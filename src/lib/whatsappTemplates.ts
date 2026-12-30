import { getOwnerDisplayName } from './listingFilters.ts';

export interface TemplateContext {
  firstName: string;
  ownerFirstName: string;
  neighborhood: string;
  street?: string;
  city: string;
  price: number;
  stayMonths?: string;
  monthlyIncome?: string;
}

export interface IcebreakerTemplate {
  id: string;
  label: string;
  score: number | null;
  rankLabel?: string;
  rankReason: string;
  build: (ctx: TemplateContext) => string;
}

function greetHola(ownerFirstName: string): string {
  return ownerFirstName ? `Hola, ${ownerFirstName}.` : 'Hola.';
}

function greetHolaExcl(ownerFirstName: string): string {
  return ownerFirstName ? `¡Hola, ${ownerFirstName}!` : '¡Hola!';
}

function greetBuenas(ownerFirstName: string): string {
  return ownerFirstName ? `Buenas, ${ownerFirstName}.` : 'Buenas.';
}

export const ICEBREAKER_TEMPLATES: ReadonlyArray<IcebreakerTemplate> = [
  {
    id: 'rental-option-a',
    label: 'TOP 1 · 9,8/10 — Alquiler · Directa y resolutiva (Opción A)',
    score: 9.8,
    rankLabel: 'TOP 1',
    rankReason: 'Solvencia, perfil y fecha de visita en 3 líneas.',
    build: ({ firstName, ownerFirstName, neighborhood, street }) => {
      const zone = street ? `${neighborhood} (${street})` : neighborhood;
      const greeting = ownerFirstName
        ? `Hola ${ownerFirstName}, ¿qué tal?`
        : 'Hola, ¿qué tal?';
      return `${greeting} Soy ${firstName}, me interesa mucho el piso de ${zone}.\n\nTrabajo de [profesión] con ingresos estables y busco alquiler de [larga duración / X tiempo], persona tranquila, ordenada y sin fumadores. Puedo pasar documentación de solvencia cuando quieras.\n\n¿Sigue disponible? Si te cuadra, dime qué día te viene bien verlo. ¡Un saludo!`;
    },
  },
  {
    id: 'rental-option-c',
    label: 'TOP 2 · 9,4/10 — Alquiler · Corta al grano (Opción C)',
    score: 9.4,
    rankLabel: 'TOP 2',
    rankReason: 'Ultra rápida para responder anuncios recién publicados.',
    build: ({ firstName, ownerFirstName, neighborhood, street }) => {
      const zone = street ? `${neighborhood} (${street})` : neighborhood;
      const greeting = ownerFirstName
        ? `Hola ${ownerFirstName}, buenas.`
        : 'Hola, buenas.';
      return `${greeting} Soy ${firstName}, me interesa el alquiler de ${zone}. Perfil solvente y estable ([profesión]), no fumador/a y con ganas de larga estancia.\n\n¿Está libre aún? Si quieres te mando datos/documentación y vemos cuándo cuadrar visita. ¡Gracias!`;
    },
  },
  {
    id: 'rental-option-b',
    label: 'TOP 3 · 9,2/10 — Alquiler · Cercana y cuidada (Opción B)',
    score: 9.2,
    rankLabel: 'TOP 3',
    rankReason: 'Tono cálido ideal para propietarios particulares.',
    build: ({ firstName, ownerFirstName, neighborhood, street }) => {
      const zone = street ? `${neighborhood} (${street})` : neighborhood;
      const greeting = ownerFirstName
        ? `¡Hola ${ownerFirstName}! Qué tal,`
        : '¡Hola! Qué tal,';
      return `${greeting} soy ${firstName}. He visto el anuncio de ${zone} y me ha encajado muchísimo.\n\nBusco un sitio para estar a gusto a largo plazo, cuidando mucho la vivienda y sin dar problemas. Tengo estabilidad laboral como [profesión] y solvencia demostrable.\n\n¿Cuándo podrías enseñarlo? Me adapto sin problema a tu horario. ¡Gracias!`;
    },
  },
  {
    id: 'temp-room-buyer-short',
    label: '#4 · 9,1/10 — Habitación temporal · Corta (busco comprar piso)',
    score: 9.1,
    rankLabel: 'TEMP C',
    rankReason: 'Directa: estancia temporal, ingresos y visita sin rodeos.',
    build: ({
      firstName,
      ownerFirstName,
      neighborhood,
      street,
      stayMonths,
      monthlyIncome,
    }) => {
      const zone = street ? `${neighborhood} (${street})` : neighborhood;
      const greeting = ownerFirstName
        ? `Hola ${ownerFirstName}, ¿qué tal?`
        : 'Hola, ¿qué tal?';
      const monthsText = (stayMonths || '').trim() || '1 a 6';
      const cleanedIncome = (monthlyIncome || '').trim();
      const incomeClause = cleanedIncome
        ? `contrato de trabajo e ingresos de ${cleanedIncome.replace(/\s*€.*$/, '')} €/mes`
        : 'contrato de trabajo e ingresos demostrables de [X] €/mes';
      return `${greeting} Soy ${firstName}, una persona trabajadora, limpia y sociable. Busco habitación temporal de ${monthsText} meses por ${zone} para conocer la zona mientras busco un piso en compra.\n\nTengo ${incomeClause} y he pasado filtro de solvencia de aseguradoras. ¿Cuándo puedo pasar a verla para ver si encajamos? ¡Gracias!`;
    },
  },
  {
    id: 'temp-room-buyer-full',
    label: '#5 · 9,0/10 — Habitación temporal · Completa (trabajador + compra)',
    score: 9.0,
    rankLabel: 'TEMP +',
    rankReason: 'Explica por qué buscas habitación y refuerza solvencia y convivencia.',
    build: ({
      firstName,
      ownerFirstName,
      neighborhood,
      street,
      stayMonths,
      monthlyIncome,
    }) => {
      const zone = street ? `${neighborhood} (${street})` : neighborhood;
      const greeting = ownerFirstName
        ? `Hola ${ownerFirstName}, ¿qué tal?`
        : 'Hola, ¿qué tal?';
      const monthsText = (stayMonths || '').trim() || '1 a 6';
      const cleanedIncome = (monthlyIncome || '').trim();
      const incomeClause = cleanedIncome
        ? `ingresos de ${cleanedIncome.replace(/\s*€.*$/, '')} €/mes`
        : 'ingresos de [X] €/mes';
      return `${greeting} Soy ${firstName}, una persona trabajadora, limpia y responsable que está buscando una habitación temporal de ${monthsText} meses en ${zone} para conocer bien la zona, ya que durante ese periodo estaré buscando un piso en compra.\n\nSoy sociable y estoy acostumbrado/a a vivir en convivencia porque ya he compartido habitaciones por motivos de desplazamiento laboral. Tengo contrato de trabajo e ${incomeClause}, y he pasado filtro de solvencia de aseguradoras para alquilar un inmueble completo, pero me resulta más ventajoso alquilar primero una habitación y, si no me adapto a la zona, poder probar en otra hasta sentirme cómodo/a.\n\nHoy en día comprar una vivienda es una inversión muy alta y no puedo arriesgarme a elegir la primera sin conocer el entorno. He visto que tu habitación se adapta a lo que busco y, si mi perfil también encaja con lo que necesitas, dime cuándo podría verla para que ambos decidamos. ¡Gracias de antemano!`;
    },
  },
  {
    id: 'full-presentation',
    label: '#6 · 8,9/10 — Presentación completa (alquiler / dossier)',
    score: 8.9,
    rankReason: 'Máxima credibilidad para viviendas muy demandadas.',
    build: ({ firstName, ownerFirstName, neighborhood, street }) => {
      const zone = street ? `${street} (${neighborhood})` : neighborhood;
      const greeting = ownerFirstName
        ? `Hola ${ownerFirstName}, ¿qué tal?`
        : 'Hola, ¿qué tal?';
      return `${greeting} Me llamo ${firstName} y estoy muy interesado/a en el alquiler de la vivienda en ${zone}.\n\nBusco un hogar para una estancia [larga / de medio plazo], cuidando el piso como si fuera mío y manteniendo una comunicación clara y respetuosa. Actualmente trabajo como [tu profesión/puesto] en [empresa/sector] con contrato [indefinido / antigüedad / actividad estable], y cuento con ingresos demostrables y solvencia para afrontar la renta sin ningún problema.\n\nNo fumo [y no tengo mascotas / tengo una mascota tranquila y educada]. Si te encaja el perfil, puedo enviarte la documentación habitual (nóminas/contrato/declaración o avales) y adaptarme al horario que mejor te venga para hacer la visita.\n\nMuchas gracias por tu tiempo y un saludo.`;
    },
  },
  {
    id: 'long-stay',
    label: '#5 · 8,4/10 — Estancia larga',
    score: 8.4,
    rankReason: 'Buena intención de permanencia y llamada a visita.',
    build: ({ firstName, ownerFirstName, neighborhood, city }) =>
      `${greetHolaExcl(ownerFirstName)} Soy ${firstName}. Busco habitación para larga estancia en ${neighborhood} (${city}) y me ha gustado mucho tu anuncio. ¿Podríamos concretar visita?`,
  },
  {
    id: 'responsible-intro',
    label: '#6 · 8,2/10 — Presentación responsable',
    score: 8.2,
    rankReason: 'Destaca convivencia tranquila y limpieza.',
    build: ({ firstName, ownerFirstName, neighborhood }) =>
      `${greetHolaExcl(ownerFirstName)} Soy ${firstName}, una persona tranquila, limpia y responsable. Me encantaría saber si la habitación en ${neighborhood} sigue libre para ir a verla.`,
  },
  {
    id: 'quick-movein',
    label: '#7 · 8,0/10 — Entrada próxima',
    score: 8.0,
    rankReason: 'Urgencia clara para cerrar visita esta semana.',
    build: ({ firstName, ownerFirstName, neighborhood }) =>
      `${greetBuenas(ownerFirstName)} Soy ${firstName}. Acabo de ver tu anuncio en ${neighborhood}. ¿Está disponible para entrar pronto y se puede visitar esta semana?`,
  },
  {
    id: 'friendly-available',
    label: '#8 · 7,8/10 — Amable y breve',
    score: 7.8,
    rankReason: 'Educada y menciona barrio y precio.',
    build: ({ firstName, ownerFirstName, neighborhood, price }) =>
      `${greetHola(ownerFirstName)} Soy ${firstName}. He visto tu habitación en ${neighborhood} (${price} €/mes) y me interesa mucho. ¿Sigue disponible?`,
  },
  {
    id: 'zone-match',
    label: '#9 · 7,5/10 — Interés por la zona',
    score: 7.5,
    rankReason: 'Personaliza el barrio, pero falta perfil laboral.',
    build: ({ firstName, ownerFirstName, neighborhood }) =>
      `${greetHola(ownerFirstName)} Soy ${firstName}. Estoy buscando habitación por ${neighborhood} y la tuya encaja genial con lo que busco. ¿Cuándo te vendría bien una visita?`,
  },
  {
    id: 'expenses-check',
    label: '#10 · 7,0/10 — Pregunta por gastos',
    score: 7.0,
    rankReason: 'Útil, aunque conviene presentarse mejor antes.',
    build: ({ firstName, ownerFirstName, price }) =>
      `${greetHola(ownerFirstName)} Soy ${firstName}. ¿El precio de ${price} €/mes incluye gastos? Si te viene bien, me gustaría pasar a verla.`,
  },
  {
    id: 'direct-visit',
    label: '#11 · 6,4/10 — Directo para visita',
    score: 6.4,
    rankReason: 'Demasiado escueto; destaca menos entre muchos.',
    build: ({ firstName, ownerFirstName }) =>
      ownerFirstName
        ? `Hola, ${ownerFirstName}. Soy ${firstName}, ¿se puede visitar?`
        : `Hola, soy ${firstName}, ¿se puede visitar?`,
  },
  {
    id: 'custom-free',
    label: 'Mensaje libre (escribe lo que quieras)',
    score: null,
    rankReason: 'Redacta tu propio mensaje desde cero.',
    build: () => '',
  },
];

const GENERIC_OWNER_WORDS = new Set([
  'particular',
  'propietario',
  'propietaria',
  'anunciante',
  'usuario',
  'desconocido',
  'sin',
  'hola',
  'inmobiliaria',
  'agencia',
  'piso',
  'habitacion',
  'habitación',
  'alquiler',
]);

export function extractFirstName(fullName?: string | null): string {
  const cleaned = (fullName || '').trim();
  if (!cleaned) return '';
  return cleaned.split(/\s+/)[0] || '';
}

export function extractOwnerFirstName(rawName?: string | null): string {
  const display = getOwnerDisplayName(rawName || undefined);
  if (!display || display === 'Propietario') return '';
  const firstToken = display.split(/\s+/)[0]?.toLowerCase() || '';
  if (firstToken.length < 2 || GENERIC_OWNER_WORDS.has(firstToken)) return '';
  return display;
}

export function buildWhatsAppDigits(rawPhone?: string | null): string {
  const digits = (rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.length === 9 && /^[6789]/.test(digits)) return `34${digits}`;
  return digits;
}

export interface RankedMessagePreview {
  id: string;
  rankLabel: string;
  scoreLabel: string;
  shortReason: string;
  text: string;
}

export interface CaptacionTemplate extends IcebreakerTemplate {
  category: 'alquiler-gratis' | 'venta-gratis' | 'alquiler-comision' | 'venta-comision' | 'alquiler-habitaciones';
  shortTag: string;
  feeSummary: string;
  targetOperation: 'Alquiler' | 'Venta';
}

export const CAPTACION_TEMPLATES: ReadonlyArray<CaptacionTemplate> = [
  {
    id: 'captacion-alquiler-sin-costo',
    category: 'alquiler-gratis',
    shortTag: 'Alquiler · 0 € propietario',
    feeSummary: 'Sin coste para el propietario (honorarios al inquilino)',
    targetOperation: 'Alquiler',
    label: 'CAPTACIÓN 1 · 9,7/10 — Alquiler SIN cobrar al propietario (0 €)',
    score: 9.7,
    rankLabel: 'CAP 1',
    rankReason: 'Cero coste para el dueño; ideal para conseguir autorización rápida.',
    build: ({ firstName, ownerFirstName, neighborhood, street, city, price }) => {
      const zone = street ? `${neighborhood} (${street})` : `${neighborhood}, ${city}`;
      const greeting = ownerFirstName
        ? `Hola ${ownerFirstName}, ¿qué tal?`
        : 'Hola, ¿qué tal?';
      const priceTxt = price > 0 ? ` (${price.toLocaleString('es-ES')} €/mes)` : '';
      return `${greeting} Soy ${firstName}, del equipo de captación inmobiliaria. He visto tu vivienda en ${zone}${priceTxt} y tenemos demanda activa de inquilinos con solvencia filtrada.\n\nTe propongo ayudarnos a gestionarte el alquiler *sin ningún coste ni comisión para ti como propietario*: solo cobramos los honorarios de servicio a la parte inquilina interesada. Nosotros nos encargamos de filtrar perfiles, coordinar visitas y llevarte solo candidatos serios.\n\n¿Te parecería bien darme autorización para ofrecerla y te cuento sin compromiso cómo trabajamos? ¡Un saludo!`;
    },
  },
  {
    id: 'captacion-venta-sin-costo',
    category: 'venta-gratis',
    shortTag: 'Venta · 0 € propietario',
    feeSummary: 'Sin coste para el propietario (honorarios al comprador)',
    targetOperation: 'Venta',
    label: 'CAPTACIÓN 2 · 9,5/10 — Venta SIN cobrar al propietario (0 €)',
    score: 9.5,
    rankLabel: 'CAP 2',
    rankReason: 'Muy atractivo para particulares que quieren vender sin pagar comisión.',
    build: ({ firstName, ownerFirstName, neighborhood, street, city, price }) => {
      const zone = street ? `${neighborhood} (${street})` : `${neighborhood}, ${city}`;
      const greeting = ownerFirstName
        ? `Hola ${ownerFirstName}, buenas.`
        : 'Hola, buenas.';
      const priceTxt = price > 0 ? ` (${price.toLocaleString('es-ES')} €)` : '';
      return `${greeting} Soy ${firstName}, asesor de captación inmobiliaria. Acabo de revisar tu inmueble en venta en ${zone}${priceTxt} y encaja con compradores que están buscando por la zona.\n\nPodemos ayudarte a gestionarlo y presentarte compradores cualificados *sin cobrar comisión al propietario (0 € para ti)*: los honorarios los asume la parte compradora en caso de operación cerrada.\n\n¿Me autorizarías a moverlo en nuestra cartera y coordinar una llamada breve o visita para explicártelo? ¡Gracias!`;
    },
  },
  {
    id: 'captacion-alquiler-habitaciones',
    category: 'alquiler-habitaciones',
    shortTag: 'Piso → Habitaciones',
    feeSummary: 'Propuesta de gestión por habitaciones (menor riesgo que piso entero)',
    targetOperation: 'Alquiler',
    label: 'CAPTACIÓN 3 · 9,4/10 — Proponer alquiler por habitaciones (alternativa al piso completo)',
    score: 9.4,
    rankLabel: 'CAP 3',
    rankReason: 'Argumentario potente para propietarios preocupados por impagos o inquiokupación.',
    build: ({ firstName, ownerFirstName, neighborhood, street, city, price }) => {
      const zone = street ? `${neighborhood} (${street})` : `${neighborhood}, ${city}`;
      const greeting = ownerFirstName
        ? `Hola ${ownerFirstName}, ¿qué tal?`
        : 'Hola, ¿qué tal?';
      const priceTxt = price > 0 ? ` (${price.toLocaleString('es-ES')} €/mes)` : '';
      return `${greeting} Soy ${firstName}, del equipo de captación y gestión inmobiliaria. He visto tu vivienda en alquiler en ${zone}${priceTxt} y quería plantearte una alternativa que está dando muy buenos resultados a propietarios particulares.\n\nMuchos dueños dudan hoy al alquilar el piso completo a un único inquilino: si deja de pagar y se queda en la vivienda, un procedimiento de desalojo puede alargarse entre 1 y 3 años con recursos y apelaciones, paralizando toda la renta. En cambio, *alquilar por habitaciones* suele ofrecer un mayor control al no ceder el uso y disfrute íntegro del piso a una sola unidad familiar y, si surge cualquier problema, la salida suele ser más ágil porque cada persona guarda sus cosas personales en una sola habitación (cabe en uno o dos viajes en coche, sin grandes mudanzas).\n\nAdemás, normalmente puedes obtener una rentabilidad igual o superior. Si te interesa, te explico sin compromiso cómo lo gestionaríamos y te envío propuesta. ¿Cuándo te viene bien hablar 5 minutos? ¡Gracias!`;
    },
  },
  {
    id: 'captacion-alquiler-1-mensualidad',
    category: 'alquiler-comision',
    shortTag: 'Alquiler · 1 mensualidad',
    feeSummary: 'Honorarios propietario: equivalente a 1 mensualidad (gestión integral)',
    targetOperation: 'Alquiler',
    label: 'CAPTACIÓN 4 · 9,1/10 — Alquiler COBRANDO al propietario (1 mensualidad)',
    score: 9.1,
    rankLabel: 'CAP 4',
    rankReason: 'Propuesta profesional con comisión clara de 1 mensualidad solo al cerrar.',
    build: ({ firstName, ownerFirstName, neighborhood, street, city, price }) => {
      const zone = street ? `${neighborhood} (${street})` : `${neighborhood}, ${city}`;
      const greeting = ownerFirstName
        ? `Hola ${ownerFirstName}, ¿qué tal?`
        : 'Hola, ¿qué tal?';
      const monthly = price > 0 ? ` (${price.toLocaleString('es-ES')} €)` : '';
      return `${greeting} Soy ${firstName}, captador inmobiliario. He visto tu inmueble en alquiler en ${zone} y me gustaría ofrecerte nuestra gestión profesional para encontrar inquilino solvente cuanto antes.\n\nTrabajamos con autorización de gestión y *solo a éxito*: nuestros honorarios de gestión para la propiedad son el equivalente a *una mensualidad de renta${monthly}* al firmar el contrato (más el servicio a la parte inquilina según condiciones). Incluye filtrado previo de solvencia, agenda de visitas, negociación y acompañamiento en la firma.\n\n¿Te encajaría que te envíe la hoja de encargo sin compromiso para empezar? ¡Un saludo!`;
    },
  },
  {
    id: 'captacion-venta-3-por-ciento',
    category: 'venta-comision',
    shortTag: 'Venta · 3% propietario',
    feeSummary: 'Honorarios propietario: 3% sobre precio final de venta',
    targetOperation: 'Venta',
    label: 'CAPTACIÓN 5 · 9,0/10 — Venta COBRANDO al propietario (3%)',
    score: 9.0,
    rankLabel: 'CAP 5',
    rankReason: 'Encargo profesional de compraventa con comisión clara del 3% solo al vender.',
    build: ({ firstName, ownerFirstName, neighborhood, street, city, price }) => {
      const zone = street ? `${neighborhood} (${street})` : `${neighborhood}, ${city}`;
      const greeting = ownerFirstName
        ? `Hola ${ownerFirstName}, buenas.`
        : 'Hola, buenas.';
      const priceTxt = price > 0 ? ` (${price.toLocaleString('es-ES')} €)` : '';
      const estFee =
        price > 0 ? ` (aprox. ${Math.round(price * 0.03).toLocaleString('es-ES')} €)` : '';
      return `${greeting} Soy ${firstName}, captador inmobiliario. He visto tu propiedad en venta en ${zone}${priceTxt} y contamos con cartera de compradores interesados en tu zona.\n\nOfrecemos gestión integral de venta mediante autorización (publicación profesional, filtro financiero de compradores, visitas guiadas, negociación y coordinación hasta notaría) con honorarios de *un 3% sobre el precio de venta*${estFee}, pagaderos *únicamente si se cierra la operación*, pudiendo además cobrar gestión de búsqueda al comprador cuando proceda.\n\n¿Te vendría bien comentar los detalles y ver si colaboramos en la venta? ¡Gracias de antemano!`;
    },
  },
];

export function getCaptacionTemplatesForOperation(
  operation?: 'Alquiler' | 'Venta'
): ReadonlyArray<CaptacionTemplate> {
  if (operation === 'Venta') {
    return [
      ...CAPTACION_TEMPLATES.filter((t) => t.targetOperation === 'Venta'),
      ...CAPTACION_TEMPLATES.filter((t) => t.targetOperation !== 'Venta'),
    ];
  }
  return [
    ...CAPTACION_TEMPLATES.filter((t) => t.targetOperation === 'Alquiler'),
    ...CAPTACION_TEMPLATES.filter((t) => t.targetOperation !== 'Alquiler'),
  ];
}

export function buildTopRankedIcebreakerPreviews(input: {
  userDisplayName?: string | null;
  ownerRawName?: string | null;
  neighborhood?: string | null;
  street?: string | null;
  city: string;
  price: number;
  limit?: number;
}): RankedMessagePreview[] {
  const firstName = extractFirstName(input.userDisplayName) || 'tu nombre';
  const ownerFirstName = extractOwnerFirstName(input.ownerRawName);
  const neighborhood = input.neighborhood || input.city;
  const limit = Math.max(1, input.limit ?? 3);

  return ICEBREAKER_TEMPLATES.filter((t) => t.score !== null)
    .slice(0, limit)
    .map((t, idx) => ({
      id: t.id,
      rankLabel: t.rankLabel || `#${idx + 1}`,
      scoreLabel: `${t.score!.toFixed(1).replace('.', ',')}/10`,
      shortReason: t.rankReason,
      text: t.build({
        firstName,
        ownerFirstName,
        neighborhood,
        street: input.street || undefined,
        city: input.city,
        price: input.price,
      }),
    }));
}

export function buildTopRankedCaptacionPreviews(input: {
  userDisplayName?: string | null;
  ownerRawName?: string | null;
  neighborhood?: string | null;
  street?: string | null;
  city: string;
  price: number;
  operation?: 'Alquiler' | 'Venta';
  limit?: number;
}): RankedMessagePreview[] {
  const firstName = extractFirstName(input.userDisplayName) || 'tu nombre';
  const ownerFirstName = extractOwnerFirstName(input.ownerRawName);
  const neighborhood = input.neighborhood || input.city;
  const limit = Math.max(1, input.limit ?? 3);
  const ordered = getCaptacionTemplatesForOperation(input.operation);

  return ordered.slice(0, limit).map((t) => ({
    id: t.id,
    rankLabel: t.shortTag,
    scoreLabel: `${t.score!.toFixed(1).replace('.', ',')}/10`,
    shortReason: t.feeSummary,
    text: t.build({
      firstName,
      ownerFirstName,
      neighborhood,
      street: input.street || undefined,
      city: input.city,
      price: input.price,
    }),
  }));
}
