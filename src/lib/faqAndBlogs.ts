export type FaqBlockId = 'vivienda-habitual' | 'habitacion' | 'compra';

export interface FaqItem {
  number: number;
  id: string;
  blockId: FaqBlockId;
  sectionCode: string;
  sectionTitle: string;
  question: string;
  answer: string;
  bullets?: string[];
  orderedSteps?: string[];
  keywords: string[];
}

export interface FaqBlockMeta {
  id: FaqBlockId;
  label: string;
  shortLabel: string;
  subtitle: string;
  legalBasis: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  activeBtn: string;
}

export interface RealEstateBlog {
  id: string;
  name: string;
  shortName: string;
  url: string;
  displayUrl: string;
  summary: string;
  highlights: string[];
  tags: string[];
  badge: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  btnClass: string;
}

export const FAQ_LEGAL_NOTE =
  'Nota legal general: Toda la información está basada en la normativa estatal vigente en España —Ley de Arrendamientos Urbanos [LAU], Código Civil y Ley de Vivienda— y tiene carácter orientativo. Determinadas comunidades autónomas y municipios tienen regulaciones específicas en materia de fianzas, zonas tensionadas o impuestos.';

export const FAQ_BLOCKS: ReadonlyArray<FaqBlockMeta> = [
  {
    id: 'vivienda-habitual',
    label: 'Bloque 1: Alquiler de vivienda habitual',
    shortLabel: '1. Vivienda habitual',
    subtitle: 'Inquilino de piso completo',
    legalBasis: 'LAU y Ley de Vivienda',
    accentBg: 'bg-[#eff6ff]',
    accentText: 'text-[#1e40af]',
    accentBorder: 'border-[#bfdbfe]',
    activeBtn: 'bg-[#0073b7] text-white border-[#0073b7]',
  },
  {
    id: 'habitacion',
    label: 'Bloque 2: Alquiler de habitación',
    shortLabel: '2. Habitación',
    subtitle: 'Inquilino en piso compartido',
    legalBasis: 'Código Civil (arts. 1542 y ss.)',
    accentBg: 'bg-[#fffbeb]',
    accentText: 'text-[#92400e]',
    accentBorder: 'border-[#fde68a]',
    activeBtn: 'bg-[#b45309] text-white border-[#b45309]',
  },
  {
    id: 'compra',
    label: 'Bloque 3: Compra de propiedad',
    shortLabel: '3. Compra',
    subtitle: 'Particularmente o con agencia',
    legalBasis: 'Código Civil y Ley Hipotecaria',
    accentBg: 'bg-[#ecfdf5]',
    accentText: 'text-[#065f46]',
    accentBorder: 'border-[#a7f3d0]',
    activeBtn: 'bg-[#0b7a4b] text-white border-[#0b7a4b]',
  },
];

