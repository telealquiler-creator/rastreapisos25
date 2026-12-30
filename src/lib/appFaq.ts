import type { AppView } from '../types';

export type AppFaqCategoryId =
  | 'filtros'
  | 'cuenta'
  | 'anuncio'
  | 'perfil-facturas-visitas'
  | 'tienda-contactar'
  | 'solvente-historia'
  | 'recursos'
  | 'listas';

export interface AppFaqCategoryMeta {
  id: AppFaqCategoryId;
  label: string;
  shortLabel: string;
  subtitle: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  activeBtn: string;
  defaultView?: AppView;
}

export interface AppFaqItem {
  number: number;
  id: string;
  categoryId: AppFaqCategoryId;
  question: string;
  answer: string;
  bullets?: string[];
  relatedView?: AppView;
  relatedLabel?: string;
  keywords: string[];
}

export const APP_FAQ_CATEGORIES: ReadonlyArray<AppFaqCategoryMeta> = [
  {
    id: 'filtros',
    label: 'Filtros y buscador',
    shortLabel: 'Filtros',
    subtitle: 'Viviendas, provincia, localidad, mapa, precios, fechas y teléfonos',
    accentBg: 'bg-[#eff6ff]',
    accentText: 'text-[#1e40af]',
    accentBorder: 'border-[#bfdbfe]',
    activeBtn: 'bg-[#0073b7] text-white border-[#0073b7]',
    defaultView: 'buscar',
  },
  {
    id: 'cuenta',
    label: 'Mi cuenta y acceso',
    shortLabel: 'Mi cuenta',
    subtitle: 'Registro, planes Freemium/Premium, idioma, carrito y copias de seguridad',
    accentBg: 'bg-[#f8fafc]',
    accentText: 'text-[#06143d]',
    accentBorder: 'border-[#cbd5e1]',
    activeBtn: 'bg-[#06143d] text-white border-[#06143d]',
    defaultView: 'perfil',
  },
  {
    id: 'anuncio',
    label: 'El anuncio y ¿Cómo es la zona?',
    shortLabel: 'El anuncio',
    subtitle: 'Descripción, mapa cercano, historia de calle, visitas y WhatsApp',
    accentBg: 'bg-[#fff5f3]',
    accentText: 'text-[#c8321e]',
    accentBorder: 'border-[#fecdd3]',
    activeBtn: 'bg-[#ff4d36] text-white border-[#ff4d36]',
    defaultView: 'buscar',
  },
  {
    id: 'perfil-facturas-visitas',
    label: 'Perfil, Facturas y Visitas',
    shortLabel: 'Perfil / Facturas / Visitas',
    subtitle: 'Datos personales, facturación e IVA y agenda de visitas',
    accentBg: 'bg-[#eef2ff]',
    accentText: 'text-[#3730a3]',
    accentBorder: 'border-[#c7d2fe]',
    activeBtn: 'bg-[#3730a3] text-white border-[#3730a3]',
    defaultView: 'perfil',
  },
  {
    id: 'tienda-contactar',
    label: 'Tienda a la carta y Contactar',
    shortLabel: 'Tienda y Contactar',
    subtitle: 'Pases por días, desbloqueo suelto, packs verificados y soporte directo',
    accentBg: 'bg-[#fffbeb]',
    accentText: 'text-[#92400e]',
    accentBorder: 'border-[#fde68a]',
    activeBtn: 'bg-[#b45309] text-white border-[#b45309]',
    defaultView: 'tienda',
  },
  {
    id: 'solvente-historia',
    label: 'Solvente e Historia de…',
    shortLabel: 'Solvente e Historia',
    subtitle: 'Certificado de solvencia (A+ a G) y fichas históricas por zona',
    accentBg: 'bg-[#ecfdf5]',
    accentText: 'text-[#065f46]',
    accentBorder: 'border-[#a7f3d0]',
    activeBtn: 'bg-[#0b7a4b] text-white border-[#0b7a4b]',
    defaultView: 'certificado',
  },
  {
    id: 'recursos',
    label: 'Guías y recursos inmobiliarios',
    shortLabel: 'Guías y blogs',
    subtitle: 'FAQ inmobiliaria, blogs de portales, asesoría jurídica (IA) y Guías Premium',
    accentBg: 'bg-[#f5f3ff]',
    accentText: 'text-[#5b21b6]',
    accentBorder: 'border-[#ddd6fe]',
    activeBtn: 'bg-[#6d28d9] text-white border-[#6d28d9]',
    defaultView: 'faq',
  },
  {
    id: 'listas',
    label: 'Mis listas de seguimiento',
    shortLabel: 'Mis listas',
    subtitle: 'Favoritos, Contactados, No contesta, Descartados, No disponibles, Me rechaza y Alquilados',
    accentBg: 'bg-[#f0fdf4]',
    accentText: 'text-[#166534]',
    accentBorder: 'border-[#bbf7d0]',
    activeBtn: 'bg-[#15803d] text-white border-[#15803d]',
    defaultView: 'favoritos',
  },
];