export const FAQ_ITEMS: ReadonlyArray<FaqItem> = [
  // BLOQUE 1: ALQUILER DE VIVIENDA HABITUAL (1–20)
  {
    number: 1,
    id: 'faq-1',
    blockId: 'vivienda-habitual',
    sectionCode: '1.1',
    sectionTitle: 'Antes de firmar y pago de reservas',
    question: '¿Es legal que me pidan dinero por reservar un piso antes de firmar el contrato?',
    answer:
      'Sí, siempre que se formalice por escrito mediante un documento de reserva o señal. En él debe constar el importe entregado, los datos de ambas partes, la dirección exacta de la vivienda, el precio final del alquiler, la fecha máxima para firmar el contrato definitivo y qué ocurre si una de las partes se echa atrás (si es culpa del propietario o no se aprueba la operación, deben devolverte el dinero íntegro). Nunca entregues efectivo sin recibo firmado.',
    keywords: ['reserva', 'señal', 'dinero', 'efectivo', 'recibo', 'antes de firmar'],
  },
  {
    number: 2,
    id: 'faq-2',
    blockId: 'vivienda-habitual',
    sectionCode: '1.1',
    sectionTitle: 'Antes de firmar y pago de reservas',
    question: '¿Cómo sé si el piso es real y no una estafa?',
    answer:
      'Antes de transferir un solo euro, comprueba tres cosas: visita la vivienda físicamente, verifica la identidad (DNI/NIE) de quien dice ser el propietario (o el mandato de representación si es una agencia) y solicita una Nota Simple en el Registro de la Propiedad. La Nota Simple confirma quién es el titular real y si existen embargos o limitaciones.',
    keywords: ['estafa', 'nota simple', 'registro', 'dni', 'nie', 'titular', 'embargo'],
  },
  {
    number: 3,
    id: 'faq-3',
    blockId: 'vivienda-habitual',
    sectionCode: '1.1',
    sectionTitle: 'Antes de firmar y pago de reservas',
    question: '¿Quién tiene que pagar los honorarios de la agencia inmobiliaria?',
    answer:
      'En el alquiler de vivienda habitual, la Ley de Vivienda establece que los gastos de gestión inmobiliaria y de formalización del contrato corren siempre a cargo del arrendador (propietario), independientemente de si es persona física o empresa. No pueden cobrarte comisiones encubiertas como "asesoramiento" o "gestión de contrato" por un piso de vivienda habitual.',
    keywords: ['honorarios', 'agencia', 'comision', 'inmobiliaria', 'ley de vivienda', 'arrendador'],
  },
  {
    number: 4,
    id: 'faq-4',
    blockId: 'vivienda-habitual',
    sectionCode: '1.1',
    sectionTitle: 'Antes de firmar y pago de reservas',
    question: '¿Qué documentación me pueden pedir para aprobar el alquiler?',
    answer:
      'Para evaluar tu solvencia (o contratar un seguro de impago), es habitual que pidan DNI/NIE, contrato de trabajo indefinido o vida laboral, las 2 o 3 últimas nóminas y, en ocasiones, la última declaración de la renta (IRPF). Si eres autónomo, suelen solicitar los últimos pagos trimestrales de IVA/IRPF y el recibo de autónomos.',
    keywords: ['documentacion', 'solvencia', 'nomina', 'irpf', 'autonomo', 'vida laboral', 'impago'],
  },
  {
    number: 5,
    id: 'faq-5',
    blockId: 'vivienda-habitual',
    sectionCode: '1.2',
    sectionTitle: 'Fianza, garantías y firma del contrato',
    question: '¿Cuánto me pueden pedir de fianza legal?',
    answer:
      'Según el artículo 36 de la LAU, en alquiler de vivienda habitual la fianza obligatoria en metálico es exactamente 1 mensualidad de renta. El propietario tiene la obligación legal de depositarla en el organismo correspondiente de su comunidad autónoma (por ejemplo, el IVIMA en Madrid o la GVA/PROP en la Comunitat Valenciana) y debe entregarte copia del resguardo si se lo solicitas.',
    keywords: ['fianza', 'lau', 'articulo 36', 'mensualidad', 'ivima', 'gva', 'prop', 'deposito'],
  },
  {
    number: 6,
    id: 'faq-6',
    blockId: 'vivienda-habitual',
    sectionCode: '1.2',
    sectionTitle: 'Fianza, garantías y firma del contrato',
    question: '¿Cuántas mensualidades me pueden pedir como garantía adicional?',
    answer:
      'Además de la fianza legal de 1 mes, el casero puede exigir garantías adicionales (depósito complementario o aval bancario). En contratos de vivienda habitual, la suma de las garantías adicionales no puede superar las 2 mensualidades de renta (es decir, en total como máximo 1 mes de fianza + 2 meses de garantía adicional = 3 meses). Excepción: en contratos de larga duración superior a 5 años (o 7 si es empresa) pueden pactarse garantías mayores.',
    keywords: ['garantia adicional', 'aval', 'deposito', 'fianza', 'mensualidades', '3 meses'],
  },
  {
    number: 7,
    id: 'faq-7',
    blockId: 'vivienda-habitual',
    sectionCode: '1.2',
    sectionTitle: 'Fianza, garantías y firma del contrato',
    question: '¿Cuál es la duración mínima de un contrato de vivienda habitual?',
    answer:
      'La duración se pacta libremente, pero la ley protege al inquilino: si el plazo pactado es inferior a 5 años (si el casero es persona física) o 7 años (si el casero es empresa o sociedad), el contrato se prorroga automáticamente cada año hasta alcanzar esos 5 o 7 años. Solo el inquilino puede decidir no renovar avisando con 30 días de antelación antes de cada anualidad.',
    keywords: ['duracion', '5 años', '7 años', 'prorroga', 'renovar', 'preaviso'],
  },
  {
    number: 8,
    id: 'faq-8',
    blockId: 'vivienda-habitual',
    sectionCode: '1.2',
    sectionTitle: 'Fianza, garantías y firma del contrato',
    question: '¿Qué pasa cuando se cumplen los 5 o 7 años?',
    answer:
      'Si ninguna de las dos partes avisa de su intención de no renovar (el propietario debe avisar con 4 meses de antelación y el inquilino con 2 meses), el contrato entra en prórroga tácita por plazos anuales hasta un máximo de 3 años más.',
    keywords: ['prorroga tacita', '5 años', '7 años', '4 meses', '2 meses', '3 años'],
  },
  {
    number: 9,
    id: 'faq-9',
    blockId: 'vivienda-habitual',
    sectionCode: '1.2',
    sectionTitle: 'Fianza, garantías y firma del contrato',
    question: '¿Puedo irme del piso antes de que acabe el contrato sin pagar multa?',
    answer:
      'Sí, el artículo 11 de la LAU permite al inquilino desistir del contrato una vez transcurridos 6 meses desde la firma, siempre que avise al propietario con al menos 30 días de antelación (de forma fehaciente, idealmente por burofax o correo certificado). El contrato solo puede penalizarte si incluye expresamente una cláusula de indemnización, cuyo máximo legal es de 1 mensualidad de renta por cada año que quede por cumplir (o la parte proporcional por los meses restantes).',
    keywords: ['desistimiento', 'irse antes', '6 meses', 'multa', 'penalizacion', 'burofax', 'indemnizacion'],
  },
  {
    number: 10,
    id: 'faq-10',
    blockId: 'vivienda-habitual',
    sectionCode: '1.2',
    sectionTitle: 'Fianza, garantías y firma del contrato',
    question: '¿Qué ocurre si me voy antes de los 6 meses?',
    answer:
      'Si te marchas antes de cumplir los primeros 6 meses, se considera un incumplimiento de contrato. En ese caso, el propietario puede exigirte el pago de las mensualidades restantes hasta llegar al mes 6, más la indemnización proporcional por desistimiento si estuviera pactada en el contrato.',
    keywords: ['antes de 6 meses', 'incumplimiento', 'indemnizacion', 'salida', 'penalizacion'],
  },
  {
    number: 11,
    id: 'faq-11',
    blockId: 'vivienda-habitual',
    sectionCode: '1.3',
    sectionTitle: 'Dinero durante el contrato: renta, gastos y suministros',
    question: '¿Cuánto y cómo me pueden subir el alquiler cada año?',
    answer:
      'Solo pueden actualizarte la renta si así figura expresamente en el contrato y únicamente al cumplirse cada anualidad (nunca a mitad de año). La subida se calcula aplicando el Índice de Referencia de Arrendamientos de Vivienda (IRAV) u otro índice oficial vigente en España, y el propietario debe notificarte la actualización por escrito con un mes de antelación.',
    keywords: ['subida', 'actualizar renta', 'irav', 'anualidad', 'indice', 'notificacion'],
  },
  {
    number: 12,
    id: 'faq-12',
    blockId: 'vivienda-habitual',
    sectionCode: '1.3',
    sectionTitle: 'Dinero durante el contrato: renta, gastos y suministros',
    question: '¿Quién paga la comunidad, el IBI y la tasa de basuras?',
    answer:
      'Por defecto, los gastos generales de comunidad y el IBI (Impuesto sobre Bienes Inmuebles) los paga el propietario. Solo tendría que pagarlos el inquilino si se pacta expresamente en el contrato especificando el importe anual de dichos gastos en la fecha de la firma. La tasa de basuras también debe figurar expresamente si se repercute al inquilino.',
    keywords: ['comunidad', 'ibi', 'basuras', 'gastos', 'impuestos', 'repercutir'],
  },
  {
    number: 13,
    id: 'faq-13',
    blockId: 'vivienda-habitual',
    sectionCode: '1.3',
    sectionTitle: 'Dinero durante el contrato: renta, gastos y suministros',
    question: '¿Conviene poner los suministros (luz, agua, gas, internet) a mi nombre?',
    answer:
      'Sí, es lo más recomendable. Al hacer el cambio de titularidad puedes elegir la tarifa que más te interese, domiciliar tus facturas, evitar malentendidos con el propietario por impagos y garantizar que no te corten el suministro sin aviso. El día de la entrada haz una foto a los contadores con fecha visible.',
    keywords: ['suministros', 'luz', 'agua', 'gas', 'internet', 'titularidad', 'contadores'],
  },
  {
    number: 14,
    id: 'faq-14',
    blockId: 'vivienda-habitual',
    sectionCode: '1.4',
    sectionTitle: 'Convivencia, reparaciones, reformas y salida',
    question: '¿Se pueden tener mascotas en un piso de alquiler?',
    answer:
      'La LAU no prohíbe ni permite las mascotas por defecto. Rige la libertad de pacto: si el contrato tiene una cláusula que prohíbe expresamente tener animales, no puedes tenerlos; si el contrato no menciona nada sobre mascotas, sí están permitidas, siempre que no causen daños ni molestias a los vecinos.',
    keywords: ['mascotas', 'animales', 'perro', 'gato', 'clausula', 'convivencia'],
  },
  {
    number: 15,
    id: 'faq-15',
    blockId: 'vivienda-habitual',
    sectionCode: '1.4',
    sectionTitle: 'Convivencia, reparaciones, reformas y salida',
    question: '¿Quién paga una avería (caldera, lavadora, grifo, persiana)?',
    answer: 'El artículo 21 de la LAU marca una división clara:',
    bullets: [
      'Propietario: Todas las reparaciones necesarias para conservar la vivienda en condiciones de habitabilidad (rotura de caldera, humedades estructurales, avería eléctrica general, sustitución de un electrodoméstico que ha muerto por antigüedad).',
      'Inquilino: Las pequeñas reparaciones derivadas del desgaste por uso ordinario (cambiar una bombilla, una goma de grifo, una correa de persiana) y cualquier daño causado por un mal uso o negligencia propia.',
    ],
    keywords: ['averia', 'reparaciones', 'caldera', 'lavadora', 'grifo', 'persiana', 'articulo 21'],
  },
  {
    number: 16,
    id: 'faq-16',
    blockId: 'vivienda-habitual',
    sectionCode: '1.4',
    sectionTitle: 'Convivencia, reparaciones, reformas y salida',
    question: '¿Puede el propietario entrar en el piso sin mi permiso?',
    answer:
      'Rotundamente no. Una vez alquilada la vivienda, constituye tu domicilio y está protegida por la inviolabilidad del domicilio (artículo 18.2 de la Constitución Española). Ni siquiera para enseñar el piso a futuros compradores o inquilinos puede entrar sin tu consentimiento expreso; si lo hace sin permiso, estaría cometiendo un delito de allanamiento de morada.',
    keywords: ['entrar', 'permiso', 'inviolabilidad', 'domicilio', 'allanamiento', 'constitucion'],
  },
  {
    number: 17,
    id: 'faq-17',
    blockId: 'vivienda-habitual',
    sectionCode: '1.4',
    sectionTitle: 'Convivencia, reparaciones, reformas y salida',
    question: '¿Puedo empadronarme en el piso de alquiler?',
    answer:
      'Sí. Es un derecho y una obligación para quien reside habitualmente en un municipio. Solo necesitas el contrato de alquiler en vigor y tu documento de identidad (en algunos ayuntamientos piden un recibo de suministro o autorización del propietario si el contrato es muy reciente).',
    keywords: ['empadronamiento', 'padron', 'empadronarme', 'ayuntamiento', 'contrato'],
  },
  {
    number: 18,
    id: 'faq-18',
    blockId: 'vivienda-habitual',
    sectionCode: '1.4',
    sectionTitle: 'Convivencia, reparaciones, reformas y salida',
    question: '¿Puede el casero echarme porque necesita el piso para él o su hijo?',
    answer:
      'Solo si se cumplen cuatro requisitos simultáneos: que sea persona física (no empresa), que haya transcurrido al menos 1 año de contrato, que esa posibilidad estuviera expresamente escrita en el contrato y que te avise con al menos 2 meses de antelación. Si no lo ocupa en los 3 meses siguientes a tu salida, tienes derecho a volver al piso o a ser indemnizado.',
    keywords: ['echarme', 'necesidad', 'hijo', 'familia', '1 año', '2 meses', 'recuperar vivienda'],
  },
  {
    number: 19,
    id: 'faq-19',
    blockId: 'vivienda-habitual',
    sectionCode: '1.4',
    sectionTitle: 'Convivencia, reparaciones, reformas y salida',
    question: '¿Qué pasa si el propietario vende el piso mientras yo vivo dentro?',
    answer:
      'El nuevo comprador debe respetar tu contrato de alquiler en las mismas condiciones hasta que se cumplan los 5 años (o 7 si el antiguo casero era empresa), salvo que exista una situación excepcional no aplicable a la mayoría de viviendas habituales.',
    keywords: ['vende el piso', 'venta', 'comprador', 'respetar contrato', '5 años', '7 años'],
  },
  {
    number: 20,
    id: 'faq-20',
    blockId: 'vivienda-habitual',
    sectionCode: '1.4',
    sectionTitle: 'Convivencia, reparaciones, reformas y salida',
    question: '¿Cuándo tienen que devolverme la fianza al terminar el contrato?',
    answer:
      'Una vez que entregas las llaves y firmas el documento de finalización de contrato y revisión del piso, el propietario dispone de 30 días para devolverte la fianza. Si se retrasa sin justificación, la deuda genera el interés legal del dinero. Solo puede descontarte importes si hay deudas pendientes (suministros, rentas) o daños demostrables que no sean el desgaste normal del tiempo.',
    keywords: ['devolucion fianza', '30 dias', 'llaves', 'interes legal', 'descuento', 'daños'],
  },

  // BLOQUE 2: ALQUILER DE HABITACIÓN (21–31)
  {
    number: 21,
    id: 'faq-21',
    blockId: 'habitacion',
    sectionCode: '2.1',
    sectionTitle: 'Marco legal y diferencias clave con un piso completo',
    question: '¿Qué ley regula el alquiler de una habitación?',
    answer:
      'El alquiler de habitación no se rige por la Ley de Arrendamientos Urbanos (LAU), sino por el Código Civil (artículos 1542 y siguientes). Esto significa que no existen los mismos derechos automáticos que en un piso completo y que casi todo depende de lo que quede escrito en el contrato.',
    keywords: ['habitacion', 'codigo civil', 'lau', 'ley', '1542', 'piso compartido'],
  },
  {
    number: 22,
    id: 'faq-22',
    blockId: 'habitacion',
    sectionCode: '2.1',
    sectionTitle: 'Marco legal y diferencias clave con un piso completo',
    question: '¿Tengo derecho automático a quedarme 5 años en una habitación?',
    answer:
      'No. Al regirse por el Código Civil, la duración del contrato es estrictamente la pactada (por ejemplo, 6 meses o 1 año). Cuando finaliza ese plazo, el propietario no está obligado a renovarte el contrato ni a respetar prórrogas automáticas de 5 años.',
    keywords: ['habitacion', '5 años', 'duracion', 'prorroga', 'renovar', 'codigo civil'],
  },
  {
    number: 23,
    id: 'faq-23',
    blockId: 'habitacion',
    sectionCode: '2.1',
    sectionTitle: 'Marco legal y diferencias clave con un piso completo',
    question: '¿Me pueden cobrar honorarios de agencia por alquilar una habitación?',
    answer:
      'Sí. Como la prohibición de cobrar honorarios al inquilino introducida por la Ley de Vivienda solo afecta a los arrendamientos de vivienda habitual sujetos a la LAU, en el alquiler de habitaciones (sujeto al Código Civil) algunas agencias sí cobran gastos de gestión o formalización al inquilino. Deben informarte por adelantado y emitir factura.',
    keywords: ['habitacion', 'honorarios', 'agencia', 'comision', 'factura', 'gastos gestion'],
  },
  {
    number: 24,
    id: 'faq-24',
    blockId: 'habitacion',
    sectionCode: '2.1',
    sectionTitle: 'Marco legal y diferencias clave con un piso completo',
    question: '¿Qué fianza y garantías se suelen pedir en una habitación?',
    answer:
      'Al no estar limitado por la LAU, se pacta libremente entre las partes. Lo habitual en España es pedir 1 mensualidad de fianza (o 1 mes y medio en habitaciones con baño propio o pisos de alto standing). El propietario no tiene obligación legal de depositarla en el organismo autonómico, aunque debe custodiarla y devolverla al finalizar si no hay desperfectos.',
    keywords: ['habitacion', 'fianza', 'garantias', 'mensualidad', 'deposito', 'devolucion'],
  },
  {
    number: 25,
    id: 'faq-25',
    blockId: 'habitacion',
    sectionCode: '2.2',
    sectionTitle: 'Convivencia, normas y derechos en la habitación',
    question: '¿Puedo empadronarme si alquilo solo una habitación?',
    answer:
      'Sí. El padrón municipal acredita dónde vives realmente. Para empadronarte necesitas presentar tu contrato de alquiler de habitación y tu documento de identidad (en algunos ayuntamientos solicitan también la firma o autorización de un titular del piso o del propietario).',
    keywords: ['habitacion', 'empadronamiento', 'padron', 'ayuntamiento', 'autorizacion'],
  },
  {
    number: 26,
    id: 'faq-26',
    blockId: 'habitacion',
    sectionCode: '2.2',
    sectionTitle: 'Convivencia, normas y derechos en la habitación',
    question: '¿Pueden prohibirme llevar visitas o que mi pareja se quede a dormir?',
    answer:
      'Como el alquiler de habitación implica compartir zonas comunes (salón, cocina, baños), el contrato sí puede incluir normas de convivencia que limiten las pernoctaciones continuadas o el número de invitados por motivos de convivencia y consumo de suministros. Lo que no pueden prohibirte arbitrariamente es el uso normal y privado de tu propia habitación.',
    keywords: ['visitas', 'pareja', 'dormir', 'invitados', 'normas convivencia', 'habitacion'],
  },
  {
    number: 27,
    id: 'faq-27',
    blockId: 'habitacion',
    sectionCode: '2.2',
    sectionTitle: 'Convivencia, normas y derechos en la habitación',
    question: '¿Tengo derecho a poner cerradura en la puerta de mi habitación?',
    answer:
      'Solo si el contrato lo permite o el propietario te autoriza expresamente. Muchos contratos de alquiler de habitación ya entregan la habitación con llave propia. Si instalas un bombín sin permiso, el propietario puede descontarte la reparación de la puerta al irte.',
    keywords: ['cerradura', 'llave', 'bombin', 'puerta', 'habitacion', 'permiso'],
  },
  {
    number: 28,
    id: 'faq-28',
    blockId: 'habitacion',
    sectionCode: '2.2',
    sectionTitle: 'Convivencia, normas y derechos en la habitación',
    question: '¿Puede el propietario entrar en mi habitación sin avisar?',
    answer:
      'No. Aunque compartas el resto del piso con otras personas, tu habitación es tu espacio privado y goza de inviolabilidad. El propietario puede acceder a las zonas comunes (con preaviso si es para mostrar habitaciones vacías o hacer mantenimiento), pero nunca entrar en tu cuarto sin tu consentimiento.',
    keywords: ['entrar', 'habitacion', 'privacidad', 'inviolabilidad', 'preaviso', 'permiso'],
  },
  {
    number: 29,
    id: 'faq-29',
    blockId: 'habitacion',
    sectionCode: '2.2',
    sectionTitle: 'Convivencia, normas y derechos en la habitación',
    question: '¿Cómo se pagan los gastos de luz, agua, gas e internet en una habitación?',
    answer: 'Existen dos modalidades:',
    bullets: [
      'Gastos incluidos en el precio: Pagas una cuota fija mensual. Conviene comprobar si hay un "tope" de consumo (por ejemplo, hasta 50 €/mes por persona) para evitar sorpresas.',
      'Gastos aparte a prorratear: Se divide el importe de cada factura entre el número de inquilinos o habitaciones ocupadas. Tienes derecho a pedir copia de la factura original antes de pagarla.',
    ],
    keywords: ['gastos', 'suministros', 'incluidos', 'prorratear', 'tope', 'facturas', 'luz', 'agua'],
  },
  {
    number: 30,
    id: 'faq-30',
    blockId: 'habitacion',
    sectionCode: '2.2',
    sectionTitle: 'Convivencia, normas y derechos en la habitación',
    question: '¿Qué pasa si uno de mis compañeros de piso deja de pagar su habitación?',
    answer: 'Depende del tipo de contrato:',
    bullets: [
      'Contrato individual por habitación (lo más seguro): Tú solo respondes de tu renta y tu parte. Si un compañero no paga o se marcha, no te afecta económicamente.',
      'Contrato solidario (todos firman el alquiler del piso completo): Si un compañero deja de pagar, el propietario puede exigirle la deuda a cualquiera de los demás inquilinos firmantes.',
    ],
    keywords: ['compañeros', 'impago', 'contrato individual', 'contrato solidario', 'deuda'],
  },
  {
    number: 31,
    id: 'faq-31',
    blockId: 'habitacion',
    sectionCode: '2.2',
    sectionTitle: 'Convivencia, normas y derechos en la habitación',
    question: '¿Qué debe incluir obligatoriamente un buen contrato de habitación?',
    answer:
      'Identificación de ambas partes, qué habitación exacta se alquila (con número o descripción y si tiene baño privado), qué zonas comunes tienes derecho a usar, precio, forma de pago de suministros, duración, preaviso para irte antes de tiempo (lo normal son 30 días), normas de limpieza/ruidos/visitas y un inventario del mobiliario del cuarto.',
    keywords: ['contrato habitacion', 'clausulas', 'inventario', 'zonas comunes', 'preaviso', 'normas'],
  },

  // BLOQUE 3: COMPRA DE PROPIEDAD (32–44)
  {
    number: 32,
    id: 'faq-32',
    blockId: 'compra',
    sectionCode: '3.1',
    sectionTitle: 'Antes de comprar: comprobaciones legales y económicas',
    question: '¿Cuánto dinero ahorrado necesito realmente para comprar una casa en España?',
    answer:
      'No basta con el precio del piso. Por regla general necesitas tener ahorrado alrededor de un 30% del precio de compra:',
    bullets: [
      '20% de entrada, ya que la mayoría de los bancos financian hasta el 80% del menor valor entre el precio de compraventa y el valor de tasación.',
      '10% - 12% para gastos e impuestos (impuesto de compraventa, notaría, registro y gestoría).',
    ],
    keywords: ['ahorro', 'entrada', '30%', '20%', 'hipoteca', 'gastos compra', 'comprar casa'],
  },
  {
    number: 33,
    id: 'faq-33',
    blockId: 'compra',
    sectionCode: '3.1',
    sectionTitle: 'Antes de comprar: comprobaciones legales y económicas',
    question: '¿Qué impuestos se pagan al comprar una vivienda?',
    answer: 'El impuesto principal depende de si la vivienda es de segunda mano o de obra nueva:',
    bullets: [
      'Vivienda de segunda mano: Se paga el Impuesto de Transmisiones Patrimoniales (ITP). Su porcentaje depende de cada comunidad autónoma (suele oscilar entre el 6% y el 10% sobre el precio o el valor de referencia de Catastro, el que sea mayor, con tipos reducidos para jóvenes o familias numerosas).',
      'Vivienda de obra nueva: Se paga IVA (el 10% con carácter general, o el 4% en vivienda de protección oficial especial) más el impuesto de Actos Jurídicos Documentados (AJD) (entre el 0,5% y el 1,5% según comunidad).',
    ],
    keywords: ['impuestos', 'itp', 'iva', 'ajd', 'segunda mano', 'obra nueva', 'comprar'],
  },
  {
    number: 34,
    id: 'faq-34',
    blockId: 'compra',
    sectionCode: '3.1',
    sectionTitle: 'Antes de comprar: comprobaciones legales y económicas',
    question: '¿Qué documentos debo pedir antes de dar una señal por una casa?',
    answer: 'Exige siempre:',
    bullets: [
      'Nota Simple actualizada del Registro de la Propiedad (para ver titulares, metros registrados, hipotecas, embargos o servidumbres).',
      'Recibo del último IBI (y confirmar que está al corriente de pago).',
      'Certificado de estar al corriente con la comunidad de propietarios (para asegurarte de que no hay deudas ni derramas aprobadas pendientes).',
      'Certificado de Eficiencia Energética (CEE) en vigor.',
      'Cédula de habitabilidad o licencia de primera ocupación (obligatoria en varias comunidades).',
      'Informe de la ITE / IEE (Inspección Técnica de Edificios) si el edificio tiene antigüedad.',
    ],
    keywords: ['documentos', 'nota simple', 'ibi', 'cee', 'cedula habitabilidad', 'ite', 'derramas'],
  },
  {
    number: 35,
    id: 'faq-35',
    blockId: 'compra',
    sectionCode: '3.1',
    sectionTitle: 'Antes de comprar: comprobaciones legales y económicas',
    question: '¿Qué diferencia hay entre comprar a un particular o a través de una agencia?',
    answer: 'Cada opción tiene sus ventajas y responsabilidades:',
    bullets: [
      'Con agencia: Te ahorra tiempo de búsqueda y filtro, gestiona la negociación entre partes, suele revisar la documentación básica y coordina arras y notaría. Comprueba siempre desde el principio quién paga los honorarios de la agencia (en muchas zonas de España los paga el vendedor, pero en otras el comprador también asume una comisión de entre el 3% y el 5% más IVA).',
      'Directamente a particular: No hay honorarios de intermediación, lo que puede abaratar el coste final, pero toda la carga de verificación legal, redacción de contratos y negociación recae sobre ti (por lo que es muy recomendable contratar un abogado inmobiliario o un asesor independiente para revisar el contrato de arras).',
    ],
    keywords: ['particular', 'agencia', 'honorarios', 'comision', 'abogado', 'intermediacion'],
  },
  {
    number: 36,
    id: 'faq-36',
    blockId: 'compra',
    sectionCode: '3.2',
    sectionTitle: 'El contrato de arras y la hipoteca',
    question: '¿Qué son las arras y por qué son tan importantes?',
    answer:
      'Es el contrato privado en el que comprador y vendedor se comprometen a cerrar la compraventa en un plazo determinado (normalmente entre 60 y 90 días), entregando una señal habitual del 10% del precio. En España el formato más habitual son las arras penitenciales (art. 1454 del Código Civil): si tú te echas atrás sin causa pactada, pierdes la señal; si se echa atrás el vendedor, debe devolverte el doble de la cantidad entregada.',
    keywords: ['arras', 'penitenciales', '1454', 'señal', '10%', 'doble', 'codigo civil'],
  },
  {
    number: 37,
    id: 'faq-37',
    blockId: 'compra',
    sectionCode: '3.2',
    sectionTitle: 'El contrato de arras y la hipoteca',
    question: '¿Qué pasa si firmo arras y luego el banco no me concede la hipoteca?',
    answer:
      'Si no se incluye una cláusula específica, pierdes el 10% de la señal. Para protegerte, incluye siempre en el contrato de arras una cláusula suspensiva de financiación: si uno o dos bancos te deniegan la hipoteca por escrito dentro del plazo acordado, el contrato se resuelve y el vendedor debe devolverte tu dinero íntegro.',
    keywords: ['arras', 'hipoteca', 'denegacion', 'clausula suspensiva', 'financiacion', 'banco'],
  },
  {
    number: 38,
    id: 'faq-38',
    blockId: 'compra',
    sectionCode: '3.2',
    sectionTitle: 'El contrato de arras y la hipoteca',
    question: '¿Cuánto tiempo dura una tasación bancaria y qué pasa si sale más baja que el precio de compra?',
    answer:
      'Una tasación oficial tiene una validez de 6 meses. Si compras por 200.000 € pero la tasación sale en 180.000 €, el banco suele prestarte el 80% de 180.000 € (144.000 €) y no de 200.000 €, lo que te obligaría a aportar 16.000 € extra de tus ahorros para cubrir la diferencia.',
    keywords: ['tasacion', '6 meses', 'baja', '80%', 'hipoteca', 'banco', 'diferencia'],
  },
  {
    number: 39,
    id: 'faq-39',
    blockId: 'compra',
    sectionCode: '3.2',
    sectionTitle: 'El contrato de arras y la hipoteca',
    question: '¿Qué gastos de la hipoteca paga el banco y cuáles el comprador?',
    answer:
      'Según la Ley de Contratos de Crédito Inmobiliario (Ley Hipotecaria), el banco paga la notaría de la hipoteca, la gestoría, el registro de la hipoteca y el impuesto AJD. El comprador solo paga la tasación de la vivienda y su copia de la escritura (más los gastos propios de la escritura de compraventa).',
    keywords: ['gastos hipoteca', 'ley hipotecaria', 'banco', 'notaria', 'gestoria', 'ajd', 'tasacion'],
  },
  {
    number: 40,
    id: 'faq-40',
    blockId: 'compra',
    sectionCode: '3.3',
    sectionTitle: 'La firma ante notario y después de comprar',
    question: '¿Tengo derecho a elegir notario?',
    answer:
      'Sí. Aunque el vendedor o el banco te propongan una notaría de su confianza, la ley establece que quien paga la mayor parte de los aranceles notariales de la compraventa —es decir, el comprador— tiene derecho a elegir libremente al notario.',
    keywords: ['notario', 'elegir', 'aranceles', 'firma', 'escritura', 'comprador'],
  },
  {
    number: 41,
    id: 'faq-41',
    blockId: 'compra',
    sectionCode: '3.3',
    sectionTitle: 'La firma ante notario y después de comprar',
    question: '¿Qué ocurre si el día de la firma el piso tiene una hipoteca del vendedor?',
    answer:
      'No hay ningún problema siempre que esté previsto. El mismo día de la firma ante notario se hace una cancelación simultánea: parte del dinero que tú entregas (mediante cheque bancario o transferencia) va directamente al banco del vendedor para saldar su hipoteca y dejar la vivienda libre de cargas.',
    keywords: ['hipoteca vendedor', 'cancelacion simultanea', 'cargas', 'cheque', 'notario'],
  },
  {
    number: 42,
    id: 'faq-42',
    blockId: 'compra',
    sectionCode: '3.3',
    sectionTitle: 'La firma ante notario y después de comprar',
    question: '¿Qué es el "valor de referencia de Catastro" y cómo afecta a mis impuestos?',
    answer:
      'Es el valor mínimo que Hacienda asigna a una vivienda para calcular el ITP (o el AJD). Si compras una casa por 150.000 € pero su valor de referencia es de 170.000 €, Hacienda te obligará a pagar el ITP sobre los 170.000 €, no sobre lo que realmente pagaste. Conviene consultarlo antes de hacer la oferta en la sede electrónica del Catastro.',
    keywords: ['valor de referencia', 'catastro', 'hacienda', 'itp', 'ajd', 'impuestos'],
  },
  {
    number: 43,
    id: 'faq-43',
    blockId: 'compra',
    sectionCode: '3.3',
    sectionTitle: 'La firma ante notario y después de comprar',
    question: '¿Qué trámites hay que hacer nada más salir de la notaría?',
    answer: 'Tras firmar la escritura de compraventa, sigue estos 5 pasos:',
    orderedSteps: [
      'Liquidar el ITP (o IVA/AJD) ante tu comunidad autónoma (plazo habitual: 30 días hábiles desde la firma).',
      'Inscribir la escritura en el Registro de la Propiedad (habitualmente lo gestiona la gestoría del banco o la que contrates).',
      'Cambiar la titularidad de los suministros (luz, agua, gas).',
      'Avisar al administrador de la finca para darte de alta como nuevo propietario y domiciliar las cuotas de comunidad.',
      'Comprobar que se ha actualizado el Catastro a tu nombre para futuros recibos del IBI.',
    ],
    keywords: ['tramites', 'notaria', 'itp', 'registro', 'suministros', 'administrador', 'catastro', 'ibi'],
  },
  {
    number: 44,
    id: 'faq-44',
    blockId: 'compra',
    sectionCode: '3.3',
    sectionTitle: 'La firma ante notario y después de comprar',
    question: '¿Qué ocurre si descubro vicios ocultos (humedades graves, tuberías rotas, defectos estructurales) después de comprar?',
    answer:
      'En vivienda de segunda mano tienes un plazo de 6 meses desde la entrega de llaves para reclamar al vendedor por vicios ocultos (defectos graves que ya existían antes de la venta, no estaban a la vista en las visitas y hacen la vivienda impropia o disminuyen notablemente su uso). Si se demuestran mediante informe pericial, puedes exigir una rebaja del precio o la rescisión del contrato con indemnización.',
    keywords: ['vicios ocultos', 'humedades', 'tuberias', '6 meses', 'pericial', 'reclamar', 'segunda mano'],
  },
];

export const REAL_ESTATE_BLOGS: ReadonlyArray<RealEstateBlog> = [
  {
    id: 'idealista-news',
    name: 'Idealista News',
    shortName: 'Idealista News',
    url: 'https://www.idealista.com/news/',
    displayUrl: 'idealista.com/news',
    badge: 'Guía práctica líder',
    summary:
      'Es probablemente el blog inmobiliario más completo de España para dudas prácticas. Tiene guías muy específicas como su listado de "24 preguntas que debes hacer antes de alquilar un piso", donde responden paso a paso sobre fianzas, garantías adicionales, suministros, mascotas, reparaciones (según la LAU), duración de contratos y gastos de comunidad o IBI.',
    highlights: [
      'Guía paso a paso: «24 preguntas que debes hacer antes de alquilar un piso»',
      'Fianzas, garantías adicionales, mascotas, suministros y reparaciones (LAU)',
      'Actualidad normativa sobre duración de contratos, comunidad e IBI',
    ],
    tags: ['LAU', 'Fianzas', 'Mascotas', 'Suministros', 'IBI'],
    accentBg: 'bg-[#f7fee7]',
    accentText: 'text-[#3f6212]',
    accentBorder: 'border-[#d9f99d]',
    btnClass: 'bg-[#4d7c0f] hover:bg-[#3f6212]',
  },
  {
    id: 'sindicato-inquilinas',
    name: 'Sindicato de Inquilinas',
    shortName: 'Sindicato de Inquilinas',
    url: 'https://www.inquilinato.org/faqs/',
    displayUrl: 'inquilinato.org/faqs',
    badge: 'Defensa del inquilino',
    summary:
      'Cuenta con un apartado de preguntas frecuentes muy ordenado por temas (Contrato de alquiler, Fianzas, garantías y avales, Precio del alquiler, Reformas, arreglos y averías). Está enfocado 100% en las dudas y conflictos más habituales del inquilino (por ejemplo, qué hacer si no le devuelven la fianza o cuánto puede descontar el casero).',
    highlights: [
      'Preguntas frecuentes ordenadas por tema: contrato, fianzas, precio y averías',
      'Enfocado 100 % en conflictos habituales y derechos del inquilino',
      'Qué hacer si no te devuelven la fianza o qué puede descontar el casero',
    ],
    tags: ['Fianzas', 'Conflictos', 'Reformas', 'Avales', 'Derechos'],
    accentBg: 'bg-[#fff1f2]',
    accentText: 'text-[#9f1239]',
    accentBorder: 'border-[#fecdd3]',
    btnClass: 'bg-[#be123c] hover:bg-[#9f1239]',
  },
  {
    id: 'consumo-responde',
    name: 'Consumo Responde',
    shortName: 'Consumo Responde',
    url: 'https://www.consumoresponde.es/',
    displayUrl: 'consumoresponde.es',
    badge: 'Portal oficial',
    summary:
      'Dispone de un índice extenso de preguntas frecuentes oficiales sobre alquiler de vivienda (aunque con algún apunte específico de Andalucía, la mayoría de las respuestas se basan en la normativa estatal general: desistimiento, subrogación por fallecimiento, obras de mejora, actualización de la renta, fianzas, etc.).',
    highlights: [
      'Índice extenso de respuestas oficiales sobre alquiler de vivienda',
      'Basado en normativa estatal: desistimiento, subrogación y obras de mejora',
      'Guías claras sobre actualización de renta y devolución de fianzas',
    ],
    tags: ['Oficial', 'Desistimiento', 'Subrogación', 'Renta', 'Fianzas'],
    accentBg: 'bg-[#eff6ff]',
    accentText: 'text-[#1e40af]',
    accentBorder: 'border-[#bfdbfe]',
    btnClass: 'bg-[#0073b7] hover:bg-[#005a8f]',
  },
  {
    id: 'plan-proteccion-alquiler',
    name: 'Blog de Plan de Protección de Alquiler',
    shortName: 'Plan Protección Alquiler',
    url: 'https://www.plandeprotecciondealquiler.com/',
    displayUrl: 'plandeprotecciondealquiler.com',
    badge: 'Relación inquilino–casero',
    summary:
      'Tiene una sección específica dedicada a "Problemas y preguntas frecuentes" enfocada en el blog del inquilino y la relación con el propietario.',
    highlights: [
      'Sección específica «Problemas y preguntas frecuentes»',
      'Orientado a resolver dudas cotidianas entre inquilino y propietario',
      'Consejos prácticos para prevenir malentendidos durante el contrato',
    ],
    tags: ['Problemas', 'Propietario', 'Inquilino', 'Prevención'],
    accentBg: 'bg-[#fffbeb]',
    accentText: 'text-[#92400e]',
    accentBorder: 'border-[#fde68a]',
    btnClass: 'bg-[#b45309] hover:bg-[#92400e]',
  },
  {
    id: 'alquiler-seguro',
    name: 'Blog de Alquiler Seguro',
    shortName: 'Alquiler Seguro',
    url: 'https://www.alquilerseguro.es/blog/',
    displayUrl: 'alquilerseguro.es/blog',
    badge: 'Gestión e incidencias',
    summary:
      'Además de su apartado de dudas antes de alquilar, tiene artículos muy concretos tipo FAQ sobre titularidad de suministros, gestión de incidencias y dudas frecuentes tanto de inquilinos como de propietarios.',
    highlights: [
      'Artículos tipo FAQ sobre titularidad de suministros y altas',
      'Gestión práctica de incidencias, averías y mantenimiento',
      'Dudas frecuentes explicadas tanto para inquilinos como propietarios',
    ],
    tags: ['Suministros', 'Incidencias', 'Titularidad', 'Propietarios'],
    accentBg: 'bg-[#ecfdf5]',
    accentText: 'text-[#065f46]',
    accentBorder: 'border-[#a7f3d0]',
    btnClass: 'bg-[#0b7a4b] hover:bg-[#065f46]',
  },
];