export const APP_FAQ_ITEMS: ReadonlyArray<AppFaqItem> = [
  // === 1. FILTROS Y BUSCADOR (5) ===
  {
    number: 1,
    id: 'app-faq-1',
    categoryId: 'filtros',
    question: '¿Cómo funciona el filtro «Viviendas (todas)»?',
    answer:
      'Cuando marcas «Viviendas (todas)» se seleccionan de golpe los 9 tipos residenciales: Habitación, Piso, Apartamento, Estudio, Ático, Dúplex, Casa / Chalet, Casa adosada y Casa de campo. Si luego desmarcas uno concreto, la opción general se desmarca sola pero el resto siguen activos para que ajustes tu búsqueda sin empezar de cero.',
    relatedView: 'buscar',
    relatedLabel: 'Ir al buscador',
    keywords: ['viviendas', 'filtros', 'habitacion', 'piso', 'apartamento', 'estudio', 'atico', 'duplex', 'chalet'],
  },
  {
    number: 2,
    id: 'app-faq-2',
    categoryId: 'filtros',
    question: '¿Puedo combinar provincia, localidad, barrio, precio y fecha de publicación?',
    answer:
      'Sí. Puedes seleccionar varias localidades y barrios a la vez, acotar el precio mínimo y máximo y filtrar por rango de fecha de publicación. Cuando termines de elegir criterios, pulsa «APLICAR FILTROS» para actualizar el listado y el mapa al mismo tiempo.',
    relatedView: 'buscar',
    relatedLabel: 'Probar filtros',
    keywords: ['provincia', 'localidad', 'barrio', 'precio', 'fecha', 'aplicar filtros'],
  },
  {
    number: 3,
    id: 'app-faq-3',
    categoryId: 'filtros',
    question: '¿Cómo busco un anuncio concreto por referencia o por teléfono?',
    answer:
      'En el panel lateral de filtros tienes campos específicos para buscar por número de referencia de RastreaPisos o por teléfono del anunciante. También puedes pedirle al buscador rápido que filtre por particulares repetidos o anuncios únicos.',
    relatedView: 'buscar',
    relatedLabel: 'Buscar por referencia',
    keywords: ['referencia', 'telefono', 'repetidos', 'unicos', 'particular'],
  },
  {
    number: 4,
    id: 'app-faq-4',
    categoryId: 'filtros',
    question: '¿Puedo ocultar automáticamente los anuncios ya contactados, descartados o que no contestan?',
    answer:
      'Sí. En la parte inferior de los filtros dispones de casillas para ocultar los anuncios que hayas marcado en Contactados, No contesta, Descartados, No disponibles o Me rechaza. Así solo ves oportunidades frescas en cada sesión.',
    relatedView: 'buscar',
    relatedLabel: 'Ir a filtros',
    keywords: ['ocultar', 'contactados', 'descartados', 'no contesta', 'no disponibles', 'me rechaza'],
  },
  {
    number: 5,
    id: 'app-faq-5',
    categoryId: 'filtros',
    question: '¿Cómo alterno entre la vista de listado y el mapa interactivo?',
    answer:
      'Encima del catálogo tienes el selector para pasar de la lista de tarjetas al mapa interactivo de la zona. Al aplicar filtros, los marcadores del mapa también se actualizan para mostrarte solo los inmuebles que encajan contigo.',
    relatedView: 'buscar',
    relatedLabel: 'Abrir buscador',
    keywords: ['mapa', 'listado', 'vista', 'marcadores', 'ordenar'],
  },

  // === 2. MI CUENTA Y ACCESO (4) ===
  {
    number: 6,
    id: 'app-faq-6',
    categoryId: 'cuenta',
    question: '¿Qué diferencia hay entre una cuenta Freemium y una cuenta Premium?',
    answer:
      'Con la cuenta Freemium puedes explorar anuncios, filtrar, ver la zona y guardar tus listas de seguimiento. Con Premium (o con pases de días de la Tienda a la carta) accedes sin límites a los datos completos de contacto, WhatsApp directo, pruebas de verificación y herramientas avanzadas.',
    relatedView: 'tienda',
    relatedLabel: 'Ver planes y pases',
    keywords: ['freemium', 'premium', 'plan', 'contacto', 'telefono', 'whatsapp'],
  },
  {
    number: 7,
    id: 'app-faq-7',
    categoryId: 'cuenta',
    question: '¿Dónde veo los días de disfrute que me quedan de mi plan?',
    answer:
      'En la franja superior de la cabecera (y en versión móvil debajo de la barra principal) se muestra la cuenta atrás actualizada de los días o el tiempo exacto que te quedan de disfrute Premium.',
    relatedView: 'perfil',
    relatedLabel: 'Ir a Perfil',
    keywords: ['dias', 'cuenta atras', 'cabecera', 'disfrute', 'caduca', 'premium'],
  },
  {
    number: 8,
    id: 'app-faq-8',
    categoryId: 'cuenta',
    question: '¿Cómo guardo una copia de seguridad de mis listas y notas?',
    answer:
      'Dentro de Mi cuenta → Perfil puedes conectar tu cuenta de Google Drive para guardar y restaurar copias de seguridad de tus favoritos, estados de contacto, notas y filtros favoritos cuando quieras.',
    relatedView: 'perfil',
    relatedLabel: 'Ir a Perfil',
    keywords: ['copia de seguridad', 'backup', 'google drive', 'guardar', 'restaurar'],
  },
  {
    number: 9,
    id: 'app-faq-9',
    categoryId: 'cuenta',
    question: '¿Para qué sirve el botón «Ver recorrido completo» y el selector de idioma?',
    answer:
      '«Ver recorrido completo» lanza una visita guiada paso a paso por toda la página para que no te pierdas ninguna función. A la derecha del menú «Mi cuenta» tienes el selector de idioma para cambiar la interfaz al idioma que te resulte más cómodo.',
    relatedView: 'buscar',
    relatedLabel: 'Volver al inicio',
    keywords: ['recorrido', 'tour', 'ayuda', 'idioma', 'bandera', 'carrito'],
  },

  // === 3. EL ANUNCIO Y ¿CÓMO ES LA ZONA? (5) ===
  {
    number: 10,
    id: 'app-faq-10',
    categoryId: 'anuncio',
    question: '¿Qué puedo hacer dentro de cada tarjeta de anuncio?',
    answer:
      'Cada tarjeta agrupa todo lo necesario para decidir rápido sin salir de la página:',
    bullets: [
      'Ver Descripción: abre el texto completo del anuncio original.',
      '¿Cómo es la zona?: abre la ficha de la calle, barrio, localidad y provincia con mapa en directo y actividades de Valencia.',
      'Agendar visita: añade la visita con fecha y hora a tu calendario de Visitas.',
      'CONTACTAR y CHATEAR: accede al teléfono o abre un mensaje listo para enviar por WhatsApp.',
      'Casillas rápidas: marca al momento Favorito, Contactado, No contesta, Descartado, No disponible, Me rechaza o Alquilado.',
    ],
    relatedView: 'buscar',
    relatedLabel: 'Ver anuncios',
    keywords: ['anuncio', 'tarjeta', 'descripcion', 'agendar', 'contactar', 'chatear', 'whatsapp'],
  },
  {
    number: 11,
    id: 'app-faq-11',
    categoryId: 'anuncio',
    question: '¿Qué incluye el botón «¿Cómo es la zona?» en un anuncio?',
    answer:
      'Abre una ficha en tres pestañas: «Calle e historia» (con resumen rápido de paradas de bus, tranvía, metro, parques, salud y centros comerciales a 1 km), «Mapa y cerca» (mapa interactivo con 12 categorías y enlaces directos a Google Maps) y «Qué hacer en Valencia» (Fallas, fiestas, conciertos, playas, gastronomía y ocio).',
    relatedView: 'buscar',
    relatedLabel: 'Explorar en un anuncio',
    keywords: ['como es la zona', 'calle', 'historia', 'mapa', 'bus', 'metro', 'tranvia', 'parques', 'fallas'],
  },
  {
    number: 12,
    id: 'app-faq-12',
    categoryId: 'anuncio',
    question: '¿Qué significan las capturas o el sello de «Verificado» en algunos anuncios?',
    answer:
      'Indican que el equipo de verificadores de RastreaPisos ha comprobado el anuncio real dejando constancia de fecha/hora, estado de publicación, si es particular y si responde por WhatsApp. Las pruebas detalladas están visibles para cuentas con acceso Premium o tras desbloquear ese anuncio.',
    relatedView: 'buscar',
    relatedLabel: 'Ver catálogo',
    keywords: ['verificado', 'capturas', 'prueba', 'particular', 'real'],
  },
  {
    number: 13,
    id: 'app-faq-13',
    categoryId: 'anuncio',
    question: '¿Cómo funciona «CHATEAR» por WhatsApp desde un anuncio?',
    answer:
      'Cuando tienes acceso al contacto, «CHATEAR» te ofrece plantillas de mensaje listas para personalizar y copiar o abrir directamente en WhatsApp. Además, guarda el historial del mensaje enviado en tu seguimiento del anuncio.',
    relatedView: 'contactados',
    relatedLabel: 'Ir a Contactados',
    keywords: ['whatsapp', 'chatear', 'plantillas', 'mensaje', 'enviar'],
  },
  {
    number: 14,
    id: 'app-faq-14',
    categoryId: 'anuncio',
    question: '¿De verdad todos los anuncios son de particulares?',
    answer:
      'El catálogo de RastreaPisos está enfocado en localizar anuncios publicados por particulares para ahorrar honorarios de intermediación. Si detectas una agencia encubierta o un anuncio retirado, puedes marcarlo en «Me rechaza», «Descartados» o «No disponibles» y avisarnos desde «Contactar».',
    relatedView: 'contactar',
    relatedLabel: 'Avisar a soporte',
    keywords: ['particulares', 'agencia', 'inmobiliaria', 'comision', 'retirado'],
  },

  // === 4. PERFIL, FACTURAS Y VISITAS (3) ===
  {
    number: 15,
    id: 'app-faq-15',
    categoryId: 'perfil-facturas-visitas',
    question: '¿Qué datos puedo configurar en «Perfil»?',
    answer:
      'En Mi cuenta → Perfil puedes actualizar tu nombre visible, teléfono, provincia preferida, datos fiscales (DNI/NIF y dirección de facturación para tus facturas) y gestionar tus copias de seguridad en Google Drive.',
    relatedView: 'perfil',
    relatedLabel: 'Ir a Perfil',
    keywords: ['perfil', 'datos', 'dni', 'nif', 'direccion', 'facturacion', 'telefono'],
  },
  {
    number: 16,
    id: 'app-faq-16',
    categoryId: 'perfil-facturas-visitas',
    question: '¿Dónde veo, pago o descargo mis «Facturas»?',
    answer:
      'En Mi cuenta → Facturas aparecen todas tus facturas pagadas y pendientes, con base imponible, IVA, fecha y método de pago. Desde ahí puedes abrir la vista imprimible o en PDF y completar pagos pendientes (incluidos pagos diferidos si aplica).',
    relatedView: 'facturas',
    relatedLabel: 'Ir a Facturas',
    keywords: ['facturas', 'pdf', 'iva', 'pagar', 'pendiente', 'descargar', 'recibo'],
  },
  {
    number: 17,
    id: 'app-faq-17',
    categoryId: 'perfil-facturas-visitas',
    question: '¿Cómo funciona el calendario de «Visitas»?',
    answer:
      'Cada vez que pulsas «Agendar visita» en un anuncio (o creas una visita manual en Mi cuenta → Visitas), queda guardada con dirección, teléfono, fecha, hora, duración, estado (Pendiente, Confirmada, Realizada o Cancelada) y notas para que no se te pase ninguna cita.',
    relatedView: 'visitas',
    relatedLabel: 'Ir a Visitas',
    keywords: ['visitas', 'calendario', 'agenda', 'cita', 'agendar', 'hora', 'notas'],
  },

  // === 5. TIENDA A LA CARTA Y CONTACTAR (3) ===
  {
    number: 18,
    id: 'app-faq-18',
    categoryId: 'tienda-contactar',
    question: '¿Qué puedo comprar en la «Tienda a la carta»?',
    answer:
      'En la Tienda virtual eliges exactamente lo que necesitas sin atarte a cuotas largas:',
    bullets: [
      'Desbloqueo suelto de 1 anuncio concreto para ver su teléfono y pruebas.',
      'Pases temporales de acceso total (1, 7, 15, 30 o 60 días).',
      'Packs de anuncios verificados listos para contactar.',
      'Servicios de gestión de visitas y packs combinados con solvencia.',
    ],
    relatedView: 'tienda',
    relatedLabel: 'Ir a Tienda a la carta',
    keywords: ['tienda', 'carta', 'pase', '1 dia', '7 dias', '30 dias', 'pack', 'carrito', 'comprar'],
  },
  {
    number: 19,
    id: 'app-faq-19',
    categoryId: 'tienda-contactar',
    question: '¿Cómo funciona el «Carrito» de la cabecera?',
    answer:
      'Al añadir cualquier pase, anuncio suelto o servicio en la Tienda, se acumula en el botón «Carrito» de la cabecera. Desde el panel lateral puedes revisar cantidades, quitar artículos y pasar a confirmar el pedido con emisión automática de tu factura.',
    relatedView: 'tienda',
    relatedLabel: 'Abrir Tienda',
    keywords: ['carrito', 'pedido', 'checkout', 'pagar', 'factura', 'articulos'],
  },
  {
    number: 20,
    id: 'app-faq-20',
    categoryId: 'tienda-contactar',
    question: '¿Cuándo debo usar la sección «Contactar»?',
    answer:
      'Usa Mi cuenta → Contactar cuando necesites ayuda directa del equipo de RastreaPisos: incidencias con tu cuenta, dudas sobre pagos o facturas, reportar un anuncio erróneo o solicitar soporte personalizado.',
    relatedView: 'contactar',
    relatedLabel: 'Ir a Contactar',
    keywords: ['contactar', 'soporte', 'ayuda', 'email', 'incidencia', 'equipo', 'consulta'],
  },

  // === 6. SOLVENTE E HISTORIA DE… (2) ===
  {
    number: 21,
    id: 'app-faq-21',
    categoryId: 'solvente-historia',
    question: '¿Para qué sirve la sección «Solvente» (Certificado de Inquilino Solvente)?',
    answer:
      'Te permite generar una declaración jurada y una nota de solvencia orientativa (de A+ a G) basada en tu perfil laboral e ingresos. Es una carta de presentación muy útil para destacar frente al propietario cuando visitas un piso o una habitación muy demandada.',
    relatedView: 'certificado',
    relatedLabel: 'Ir a Solvente',
    keywords: ['solvente', 'certificado', 'inquilino', 'declaracion jurada', 'nota', 'a+', 'ingresos'],
  },
  {
    number: 22,
    id: 'app-faq-22',
    categoryId: 'solvente-historia',
    question: '¿Qué información encuentro en «Historia de…»?',
    answer:
      'Un buscador cultural y práctico de provincias, localidades, distritos y barrios (con fichas detalladas de València y sus 10 barrios principales con foto propia, origen del nombre, población, ambiente tranquilo/animado, ocio y transporte), pensado para elegir zona con criterio incluso si vienes de fuera de España.',
    relatedView: 'historia',
    relatedLabel: 'Ir a Historia de…',
    keywords: ['historia', 'barrio', 'distrito', 'localidad', 'provincia', 'valencia', 'russafa', 'benimaclet'],
  },

  // === 7. GUÍAS Y RECURSOS INMOBILIARIOS (4) ===
  {
    number: 23,
    id: 'app-faq-23',
    categoryId: 'recursos',
    question: '¿En qué se diferencia «Preguntas frecuentes» de «Preguntas frecuentes inmobiliarias»?',
    answer:
      'Esta sección («Preguntas frecuentes», en Mi cuenta) resuelve dudas sobre cómo usar la página RastreaPisos: filtros, listas, tienda, facturas y botones. En cambio, «Preguntas frecuentes inmobiliarias» (en Guías y recursos) contiene 44 respuestas legales sobre alquiler de piso completo, alquiler de habitación y compra en España (LAU, fianzas, arras, hipotecas e impuestos).',
    relatedView: 'faq',
    relatedLabel: 'Ir a Preguntas frecuentes inmobiliarias',
    keywords: ['inmobiliarias', 'diferencia', 'lau', 'fianza', 'arras', '44'],
  },
  {
    number: 24,
    id: 'app-faq-24',
    categoryId: 'recursos',
    question: '¿Qué encuentro en «Blogs inmobiliarios»?',
    answer:
      'Encontrarás 17 bloques organizados en tres grupos: guías de alquiler y derechos del inquilino (5), blogs oficiales de portales como Fotocasa, pisos.com, yaencontre y habitaclia (4), y bloques específicos con checklist por tipo de comprador: viviendas, garajes, terrenos, edificios, hoteles, casas, casas de campo y chalets (8).',
    relatedView: 'blogs',
    relatedLabel: 'Ir a Blogs inmobiliarios',
    keywords: ['blogs', 'fotocasa', 'pisos.com', 'yaencontre', 'habitaclia', 'garajes', 'terrenos', 'hoteles', 'chalets'],
  },
  {
    number: 25,
    id: 'app-faq-25',
    categoryId: 'recursos',
    question: '¿Para qué sirve «Asesoría jurídica (IA)»?',
    answer:
      'Reúne accesos directos a recursos externos independientes de orientación legal inmobiliaria para que puedas contrastar dudas complejas sobre cláusulas, contratos o conflictos antes de acudir a un abogado colegiado.',
    relatedView: 'asesoria-ia',
    relatedLabel: 'Ir a Asesoría jurídica (IA)',
    keywords: ['asesoria', 'juridica', 'ia', 'abogado', 'legal', 'contrato'],
  },
  {
    number: 26,
    id: 'app-faq-26',
    categoryId: 'recursos',
    question: '¿Qué contienen las «Guías Premium» (55 guías)?',
    answer:
      'Una biblioteca completa con 55 guías prácticas ordenadas por tipo de inmueble y operación (alquiler, compra, venta y revisión documental), con listas de comprobación y consejos para negociar con seguridad.',
    relatedView: 'guias',
    relatedLabel: 'Ir a Guías Premium',
    keywords: ['guias', 'premium', '55', 'biblioteca', 'checklist', 'negociar'],
  },

  // === 8. MIS LISTAS DE SEGUIMIENTO (7 — una por cada lista exacta) ===
  {
    number: 27,
    id: 'app-faq-27',
    categoryId: 'listas',
    question: '¿Para qué sirve la lista «Favoritos»?',
    answer:
      'Guarda los anuncios que más te gustan para compararlos con calma o volver a verlos en un clic sin perderlos entre cientos de resultados. También puedes activar el filtro «Solo favoritos» en el buscador.',
    relatedView: 'favoritos',
    relatedLabel: 'Ir a Favoritos',
    keywords: ['favoritos', 'guardar', 'comparar', 'corazon'],
  },
  {
    number: 28,
    id: 'app-faq-28',
    categoryId: 'listas',
    question: '¿Cuándo se guarda un anuncio en «Contactados»?',
    answer:
      'Cuando marcas la casilla «Ya he contactado» en la tarjeta del anuncio (o confirmas un contacto), pasa a tu lista de Contactados junto con la fecha y hora exacta y las notas o mensajes de WhatsApp que hayas guardado.',
    relatedView: 'contactados',
    relatedLabel: 'Ir a Contactados',
    keywords: ['contactados', 'ya he contactado', 'fecha', 'seguimiento', 'notas'],
  },
  {
    number: 29,
    id: 'app-faq-29',
    categoryId: 'listas',
    question: '¿Para qué sirve «No contesta»?',
    answer:
      'Úsala cuando has llamado o escrito al propietario y aún no responde. Te permite agrupar todos los pendientes para hacer una segunda ronda más tarde u ocultarlos temporalmente del buscador.',
    relatedView: 'no-contesta',
    relatedLabel: 'Ir a No contesta',
    keywords: ['no contesta', 'sin respuesta', 'reintentar', 'llamada'],
  },
  {
    number: 30,
    id: 'app-faq-30',
    categoryId: 'listas',
    question: '¿Qué va en «Descartados» y puedo recuperar un anuncio?',
    answer:
      'En Descartados guardas los pisos o habitaciones que no te interesan (por zona, planta, luz o precio) para limpiar tus resultados. Nunca se borran definitivamente: puedes entrar en Mis listas → Descartados y desmarcar la casilla en cualquier momento.',
    relatedView: 'descartados',
    relatedLabel: 'Ir a Descartados',
    keywords: ['descartados', 'recuperar', 'limpiar', 'quitar'],
  },
  {
    number: 31,
    id: 'app-faq-31',
    categoryId: 'listas',
    question: '¿Qué diferencia hay entre «No disponibles» y «Alquilados»?',
    answer:
      '«No disponibles» sirve para anuncios que están retirados, pausados o temporalmente fuera de mercado; «Alquilados» sirve para confirmar que esa vivienda ya se ha alquilado. Ambas listas evitan que pierdas tiempo volviendo a llamar al mismo anuncio.',
    relatedView: 'no-disponibles',
    relatedLabel: 'Ir a No disponibles',
    keywords: ['no disponibles', 'retirados', 'pausados', 'diferencia'],
  },
  {
    number: 32,
    id: 'app-faq-32',
    categoryId: 'listas',
    question: '¿Cuándo debo marcar «Me rechaza»?',
    answer:
      'Úsala si el propietario no acepta tu perfil (por ejemplo, mascotas, duración del contrato, número de personas o tipo de nómina). Así no vuelves a escribirle por error y llevas un control real de tus contactos.',
    relatedView: 'me-rechaza',
    relatedLabel: 'Ir a Me rechaza',
    keywords: ['me rechaza', 'rechazo', 'mascotas', 'perfil', 'descartar'],
  },
  {
    number: 33,
    id: 'app-faq-33',
    categoryId: 'listas',
    question: '¿Cómo funciona la lista «Alquilados»?',
    answer:
      'Cuando confirmas que un piso o habitación ya se ha alquilado (o cierras tú el alquiler), márcalo en «Alquilado» para mantenerlo registrado en Mis listas → Alquilados y fuera de la búsqueda activa.',
    relatedView: 'alquilados',
    relatedLabel: 'Ir a Alquilados',
    keywords: ['alquilados', 'alquilado', 'cerrado', 'ocupado'],
  },
];

function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function filterAppFaqItems(
  categoryFilter: 'todas' | AppFaqCategoryId,
  rawQuery: string
): AppFaqItem[] {
  const q = normalizeSearch(rawQuery);
  return APP_FAQ_ITEMS.filter((item) => {
    if (categoryFilter !== 'todas' && item.categoryId !== categoryFilter) {
      return false;
    }
    if (!q) return true;
    const cat = APP_FAQ_CATEGORIES.find((c) => c.id === item.categoryId);
    const haystack = normalizeSearch(
      [
        item.question,
        item.answer,
        ...(item.bullets ?? []),
        ...item.keywords,
        cat?.label ?? '',
        cat?.subtitle ?? '',
      ].join(' ')
    );
    return haystack.includes(q);
  });
}

export function formatAppFaqCopyText(item: AppFaqItem): string {
  const lines = [`${item.number}. ${item.question}`, '', item.answer];
  if (item.bullets && item.bullets.length > 0) {
    lines.push(...item.bullets.map((b) => `• ${b}`));
  }
  lines.push('', 'Fuente: RastreaPisos · Preguntas frecuentes');
  return lines.join('\n');
}