export function normalizeFaqSearchText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function filterFaqItems(
  blockFilter: 'todos' | FaqBlockId,
  rawQuery: string
): FaqItem[] {
  const query = normalizeFaqSearchText(rawQuery);
  return FAQ_ITEMS.filter((item) => {
    if (blockFilter !== 'todos' && item.blockId !== blockFilter) {
      return false;
    }
    if (!query) return true;
    const block = FAQ_BLOCKS.find((b) => b.id === item.blockId);
    const haystack = normalizeFaqSearchText(
      [
        `#${item.number}`,
        String(item.number),
        item.sectionCode,
        item.sectionTitle,
        block?.label ?? '',
        item.question,
        item.answer,
        ...(item.bullets ?? []),
        ...(item.orderedSteps ?? []),
        ...item.keywords,
      ].join(' ')
    );
    return query.split(' ').every((token) => haystack.includes(token));
  });
}

export function filterRealEstateBlogs(rawQuery: string): RealEstateBlog[] {
  const query = normalizeFaqSearchText(rawQuery);
  if (!query) return [...REAL_ESTATE_BLOGS];
  return REAL_ESTATE_BLOGS.filter((blog) => {
    const haystack = normalizeFaqSearchText(
      [
        blog.name,
        blog.badge,
        blog.summary,
        blog.displayUrl,
        ...blog.highlights,
        ...blog.tags,
      ].join(' ')
    );
    return query.split(' ').every((token) => haystack.includes(token));
  });
}

export function formatFaqCopyText(item: FaqItem): string {
  const lines = [`${item.number}. ${item.question}`, '', item.answer];
  if (item.bullets?.length) {
    lines.push(...item.bullets.map((b) => `• ${b}`));
  }
  if (item.orderedSteps?.length) {
    lines.push(...item.orderedSteps.map((s, idx) => `${idx + 1}. ${s}`));
  }
  return lines.join('\n');
}
