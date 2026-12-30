export type GuideOperationFilter = 'todas' | 'alquiler' | 'compra' | 'venta';

export type GuideCategoryId =
  | 'alquiler_habitacion'
  | 'alquiler_vivienda'
  | 'alquiler_chalet_casa'
  | 'compra_piso'
  | 'compra_chalet_rustico'
  | 'compra_casa_usada'
  | 'venta_vivienda'
  | 'garaje_parking'
  | 'terreno_parcela'
  | 'local_nave_oficina'
  | 'trastero';

export type GuidePillarId =
  | 'seguridad'
  | 'documentacion'
  | 'busqueda'
  | 'errores'
  | 'presupuesto';

export type GuideAccent = 'amber' | 'blue' | 'emerald' | 'coral' | 'violet';

export interface GuideCategoryMeta {
  id: GuideCategoryId;
  label: string;
  shortLabel: string;
  operation: Exclude<GuideOperationFilter, 'todas'> | 'mixta';
  operationLabel: string;
  summary: string;
  accent: GuideAccent;
  keywords: string[];
}

export interface PropertyGuideSection {
  title: string;
  bullets: string[];
}

export interface PropertyGuideChecklistItem {
  id: string;
  label: string;
  hint?: string;
}

export interface PropertyGuideScript {
  title: string;
  text: string;
}

export interface PropertyGuideItem {
  id: string;
  categoryId: GuideCategoryId;
  categoryLabel: string;
  categoryShortLabel: string;
  operation: Exclude<GuideOperationFilter, 'todas'> | 'mixta';
  operationLabel: string;
  pillar: GuidePillarId;
  pillarLabel: string;
  accent: GuideAccent;
  title: string;
  shortTitle: string;
  subtitle: string;
  readingTime: string;
  goldenRule: string;
  keywords: string[];
  sections: PropertyGuideSection[];
  checklist: PropertyGuideChecklistItem[];
  script: PropertyGuideScript;
}

const PILLAR_META: Record<
  GuidePillarId,
  { label: string; accent: GuideAccent }
> = {
  seguridad: { label: 'Seguridad y antiestafa', accent: 'amber' },
  documentacion: { label: 'Documentación y contrato', accent: 'blue' },
  busqueda: { label: 'Cómo acertar y negociar', accent: 'emerald' },
  errores: { label: 'Errores y señales de alerta', accent: 'coral' },
  presupuesto: { label: 'Presupuesto, gastos y números', accent: 'violet' },
};

export const GUIDE_CATEGORIES: ReadonlyArray<GuideCategoryMeta> = [
  {
    id: 'alquiler_habitacion',
    label: 'Alquiler de habitación',
    shortLabel: 'Habitación (alquiler)',
    operation: 'alquiler',
    operationLabel: 'Alquiler',
    summary: 'Pisos compartidos, estancias temporales, convivencia, fianza y contrato de habitación.',
    accent: 'emerald',
    keywords: ['habitacion', 'piso compartido', 'cuarto', 'compartir', 'room', 'estudiante', 'temporal', 'alquiler'],
  },
  {
    id: 'alquiler_vivienda',
    label: 'Alquiler de vivienda urbana',
    shortLabel: 'Piso / Estudio (alquiler)',
    operation: 'alquiler',
    operationLabel: 'Alquiler',
    summary: 'Pisos, apartamentos, estudios, áticos y dúplex bajo la LAU y seguros de impago.',
    accent: 'blue',
    keywords: ['piso', 'apartamento', 'estudio', 'atico', 'duplex', 'vivienda', 'urbana', 'lau', 'alquiler', 'alquilar'],
  },
  {
    id: 'alquiler_chalet_casa',
    label: 'Alquiler de chalet o casa',
    shortLabel: 'Chalet / Casa (alquiler)',
    operation: 'alquiler',
    operationLabel: 'Alquiler',
    summary: 'Casas adosadas, pareadas e independientes con jardín, piscina, calefacción y suministros propios.',
    accent: 'emerald',
    keywords: ['chalet', 'chale', 'casa', 'adosado', 'pareado', 'jardin', 'piscina', 'independiente', 'alquiler', 'alquilar'],
  },
  {
    id: 'compra_piso',
    label: 'Compra de piso o vivienda urbana',
    shortLabel: 'Piso urbano (compra)',
    operation: 'compra',
    operationLabel: 'Compra',
    summary: 'Nota simple, cargas, comunidad, ITE, arras penitenciales, ITP e hipoteca en ciudad.',
    accent: 'blue',
    keywords: ['compra', 'comprar', 'piso', 'apartamento', 'estudio', 'atico', 'duplex', 'urbano', 'vivienda', 'hipoteca', 'itp'],
  },
  {
    id: 'compra_chalet_rustico',
    label: 'Compra de chalet o casa rústica',
    shortLabel: 'Chalet / Rústico (compra)',
    operation: 'compra',
    operationLabel: 'Compra',
    summary: 'Urbanismo, fuera de ordenación, suelo rústico, pozo, fosa séptica, lindes y licencias.',
    accent: 'amber',
    keywords: ['compra', 'comprar', 'chalet', 'chale', 'rustico', 'rustica', 'campo', 'casa de campo', 'finca', 'parcela', 'piscina', 'urbano', 'independiente'],
  },
  {
    id: 'compra_casa_usada',
    label: 'Compra de casa usada o a reformar',
    shortLabel: 'Casa usada / reforma',
    operation: 'compra',
    operationLabel: 'Compra',
    summary: 'Vicios ocultos, humedades, electricidad, cubierta, presupuestos de reforma y negociación.',
    accent: 'coral',
    keywords: ['compra', 'comprar', 'casa usada', 'segunda mano', 'reformar', 'reforma', 'antigua', 'pueblo', 'vicios ocultos', 'humedades'],
  },
  {
    id: 'venta_vivienda',
    label: 'Venta de piso, casa o chalet',
    shortLabel: 'Vender vivienda / chalet',
    operation: 'venta',
    operationLabel: 'Venta',
    summary: 'Cómo fijar precio, preparar papeles obligatorios, filtrar compradores, arras, IRPF y plusvalía.',
    accent: 'violet',
    keywords: ['venta', 'vender', 'piso', 'casa', 'chalet', 'chale', 'vivienda', 'plusvalia', 'irpf', 'arras', 'particular'],
  },
  {
    id: 'garaje_parking',
    label: 'Garaje o plaza de parking',
    shortLabel: 'Garaje / Parking',
    operation: 'mixta',
    operationLabel: 'Compra / Alquiler',
    summary: 'Concesión vs propiedad, medidas reales, rampas, maniobra, cargador eléctrico y gastos.',
    accent: 'blue',
    keywords: ['garaje', 'parking', 'plaza', 'aparcamiento', 'coche', 'moto', 'concesion', 'cargador', 'compra', 'comprar', 'alquiler'],
  },
  {
    id: 'terreno_parcela',
    label: 'Terreno, parcela o solar',
    shortLabel: 'Terreno / Parcela',
    operation: 'compra',
    operationLabel: 'Compra',
    summary: 'Clasificación del suelo, cédula urbanística, topográfico, geotécnico, acometidas y edificabilidad.',
    accent: 'amber',
    keywords: ['terreno', 'parcela', 'solar', 'suelo', 'urbano', 'urbanizable', 'rustico', 'construir', 'edificar', 'finca', 'compra', 'comprar'],
  },
  {
    id: 'local_nave_oficina',
    label: 'Local comercial, nave u oficina',
    shortLabel: 'Local / Nave / Oficina',
    operation: 'mixta',
    operationLabel: 'Compra / Alquiler',
    summary: 'Licencia de actividad, salida de humos, insonorización, IVA vs ITP, potencia y fianza de 2 meses.',
    accent: 'violet',
    keywords: ['local', 'comercial', 'nave', 'industrial', 'oficina', 'despacho', 'negocio', 'actividad', 'humos', 'traspaso', 'compra', 'alquiler'],
  },
  {
    id: 'trastero',
    label: 'Trastero o almacén',
    shortLabel: 'Trastero',
    operation: 'mixta',
    operationLabel: 'Compra / Alquiler',
    summary: 'Escritura independiente vs anejo, humedades, seguridad 24h, seguros y gastos de comunidad.',
    accent: 'emerald',
    keywords: ['trastero', 'almacen', 'guardamuebles', 'bodega', 'compra', 'comprar', 'alquiler', 'alquilar'],
  },
];

interface RawGuideSpec {
  pillar: GuidePillarId;
  shortTitle: string;
  title: string;
  subtitle: string;
  readingTime: string;
  goldenRule: string;
  keywords: string[];
  sections: PropertyGuideSection[];
  checklist: Array<{ label: string; hint?: string }>;
  script: PropertyGuideScript;
}

const RAW_GUIDES_BY_CATEGORY: Record<GuideCategoryId, ReadonlyArray<RawGuideSpec>> = {
  alquiler_habitacion: [
    {
      pillar: 'seguridad',
      shortTitle: 'Evitar estafas',
      title: 'Cómo alquilar una habitación sin estafas ni señales falsas',
      subtitle: 'Detecta anuncios gancho, falsos compañeros y pagos adelantados antes de ver el piso.',
      readingTime: '4 min',
      goldenRule: 'Nunca envíes bizum ni transferencia para «reservar» una habitación antes de pisar el piso y comprobar quién firma el contrato.',
      keywords: ['bizum', 'estafa', 'senal', 'fianza', 'compartir'],
      sections: [
        {
          title: 'Señales claras de alerta en habitaciones',
          bullets: [
            'Precio muy por debajo de la media del barrio con fotos de hotel o catálogo.',
            'Te piden adelantar fianza por Bizum o plataforma falsa para «no darla a otro».',
            'El que enseña el piso evita explicar si tiene permiso del propietario para subarrendar.',
          ],
        },
        {
          title: 'Comprobaciones mínimas en 2 minutos',
          bullets: [
            'Pide ver el contrato principal o la autorización del propietario si es subarriendo.',
            'Confirma qué incluye el precio: luz, agua, gas, internet y limpieza de zonas comunes.',
            'Haz foto del estado de la cama, escritorio, cerradura y baño antes de entregar la fianza.',
          ],
        },
      ],
      checklist: [
        { label: 'Visité la habitación en persona o por videollamada en directo con un compañero' },
        { label: 'Comprobé que quien cobra tiene autorización del propietario o es titular' },
        { label: 'No pagué ninguna señal sin recibo firmado y entrega de llaves o contrato' },
      ],
      script: {
        title: 'Mensaje rápido para confirmar seguridad',
        text: 'Hola, gracias por enseñarme la habitación. Para dejarlo todo claro antes de reservar: ¿el contrato va directo con el propietario o con autorización de subarriendo, y los gastos van incluidos o aparte? Si encaja, firmamos y entregamos la fianza con recibo.',
      },
    },
    {
      pillar: 'documentacion',
      shortTitle: 'Documentos y contrato',
      title: 'Documentación y contrato real para alquilar una habitación',
      subtitle: 'Qué cláusulas sí importan: empadronamiento, cerradura, visitas, suministros y preaviso.',
      readingTime: '5 min',
      goldenRule: 'Un contrato de habitación es válido aunque sea sencillo, pero debe indicar dirección exacta, habitación asignada, fianza, gastos y plazo de preaviso.',
      keywords: ['contrato', 'empadronamiento', 'subarriendo', 'nominas', 'dni'],
      sections: [
        {
          title: 'Qué te suelen pedir al entrar',
          bullets: [
            'DNI/NIE o pasaporte en vigor y prueba de ingresos, beca o matrícula de estudios.',
            'Perfil breve de convivencia (horarios, si trabajas/estudias, no fumador, mascotas).',
            'En contratos de corta estancia, pago del mes en curso y fianza (normalmente 1 mes).',
          ],
        },
        {
          title: 'Cláusulas que debes revisar antes de firmar',
          bullets: [
            'Si permite empadronamiento (muy útil si necesitas trámites municipales o médicos).',
            'Cómo se devuelven la fianza y el depósito de llaves al salir, y cuántos días de preaviso piden.',
            'Normas sobre invitados, ruido, uso de cocina/lavadora y si hay cerradura propia.',
          ],
        },
      ],
      checklist: [
        { label: 'Tengo DNI, justificante de ingresos o matrícula listos en PDF' },
        { label: 'El contrato especifica fianza, gastos y días de preaviso' },
        { label: 'Pregunté si permiten empadronarme en el piso' },
      ],
      script: {
        title: 'Preguntas para revisar el contrato',
        text: 'Antes de firmar la habitación, ¿me podrías confirmar si se puede empadronar, cuál es el preaviso si necesito irme antes y cómo se reparten los gastos de luz, agua, gas e internet?',
      },
    },
    {
      pillar: 'busqueda',
      shortTitle: 'Encontrar rápido',
      title: 'Cómo conseguir las mejores habitaciones antes de que vuelen',
      subtitle: 'Estrategia de primer mensaje, horarios de visita y cómo destacar frente a 40 candidatos.',
      readingTime: '4 min',
      goldenRule: 'Las habitaciones buenas reciben decenas de mensajes en 2 horas: envía uno corto con tus fechas, ingresos y disponibilidad real para verla hoy.',
      keywords: ['mensaje', 'whatsapp', 'visita', 'rapido', 'compañeros'],
      sections: [
        {
          title: 'Cómo escribir para que te contesten primero',
          bullets: [
            'Indica en la primera línea: fecha de entrada, duración aproximada y a qué te dedicas.',
            'Explica tu ritmo de vida en una frase: tranquilo, ordenado, respetuoso con la limpieza.',
            'Ofrece dos franjas horarias concretas para ir hoy o mañana sin hacer preguntas vagas.',
          ],
        },
        {
          title: 'Qué mirar al visitar un piso compartido',
          bullets: [
            'Presión de agua caliente, humedad en ventanas, aislamiento de ruido hacia tu cuarto y luz natural.',
            'Cuántas personas comparten cada baño y el estado real de la nevera y zonas comunes.',
            'Distancia real andando a metro, bus o salida principal de la ciudad.',
          ],
        },
      ],
      checklist: [
        { label: 'Envié un mensaje directo con fechas, perfil y disponibilidad de visita' },
        { label: 'Probé luz, ventana, enchufes y cierre de la puerta en la visita' },
        { label: 'Confirmé cuántos baños se comparten y el horario habitual de la casa' },
      ],
      script: {
        title: 'Plantilla corta de primer mensaje',
        text: 'Hola, me interesa mucho la habitación. Busco entrar en [fecha] por unos [X] meses. Soy [trabajo/estudio], persona tranquila, limpia y con ingresos estables. ¿Te viene bien que pase a verla hoy por la tarde o mañana por la mañana?',
      },
    },
    {
      pillar: 'errores',
      shortTitle: 'Motivos de rechazo',
      title: 'Motivos por los que te descartan en habitaciones y cómo evitarlos',
      subtitle: 'Convivencia, mensajes impersonales, falta de flexibilidad y dudas sobre pagos.',
      readingTime: '3 min',
      goldenRule: 'En un piso compartido no solo eligen al que más gana, sino a quien transmite confianza, limpieza y cero conflictos de convivencia.',
      keywords: ['rechazo', 'convivencia', 'normas', 'pareja', 'mascotas'],
      sections: [
        {
          title: 'Fallos que te cierran puertas al instante',
          bullets: [
            'Escribir únicamente «¿sigue disponible?» sin presentarte ni indicar fechas de estancia.',
            'Llegar tarde a la visita o no mencionar desde el principio pareja, mascotas o fumar.',
            'No aclarar cómo se pagará el alquiler mensual (nómina, beca, aval o meses adelantados).',
          ],
        },
        {
          title: 'Cómo dar la vuelta a un perfil sin nómina fija',
          bullets: [
            'Presenta tus 3 últimos ingresos, carta de beca o apoyo de un familiar con ingresos estables.',
            'Ofrece pagar 1 o 2 mensualidades por adelantado si tienes ahorros disponibles.',
            'Usa tu semáforo de solvencia en el primer contacto para ahorrar dudas al casero.',
          ],
        },
      ],
      checklist: [
        { label: 'Me presenté en el primer mensaje con transparencia sobre convivencia' },
        { label: 'Confirmé mi forma de pago antes de que me la preguntaran' },
        { label: 'Respondí rápido y confirmé asistencia antes de acudir a la visita' },
      ],
      script: {
        title: 'Mensaje para generar confianza si estás empezando',
        text: 'Aunque ahora estoy con [contrato temporal / prácticas / estudios], cuento con ingresos demostrables y ahorros, y si lo necesitas puedo valorar un aval familiar o adelantar mensualidades para tu tranquilidad.',
      },
    },
    {
      pillar: 'presupuesto',
      shortTitle: 'Cuánto ganar y gastos',
      title: 'Presupuesto real y cuánto ganar para alquilar una habitación',
      subtitle: 'Calcula alquiler + suministros + comida y evita que el mes se te haga cuesta arriba.',
      readingTime: '3 min',
      goldenRule: 'Procura que la habitación más los suministros no superen el 30 %–35 % de tus ingresos netos mensuales.',
      keywords: ['sueldo', 'ingresos', 'gastos', 'suministros', 'fianza', 'regla 35'],
      sections: [
        {
          title: 'Ejemplo de coste real mensual',
          bullets: [
            'Habitación de 400 € + 50–70 € de suministros reales (luz, agua, gas, wifi) = 450–470 €/mes.',
            'En invierno con calefacción eléctrica o en verano con aire acondicionado, suma 20–40 € extra.',
            'Desembolso inicial habitual: 1 mes de fianza + 1 mes en curso (prepara 2× la renta).',
          ],
        },
        {
          title: 'Ingresos orientativos recomendados',
          bullets: [
            'Habitación de 350 €/mes: recomendable desde 1.000–1.150 € netos/mes.',
            'Habitación de 450 €/mes: recomendable desde 1.300–1.500 € netos/mes.',
            'Habitación de 600 €/mes: recomendable desde 1.700–2.000 € netos/mes.',
          ],
        },
      ],
      checklist: [
        { label: 'Pregunté el gasto medio real de luz y gas en invierno/verano' },
        { label: 'Tengo ahorrados al menos 2 mensualidades para entrada y fianza' },
        { label: 'El total con gastos entra en mi regla prudente del 35 %' },
      ],
      script: {
        title: 'Pregunta para evitar sorpresas en facturas',
        text: '¿Cuánto habéis pagado de media en los últimos meses de luz, agua, gas e internet por persona? Así me hago una idea realista del presupuesto total.',
      },
    },
  ],

  alquiler_vivienda: [
    {
      pillar: 'seguridad',
      shortTitle: 'Evitar estafas',
      title: 'Cómo alquilar un piso urbano sin caer en estafas de particulares',
      subtitle: 'Identifica falsos propietarios en el extranjero, pagos por plataforma y contratos abusivos.',
      readingTime: '5 min',
      goldenRule: 'Comprueba la titularidad real de la vivienda (Nota Simple o recibo de IBI) antes de entregar un solo euro de señal.',
      keywords: ['estafa', 'nota simple', 'ibi', 'propietario', 'particular'],
      sections: [
        {
          title: 'Estafas más comunes en alquiler de pisos',
          bullets: [
            '«Estoy trabajando fuera y te mando las llaves por mensajería si pagas antes».',
            'Fotos robadas de pisos turísticos en portales a precios irreales.',
            'Falsos contratos de reserva que no identifican ni el registro ni la referencia catastral.',
          ],
        },
        {
          title: 'Protección antes de firmar y pagar',
          bullets: [
            'Solicita que el DNI de quien firma coincida con el titular en la Nota Simple.',
            'Si firmas con representante, exige poder o autorización firmada por el propietario.',
            'Paga siempre por transferencia bancaria dejando concepto claro: dirección y fianza/mes.',
          ],
        },
      ],
      checklist: [
        { label: 'Verifiqué en persona la vivienda y su dirección exacta' },
        { label: 'Confirmé que quien alquila es titular o representante acreditado' },
        { label: 'Realizo pagos solo por transferencia trazable tras firmar' },
      ],
      script: {
        title: 'Solicitud educada de verificación',
        text: 'Me encanta el piso y me gustaría avanzar. Como paso habitual antes de transferir la señal, ¿me podrías confirmar el nombre completo del titular para contrastar la nota simple o recibo del IBI al firmar el contrato?',
      },
    },
    {
      pillar: 'documentacion',
      shortTitle: 'Documentos y LAU',
      title: 'Documentación que te piden y qué revisar en un contrato de piso (LAU)',
      subtitle: 'Nóminas, seguro de impago, fianza legal, actualización anual y gastos de comunidad.',
      readingTime: '6 min',
      goldenRule: 'En alquiler de vivienda habitual la fianza legal obligatoria es de 1 mes; cualquier garantía adicional tiene un tope legal de 2 meses.',
      keywords: ['lau', 'seguro impago', 'fianza', 'nominas', 'contrato', 'comunidad'],
      sections: [
        {
          title: 'Dossier listo para superar el filtro de aseguradora',
          bullets: [
            'DNI/NIE, contrato laboral (indefinido o consolidado) y 3 últimas nóminas.',
            'Declaración de la Renta (autónomos) o certificado de pensión/prestación estable.',
            'Vida laboral reciente o certificado de solvencia para agilizar la respuesta.',
          ],
        },
        {
          title: 'Puntos clave del contrato LAU',
          bullets: [
            'Duración, prórrogas, cuándo puedes desistir (a partir del mes 6 según LAU) y preaviso de 30 días.',
            'Quién paga IBI, basuras, comunidad y pequeñas reparaciones vs averías estructurales.',
            'Inventario detallado con fotos de electrodomésticos, caldera, aire y muebles.',
          ],
        },
      ],
      checklist: [
        { label: 'Tengo preparadas 3 nóminas, contrato y DNI en una sola carpeta PDF' },
        { label: 'Revisé fianza legal, garantía adicional y quién asume IBI y comunidad' },
        { label: 'El contrato incluye inventario fotográfico y lecturas de contadores' },
      ],
      script: {
        title: 'Mensaje para enviar tu dossier completo',
        text: 'Hola, te envío mi documentación ordenada en un solo bloque (DNI, contrato, 3 últimas nóminas y vida laboral) para que puedas valorarlo cómodamente o pasarlo a la aseguradora. Quedo atento a cualquier duda.',
      },
    },
    {
      pillar: 'busqueda',
      shortTitle: 'Conseguir visita',
      title: 'Cómo encontrar piso, apartamento, estudio o ático de particular',
      subtitle: 'Cómo filtrar zonas, llegar primero a los anuncios nuevos y prepararte para la visita.',
      readingTime: '4 min',
      goldenRule: 'En una vivienda completa gana quien lleva la carpeta lista el día de la visita y transmite estabilidad a largo plazo.',
      keywords: ['visita', 'particular', 'filtro', 'estudio', 'atico', 'duplex'],
      sections: [
        {
          title: 'Qué revisar durante los primeros 10 minutos',
          bullets: [
            'Orientación solar, ruido de calle/patio, estado de ventanas y tipo de calefacción.',
            'Señales de humedad en esquinas, techos de baño y presión real de los grifos.',
            'Antigüedad de la caldera/termo, electrodomésticos y si tiene ascensor o balcón útil.',
          ],
        },
        {
          title: 'Diferencias entre estudio, piso y ático',
          bullets: [
            'Estudio: revisa ventilación real y aislamiento de la zona de cocina junto al dormitorio.',
            'Ático: comprueba impermeabilización de la terraza y gasto de climatización en verano.',
            'Dúplex: revisa seguridad de la escalera interior y diferencias de temperatura entre plantas.',
          ],
        },
      ],
      checklist: [
        { label: 'Comprobé orientación, ruidos y cobertura móvil en el piso' },
        { label: 'Miré techos y ventanas en busca de humedades o condensación' },
        { label: 'Revisé estado de caldera, aire acondicionado y cuadro eléctrico' },
      ],
      script: {
        title: 'Pregunta clave sobre el edificio',
        text: '¿Qué tal la convivencia con los vecinos y si hay alguna obra o derrama prevista en el edificio o ascensor en los próximos meses?',
      },
    },
    {
      pillar: 'errores',
      shortTitle: 'Motivos de rechazo',
      title: 'Por qué los propietarios no te eligen para un piso (y cómo solucionarlo)',
      subtitle: 'Tasa de esfuerzo, tipo de contrato, mascotas, silencio tras visitar y cómo negociar.',
      readingTime: '4 min',
      goldenRule: 'Si la aseguradora rechaza el estudio, el motivo casi siempre es superar el 35 %–40 % de esfuerzo o poca antigüedad laboral.',
      keywords: ['rechazo', 'aseguradora', 'aval', 'esfuerzo', 'mascotas'],
      sections: [
        {
          title: 'Causas más habituales de rechazo',
          bullets: [
            'Ingresos conjuntos inferiores a 3 veces la renta mensual del piso.',
            'Contrato temporal muy reciente o periodo de prueba sin avalista sólido.',
            'Mensajes descuidados o falta de claridad sobre quiénes vivirán en la vivienda.',
          ],
        },
        {
          title: 'Soluciones prácticas aceptadas por propietarios',
          bullets: [
            'Sumar un co-titular o avalista solvente (familiar con ingresos indefinidos).',
            'Aportar garantía adicional legal (hasta 2 meses) o mostrar historial de buenos pagos.',
            'Buscar pisos dentro del 30 %–35 % de tus ingresos netos para pasar el filtro a la primera.',
          ],
        },
      ],
      checklist: [
        { label: 'Confirmé que la renta entra en el 35 % de los ingresos de la unidad familiar' },
        { label: 'Llevo respuesta preparada si piden aval o garantía adicional' },
        { label: 'Indiqué claramente cuántas personas viviremos y nuestro perfil laboral' },
      ],
      script: {
        title: 'Propuesta para reforzar tu candidatura',
        text: 'Sabemos que hay mucha demanda, así que te dejamos la documentación lista desde hoy. Si la aseguradora solicita avalista o garantía adicional dentro de la ley, podemos valorarlo sin problema.',
      },
    },
    {
      pillar: 'presupuesto',
      shortTitle: 'Cuánto ganar',
      title: 'Cuánto tienes que ganar para alquilar un piso, estudio o ático',
      subtitle: 'Regla del 30 %, filtro de aseguradoras del 35 %–40 % y desembolso inicial real.',
      readingTime: '4 min',
      goldenRule: 'Multiplica el alquiler mensual por 3 para saber el ingreso neto familiar que te pedirán la mayoría de propietarios y seguros.',
      keywords: ['ingresos', 'sueldo', 'regla 30', 'regla 35', 'fianza', 'suministros'],
      sections: [
        {
          title: 'Tabla orientativa de ingresos netos',
          bullets: [
            'Alquiler 700 €/mes: prudente desde 2.100–2.350 € netos/mes (límite seguro ~1.750–2.000 €).',
            'Alquiler 1.000 €/mes: prudente desde 2.900–3.350 € netos/mes.',
            'Alquiler 1.300 €/mes: prudente desde 3.700–4.350 € netos/mes.',
          ],
        },
        {
          title: 'Dinero necesario para entrar el primer día',
          bullets: [
            '1 mes en curso + 1 mes de fianza legal + posible garantía adicional (0 a 2 meses).',
            'Prevé también gastos de alta o cambio de titularidad de suministros y mudanza.',
            'Cuenta además con 80–150 €/mes de suministros (más en viviendas grandes o sin gas).',
          ],
        },
      ],
      checklist: [
        { label: 'Calculé el 30 % y 35 % de nuestros ingresos netos reales' },
        { label: 'Tengo reservado el colchón inicial (mes + fianza + mudanza)' },
        { label: 'Contemplé suministros medios y posible seguro de inquilino' },
      ],
      script: {
        title: 'Consulta rápida de gastos de la vivienda',
        text: 'Además de la renta mensual, ¿la comunidad y el IBI están incluidos? ¿Me podrías orientar sobre lo que se paga de media de luz, agua y gas?',
      },
    },
  ],

  alquiler_chalet_casa: [
    {
      pillar: 'seguridad',
      shortTitle: 'Evitar problemas',
      title: 'Cómo alquilar un chalet o casa independiente sin sorpresas ni estafas',
      subtitle: 'Revisa suministros, legalidad de la vivienda, accesos y seguridad antes de pagar.',
      readingTime: '5 min',
      goldenRule: 'En un chalet no basta con ver el interior: comprueba agua, depuración, calefacción, vallado y quién mantiene jardín y piscina.',
      keywords: ['chalet', 'casa', 'jardin', 'piscina', 'seguridad', 'estafa'],
      sections: [
        {
          title: 'Riesgos típicos de casas y chalets',
          bullets: [
            'Anuncios con piscina y jardín preciosos pero sin agua de red o con facturas de gasoil desorbitadas.',
            'Sistemas de alarma, riego o depuradora averiados que luego intentan cobrar al inquilino.',
            'Propietarios que no acreditan cédula de habitabilidad o suministros en regla.',
          ],
        },
        {
          title: 'Comprobaciones exteriores imprescindibles',
          bullets: [
            'Cierres de puertas, rejas, iluminación exterior y estado del motor de la puerta automática.',
            'Si es urbanización: cuota, vigilancia, zonas comunes y normas sobre ruido/mascotas.',
            'Cobertura real de fibra óptica y telefonía si teletrabajas.',
          ],
        },
      ],
      checklist: [
        { label: 'Probé depuradora, riego, calefacción y puerta del garaje en la visita' },
        { label: 'Comprobé cobertura real de fibra óptica y telefonía móvil' },
        { label: 'Confirmé titularidad de la vivienda y situación de suministros' },
      ],
      script: {
        title: 'Preguntas antes de reservar un chalet',
        text: '¿El agua y la luz son de red municipal con contador propio? ¿Quién asume el mantenimiento de piscina, jardín y caldera durante el alquiler?',
      },
    },
    {
      pillar: 'documentacion',
      shortTitle: 'Contrato y mantenimiento',
      title: 'Qué incluir en el contrato de alquiler de un chalet o casa adosada',
      subtitle: 'Reparto claro de jardín, piscina, caldera de gasoil, fosa séptica e inventario exterior.',
      readingTime: '5 min',
      goldenRule: 'Todo elemento exterior (piscina, toldos, riego, bombas, chimenea) debe figurar en el anexo con fotos y responsable de mantenimiento.',
      keywords: ['contrato', 'mantenimiento', 'piscina', 'jardin', 'fosa septica', 'gasoil'],
      sections: [
        {
          title: 'Cláusulas que te protegen de facturas sorpresa',
          bullets: [
            'Especificar si el jardinero y el mantenimiento de piscina los paga el propietario o el inquilino.',
            'Estado inicial de llenado del depósito de gasoil/propano (se devuelve igual que se entrega).',
            'Vaciado periódico de fosa séptica si no hay alcantarillado municipal.',
          ],
        },
        {
          title: 'Anexos recomendados',
          bullets: [
            'Inventario fotográfico de mobiliario exterior, barbacoa, motor de riego y toldos.',
            'Seguro de hogar del propietario y qué cubre el seguro de responsabilidad del inquilino.',
            'Última revisión anual obligatoria de la caldera o sistema de aerotermia.',
          ],
        },
      ],
      checklist: [
        { label: 'Definido por escrito quién paga jardinero, piscina y basuras' },
        { label: 'Anotado el nivel exacto de gasoil/propano y lecturas de contadores' },
        { label: 'Verificada la revisión reciente de caldera o placas solares' },
      ],
      script: {
        title: 'Cláusula sugerida para exterior',
        text: 'Para evitar malentendidos, ¿podemos dejar detallado en un anexo el estado del jardín, la depuradora y quién cubre posibles averías de bombas o riego?',
      },
    },
    {
      pillar: 'busqueda',
      shortTitle: 'Evaluar la casa',
      title: 'Guía de visita para elegir un buen chalet o adosado en alquiler',
      subtitle: 'Aislamiento térmico, orientación, humedad, accesos diarios y cercanía a servicios.',
      readingTime: '4 min',
      goldenRule: 'Visita la casa a la hora de más tráfico para comprobar accesos, salidas de la ciudad y ruido real de la urbanización.',
      keywords: ['visita', 'aislamiento', 'urbanizacion', 'adosado', 'acceso'],
      sections: [
        {
          title: 'Lo que diferencia un chalet cómodo de uno caro de mantener',
          bullets: [
            'Calificación energética, doble acristalamiento y aislamiento del tejado o buhardilla.',
            'Orientación del salón y terraza (el sol de tarde en verano dispara el aire acondicionado).',
            'Acceso en coche, parking cubierto y distancia real a colegios, supermercados y autovía.',
          ],
        },
        {
          title: 'Qué preguntar a vecinos o al propietario',
          bullets: [
            'Si la zona es tranquila en verano y fines de semana o suele haber fiestas.',
            'Cómo drena la parcela cuando llueve fuerte (evitar charcos o entradas de agua).',
            'Si se han producido cortes de luz o bajadas de tensión en días de viento.',
          ],
        },
      ],
      checklist: [
        { label: 'Evalué aislamiento térmico, ventanas y sombra en verano' },
        { label: 'Comprobé tiempo real en coche al trabajo, cole y salida a autovía' },
        { label: 'Revisé desagües exteriores, muros y garaje por señales de agua' },
      ],
      script: {
        title: 'Consulta rápida al propietario',
        text: '¿Cómo se comporta la casa en invierno y verano a nivel de temperatura? ¿Tiene buen drenaje cuando llueve fuerte?',
      },
    },
    {
      pillar: 'errores',
      shortTitle: 'Riesgos ocultos',
      title: 'Errores caros al alquilar una casa o chalet (y cómo evitarlos)',
      subtitle: 'No calcular calefacción, aceptar averías antiguas o ignorar normas de urbanización.',
      readingTime: '4 min',
      goldenRule: 'Un chalet barato con mal aislamiento puede costarte fácilmente 300–500 € extra cada mes entre gasoil, luz y piscina.',
      keywords: ['errores', 'gasoil', 'calefaccion', 'derrama', 'mascotas'],
      sections: [
        {
          title: 'Errores más repetidos',
          bullets: [
            'Firmar sin pedir las facturas de luz y calefacción de los últimos 12 meses.',
            'No verificar si el vallado es seguro antes de mudarse con niños pequeños o mascotas.',
            'Asumir costes de poda de árboles grandes o reparación estructural de la piscina.',
          ],
        },
        {
          title: 'Cómo negociar mejor en chalets',
          bullets: [
            'En estancias largas, suele poder negociarse que el propietario incluya la poda anual o el mantenimiento técnico.',
            'Comprueba si tiene placas solares: te permiten ahorrar mucho en aire y depuradora.',
          ],
        },
      ],
      checklist: [
        { label: 'Pedí referencias de gasto energético de invierno y verano' },
        { label: 'Confirmé seguridad del vallado para niños o mascotas' },
        { label: 'Aclaré qué averías son estructurales (a cargo del casero)' },
      ],
      script: {
        title: 'Pregunta sobre consumos reales',
        text: '¿Podrías compartirme una orientación de lo que se gasta de media en luz, agua y calefacción al año en la casa?',
      },
    },
    {
      pillar: 'presupuesto',
      shortTitle: 'Presupuesto mensual',
      title: 'Presupuesto real total para vivir en un chalet de alquiler',
      subtitle: 'Suma alquiler + energía + agua + jardín/piscina + transporte diario.',
      readingTime: '4 min',
      goldenRule: 'En chalets independientes reserva siempre un 20 %–30 % adicional sobre el alquiler para suministros, jardín y desplazamientos.',
      keywords: ['presupuesto', 'gastos', 'piscina', 'jardin', 'energia', 'transporte'],
      sections: [
        {
          title: 'Gastos extra frente a un piso urbano',
          bullets: [
            'Agua (riego + piscina): puede duplicarse en meses cálidos.',
            'Calefacción/climatización: más metros cuadrados y más fachadas expuestas.',
            'Combustible o segundo vehículo si vives en urbanización alejada.',
          ],
        },
        {
          title: 'Ahorro inteligente antes de firmar',
          bullets: [
            'Prioriza viviendas con placas solares, aerotermia o buen aislamiento.',
            'Verifica el coste real de tasas municipales de basuras y comunidad de urbanización.',
          ],
        },
      ],
      checklist: [
        { label: 'Sumé alquiler + suministros + piscina/jardín + transporte' },
        { label: 'Confirmé si hay cuota de urbanización y quién la paga' },
        { label: 'Comprobé si la renta total encaja en nuestro 30 %–35 % neto' },
      ],
      script: {
        title: 'Consulta de cuotas de urbanización',
        text: '¿La cuota de la urbanización y la tasa de basuras están incluidas en la renta mensual o se abonan aparte?',
      },
    },
  ],

  compra_piso: [
    {
      pillar: 'seguridad',
      shortTitle: 'Cargas y estafas',
      title: 'Cómo comprar un piso urbano sin cargas ocultas ni riesgos legales',
      subtitle: 'Nota Simple, hipotecas previas, embargos, inquilinos y señales de arras seguras.',
      readingTime: '6 min',
      goldenRule: 'Pide siempre la Nota Simple actualizada el mismo día antes de firmar arras y nunca entregues dinero sin identificar la finca registral.',
      keywords: ['nota simple', 'cargas', 'embargo', 'arras', 'piso', 'comprar'],
      sections: [
        {
          title: 'Qué debes comprobar en el Registro de la Propiedad',
          bullets: [
            'Que quien vende figura como propietario al 100 % (si hay herederos o varios titulares, firman todos).',
            'Cargas existentes: hipoteca pendiente (se cancela en notaría), embargos, usufructos o servidumbres.',
            'Si está alquilado: comprueba derecho de tanteo/retracto y si se entrega libre de inquilinos.',
          ],
        },
        {
          title: 'Cómo blindar el contrato de arras',
          bullets: [
            'Usa arras penitenciales con plazo suficiente para tasar y cerrar la hipoteca.',
            'Añade cláusula de devolución si el banco deniega la financiación o surgen cargas no declaradas.',
          ],
        },
      ],
      checklist: [
        { label: 'Revisé la Nota Simple actualizada en el Registro de la Propiedad' },
        { label: 'Comprobé que el piso se entrega libre de cargas y ocupantes' },
        { label: 'Las arras especifican precio, plazo notarial y penalizaciones' },
      ],
      script: {
        title: 'Solicitud de Nota Simple antes de arras',
        text: 'Estamos muy interesados en el piso. Para preparar las arras con seguridad jurídica, ¿me podéis facilitar la Nota Simple actualizada y el último recibo del IBI?',
      },
    },
    {
      pillar: 'documentacion',
      shortTitle: 'Papeles obligatorios',
      title: 'Documentación imprescindible para comprar un piso en ciudad',
      subtitle: 'Certificado energético, comunidad al corriente, IBI, ITE/IEE y actas de derramas.',
      readingTime: '6 min',
      goldenRule: 'Lee las actas de la comunidad de los últimos 2 años: ahí aparecen derramas millonarias de fachada, tejado o ascensor.',
      keywords: ['comunidad', 'derramas', 'ite', 'cee', 'ibi', 'escritura'],
      sections: [
        {
          title: 'Documentos que el vendedor debe aportar',
          bullets: [
            'Escritura de propiedad, Nota Simple y último recibo de IBI.',
            'Certificado de estar al corriente en gastos de comunidad (lo firmas en notaría).',
            'Certificado de Eficiencia Energética (CEE) en vigor y cédula de habitabilidad si aplica en tu comunidad.',
          ],
        },
        {
          title: 'Revisión clave del edificio',
          bullets: [
            'Inspección Técnica del Edificio (ITE/IEE) si supera la antigüedad legal.',
            'Actas de juntas recientes para saber si se aprobó rehabilitar fachada, bajantes o ascensor.',
            'Comprueba que los metros útiles de la escritura coinciden con la realidad.',
          ],
        },
      ],
      checklist: [
        { label: 'Revisé actas de comunidad y posibles derramas aprobadas o en estudio' },
        { label: 'Pedí Certificado Energético, último IBI y estado de la ITE' },
        { label: 'Confirmé si trastero o garaje se venden como fincas separadas o anejos' },
      ],
      script: {
        title: 'Petición de actas de comunidad',
        text: 'Antes de firmar arras, ¿podríais enviarnos el certificado de eficiencia energética, el importe mensual de comunidad y las actas de las dos últimas juntas para comprobar si hay derramas previstas?',
      },
    },
    {
      pillar: 'busqueda',
      shortTitle: 'Negociar y elegir',
      title: 'Cómo evaluar y negociar el precio al comprar un piso urbano',
      subtitle: 'Comparables reales del barrio, reforma necesaria, luz, altura y margen de oferta.',
      readingTime: '5 min',
      goldenRule: 'No negocies con «sentimientos»: lleva 3 precios reales comparables del barrio y el presupuesto aproximado de las mejoras que necesita.',
      keywords: ['negociar', 'oferta', 'precio', 'comparables', 'barrio', 'tasacion'],
      sections: [
        {
          title: 'Factores que más influyen en el valor real',
          bullets: [
            'Planta, ascensor, orientación, luz natural, balcón/terraza y calidad de la finca.',
            'Distribución útil frente a pasillos perdidos y posibilidad de abrir cocina o añadir baño.',
            'Estado real de carpintería exterior, fontanería, electricidad y calefacción.',
          ],
        },
        {
          title: 'Estrategia para hacer una oferta firme',
          bullets: [
            'Si compras con preaprobación bancaria, dilo: te coloca por delante de ofertas dudosas.',
            'Argumenta tu cifra con fechas de firma flexibles o ahorro en reformas concretas.',
          ],
        },
      ],
      checklist: [
        { label: 'Comparé el precio €/m² con pisos similares de la misma zona' },
        { label: 'Comprobé el edificio en distintas horas (ruido, tráfico, aparcamiento)' },
        { label: 'Llevo oferta realista por escrito condicionada a revisión documental' },
      ],
      script: {
        title: 'Oferta educada y firme',
        text: 'El piso nos encaja y contamos con financiación preaprobada. Teniendo en cuenta los comparables de la zona y la actualización que requiere, nuestra oferta firme es de [X] € con disponibilidad para firmar arras esta semana.',
      },
    },
    {
      pillar: 'errores',
      shortTitle: 'Errores de compra',
      title: 'Errores caros al comprar un piso (y cómo no perder las arras)',
      subtitle: 'No comprobar la tasación, firmar sin cláusula hipotecaria o subestimar reformas.',
      readingTime: '5 min',
      goldenRule: 'El banco financia normalmente el 80 % del MENOR valor entre el precio de compra y la tasación oficial.',
      keywords: ['errores', 'tasacion', 'hipoteca', 'arras', 'derrama'],
      sections: [
        {
          title: 'Los 3 fallos que más dinero cuestan',
          bullets: [
            'Firmar arras antes de saber cuánto te concede el banco en realidad.',
            'Olvidar sumar el 10 %–12 % de impuestos y gastos (ITP, notaría, registro, gestoría).',
            'Comprar sin comprobar si hay pisos turísticos ruidosos o vecinos problemáticos en la finca.',
          ],
        },
        {
          title: 'Precauciones antes de la notaría',
          bullets: [
            'Haz una segunda visita rápida 24 horas antes de escriturar para ver que sigue vacío y entero.',
            'Asegúrate de saber quién cancela la hipoteca anterior del vendedor y cómo se retiene el dinero.',
          ],
        },
      ],
      checklist: [
        { label: 'Tengo estudio hipotecario real antes de comprometer las arras' },
        { label: 'Incluí margen de seguridad por si la tasación sale algo por debajo' },
        { label: 'Revisé la vivienda justo antes de acudir a notaría' },
      ],
      script: {
        title: 'Cláusula protectora para preguntar al vendedor',
        text: '¿Estaríais de acuerdo en fijar un plazo de 60–75 días para elevar a escritura pública y recoger una cláusula de financiación bancaria en las arras?',
      },
    },
    {
      pillar: 'presupuesto',
      shortTitle: 'Impuestos y gastos',
      title: 'Presupuesto total real: precio + ITP + notaría + hipoteca',
      subtitle: 'Calcula exactamente cuánto efectivo necesitas ahorrado antes de reservar un piso.',
      readingTime: '4 min',
      goldenRule: 'Regla rápida: para comprar un piso de segunda mano necesitas ahorrado entre el 30 % y el 33 % del precio (20 % entrada + 10–13 % gastos e impuestos).',
      keywords: ['itp', 'notaria', 'registro', 'entrada', 'hipoteca', 'gastos compra'],
      sections: [
        {
          title: 'Desglose aproximado de impuestos y gastos',
          bullets: [
            'Segunda mano: ITP según comunidad autónoma (aprox. 6 %–10 %; tipos reducidos para jóvenes/otros).',
            'Obra nueva: 10 % IVA + AJD según comunidad autónoma.',
            'Notaría, Registro, gestoría y tasación: orientativamente 2.000–3.500 € según importe.',
          ],
        },
        {
          title: 'Ejemplo práctico para un piso de 180.000 €',
          bullets: [
            'Entrada (20 %): 36.000 € + Impuestos/gastos (~10–12 %): 18.000–21.600 €.',
            'Total ahorros necesarios: aprox. 54.000–57.600 € (sin contar mudanza ni muebles).',
          ],
        },
      ],
      checklist: [
        { label: 'Verifiqué el tipo exacto de ITP aplicable en mi comunidad autónoma' },
        { label: 'Sumé entrada + impuestos + notaría + registro + tasación + reserva' },
        { label: 'La cuota hipotecaria prevista no supera el 30 %–35 % de ingresos netos' },
      ],
      script: {
        title: 'Consulta rápida para el banco',
        text: 'Para una compra de [X] € en [provincia], ¿podéis enviarme simulación con tipo fijo/mixto, vinculaciones obligatorias y provisión de fondos exacta?',
      },
    },
  ],

  compra_chalet_rustico: [
    {
      pillar: 'seguridad',
      shortTitle: 'Urbanismo y rústico',
      title: 'Cómo comprar un chalet o casa rústica sin problemas urbanísticos',
      subtitle: 'Diferencia clave entre urbano, urbanizable y rústico: fuera de ordenación y legalidad.',
      readingTime: '6 min',
      goldenRule: 'Un chalet no es un piso urbano: jamás compres sin comprobar en el Ayuntamiento si la casa, la piscina y los metros extra están legalizados.',
      keywords: ['rustico', 'chalet', 'chale', 'fuera de ordenacion', 'urbanismo', 'legal', 'piscina'],
      sections: [
        {
          title: 'Por qué comprar un chalet exige doble revisión',
          bullets: [
            'Muchos chalets tienen ampliaciones, paelleros o piscinas construidas sin licencia.',
            'En suelo rústico o no urbanizable puedes encontrarte limitaciones severas para reformar o ampliar.',
            'Una vivienda «fuera de ordenación» puede impedir concesión de hipoteca o licencias de obra.',
          ],
        },
        {
          title: 'Comprobaciones obligatorias en el Ayuntamiento',
          bullets: [
            'Pide cita con el técnico municipal o solicita Cédula / Informe de situación urbanística.',
            'Verifica si existe expediente sancionador o de infracción urbanística abierto.',
            'Comprueba que no esté en zona inundable, vía pecuaria o protección forestal/costera.',
          ],
        },
      ],
      checklist: [
        { label: 'Confirmé la clasificación del suelo (urbano, urbanizable o rústico)' },
        { label: 'Verifiqué en el Ayuntamiento si casa y piscina están legalizadas' },
        { label: 'Comprobé que no hay expedientes urbanísticos ni zonas inundables' },
      ],
      script: {
        title: 'Consulta clave para el vendedor de un chalet',
        text: 'Antes de avanzar con la compra, ¿la vivienda y la piscina figuran inscritas en Registro y Catastro con los mismos metros? ¿Hay licencia de primera ocupación o declaración de obra nueva?',
      },
    },
    {
      pillar: 'documentacion',
      shortTitle: 'Catastro y Registro',
      title: 'Documentación clave en chalets y casas de campo: Catastro, Registro y agua',
      subtitle: 'Discrepancias de metros, lindes, servidumbres de paso, pozo legal y fosa séptica.',
      readingTime: '6 min',
      goldenRule: 'Si los metros del chalet en el anuncio no coinciden con la Nota Simple y el Catastro, paraliza la firma hasta aclarar la situación.',
      keywords: ['catastro', 'registro', 'lindes', 'servidumbre', 'pozo', 'licencia'],
      sections: [
        {
          title: 'Documentos específicos de chalet / rústica',
          bullets: [
            'Nota Simple + Certificación Catastral Descriptiva y Gráfica (compara lindes y construcciones).',
            'Licencia de Primera Ocupación / Cédula de habitabilidad o antigüedad prescrita.',
            'Legalización del pozo (Confederación Hidrográfica / derechos de riego) si no tiene agua municipal.',
          ],
        },
        {
          title: 'Servidumbres y caminos',
          bullets: [
            'Verifica si el camino de entrada es público, privado o servidumbre de paso inscrita.',
            'Confirma qué tipo de saneamiento tiene: alcantarillado municipal o fosa séptica estanca homologada.',
          ],
        },
      ],
      checklist: [
        { label: 'Contrasté metros y planos entre Registro, Catastro y realidad' },
        { label: 'Verifiqué legalidad del agua (red o pozo) y derechos de riego si aplica' },
        { label: 'Confirmé acceso por camino público o servidumbre inscrita' },
      ],
      script: {
        title: 'Petición de papeles de chalet / rústica',
        text: 'Para revisarlo con mi arquitecto/abogado, ¿me podéis pasar Nota Simple, referencia catastral, licencia de primera ocupación y detalles de agua (red o pozo) y alcantarillado?',
      },
    },
    {
      pillar: 'busqueda',
      shortTitle: 'Inspección técnica',
      title: 'Cómo inspeccionar estructura, cubierta, agua y luz en un chalet',
      subtitle: 'Revisa grietas, tejados, drenajes, potencia eléctrica y placas solares antes de ofertar.',
      readingTime: '5 min',
      goldenRule: 'En una casa independiente te haces cargo del 100 % del tejado, fachadas, muros de parcela y acometidas: inspeccionar bien ahorra decenas de miles de euros.',
      keywords: ['estructura', 'tejado', 'grietas', 'acometida', 'placas solares', 'piscina'],
      sections: [
        {
          title: 'Revisión física exterior e interior',
          bullets: [
            'Busca grietas diagonales en fachadas y muros de contención (asentamiento del terreno).',
            'Revisa estado del tejado, tejas, canalones y señales de filtración en techos interiores.',
            'Comprueba que el cuadro eléctrico tiene boletín actualizado y potencia suficiente (sobre todo con aerotermia o piscina).',
          ],
        },
        {
          title: 'Parcela, piscina y accesos',
          bullets: [
            'Revisa gresite, fugas y motor de la piscina (reparar un vaso antiguo puede superar 10.000 €).',
            'Comprueba si la calle está asfaltada, alumbrada y conectada a recogida de basuras.',
          ],
        },
      ],
      checklist: [
        { label: 'Revisé cubiertas, canalones y posibles grietas en fachada y muros' },
        { label: 'Comprobé el vaso de la piscina, sala de máquinas y riego' },
        { label: 'Verifiqué potencia eléctrica, agua y fibra disponibles en la parcela' },
      ],
      script: {
        title: 'Pregunta técnica antes de ofertar',
        text: '¿De qué año son la instalación eléctrica, el tejado y el vaso de la piscina? ¿Existe algún estudio o reforma reciente de impermeabilización?',
      },
    },
    {
      pillar: 'errores',
      shortTitle: 'Trampas en rústico',
      title: 'Errores críticos al comprar un chalet rústico o en urbanización',
      subtitle: 'Confiar en «todo el mundo lo tiene así», infravalorar la tasación o no revisar lindes.',
      readingTime: '5 min',
      goldenRule: 'Los bancos suelen tasar y financiar bastante menos (60 %–70 %) en suelo rústico o con metros sin registrar que en un piso urbano.',
      keywords: ['trampas', 'rustico', 'financiacion', 'tasacion', 'lindes', 'sancion'],
      sections: [
        {
          title: 'Errores que salen muy caros',
          bullets: [
            'Firmar arras pensando que te darán el 80 % de hipoteca cuando la casa es rústica o irregular.',
            'Creer que por estar vallado no habrá disputas de lindes con el vecino.',
            'No comprobar si la urbanización tiene cuotas de urbanización pendientes ante el Ayuntamiento.',
          ],
        },
        {
          title: 'Cómo protegerte antes de firmar',
          bullets: [
            'Condiciona siempre las arras a informe urbanístico favorable y a tasación bancaria suficiente.',
            'Invertir 300–600 € en una visita de arquitecto o aparejador suele ahorrar más de 20.000 €.',
          ],
        },
      ],
      checklist: [
        { label: 'Comprobé con el banco qué % real financian en esta finca' },
        { label: 'Confirmé si existen cuotas de urbanización pendientes' },
        { label: 'Valoré llevar a un técnico antes de firmar arras definitivas' },
      ],
      script: {
        title: 'Reserva protegida en rústico',
        text: 'Para mayor tranquilidad de ambos, incluiremos en las arras que la compraventa queda condicionada a la verificación urbanística y de cargas registrales de la parcela.',
      },
    },
    {
      pillar: 'presupuesto',
      shortTitle: 'Costes reales',
      title: 'Costes reales de compra y mantenimiento de un chalet o casa de campo',
      subtitle: 'Más entrada si es rústico, ITP, seguro específico, IBI rústico/urbano y mantenimiento anual.',
      readingTime: '4 min',
      goldenRule: 'Además de impuestos y mayor entrada si es rústico, cuenta con un fondo anual de mantenimiento del 1 % del valor de la casa.',
      keywords: ['gastos', 'mantenimiento', 'ibi', 'seguro', 'entrada', 'hipoteca'],
      sections: [
        {
          title: 'Diferencias financieras frente a un piso',
          bullets: [
            'Mayor ahorro previo necesario en suelo rústico (muchos bancos solo financian 50 %–70 %).',
            'Mantenimiento propio: jardinería, productos/motor de piscina, pintura exterior y tejado.',
            'Posibles cuotas de urbanización, depuración o carretera privada.',
          ],
        },
        {
          title: 'Impuestos y trámites al escriturar',
          bullets: [
            'ITP autonómico + Notaría + Registro + posibles gastos de coordinación Catastro-Registro si hay excesos de cabida.',
            'Seguro de hogar específico que cubra piscina, vallado, placas solares y posibles daños por viento/lluvia.',
          ],
        },
      ],
      checklist: [
        { label: 'Calculé entrada real según clasificación urbana o rústica' },
        { label: 'Incluí costes de regularización de metros si hiciera falta' },
        { label: 'Estimé el gasto anual de IBI, seguro, jardín y piscina' },
      ],
      script: {
        title: 'Pregunta de gastos fijos anuales',
        text: '¿Cuánto se paga aproximadamente al año de IBI, basuras y comunidad de la urbanización? ¿Hay algún gasto de mantenimiento fijo que convenga prever?',
      },
    },
  ],

  compra_casa_usada: [
    {
      pillar: 'seguridad',
      shortTitle: 'Vicios ocultos',
      title: 'Cómo comprar una casa usada o a reformar evitando vicios ocultos',
      subtitle: 'Humedades por capilaridad, carcoma, vigas, tuberías de plomo y cuadros antiguos.',
      readingTime: '5 min',
      goldenRule: 'Una mano de pintura fresca en un piso o casa antigua no arregla una humedad: mira rodapiés, olores, esquinas bajas y junta de suelo.',
      keywords: ['casa usada', 'vicios ocultos', 'humedades', 'capilaridad', 'vigas', 'reforma'],
      sections: [
        {
          title: 'Qué revisar a fondo en casas de segunda mano',
          bullets: [
            'Humedades por capilaridad (en plantas bajas), condensación o filtración desde la cubierta.',
            'Vigas de madera (carcoma/termitas) o forjados antiguos en casas de pueblo.',
            'Tuberías antiguas de plomo/hierro, cuadro eléctrico sin diferencial y presencia de amianto (uralita).',
          ],
        },
        {
          title: 'Cómo documentar el estado real',
          bullets: [
            'Graba un vídeo con flash de sótano, patio, bajo cubierta y cuadro eléctrico.',
            'Si compras «a cuerpo cierto», documenta previamente qué problemas se han visto.',
          ],
        },
      ],
      checklist: [
        { label: 'Revisé bajos de paredes, esquinas y techos en busca de humedad' },
        { label: 'Comprobé el tipo de vigas, fontanería y antigüedad del cuadro eléctrico' },
        { label: 'Miré si existen cubiertas o depósitos de fibrocemento (uralita)' },
      ],
      script: {
        title: 'Pregunta directa sobre estado de la casa',
        text: '¿Cuándo se renovaron por última vez la instalación eléctrica, la fontanería y el tejado? ¿Ha tenido algún episodio de humedad o filtración?',
      },
    },
    {
      pillar: 'documentacion',
      shortTitle: 'Permisos de obra',
      title: 'Documentación y licencias antes de comprar una casa para reformar',
      subtitle: 'Obra menor vs mayor, fachada protegida, proyecto de arquitecto y libro del edificio.',
      readingTime: '5 min',
      goldenRule: 'Si la casa está en casco histórico o protegida, confirma ANTES de comprar qué te deja reformar el Ayuntamiento (ventanas, fachada, altura).',
      keywords: ['licencia obra', 'obra mayor', 'arquitecto', 'protegida', 'casco antiguo'],
      sections: [
        {
          title: 'Permisos y limitaciones que cambian el coste',
          bullets: [
            'Obra menor (acabados, baño, cocina) vs obra mayor (estructura, tejado, redistribución con muros de carga).',
            'Viviendas catalogadas: pueden exigir madera en ventanas o impedir cambiar el tejado.',
            'Revisa si existe ITE pendiente o requerimiento municipal abierto.',
          ],
        },
        {
          title: 'Comprobaciones previas al contrato',
          bullets: [
            'Nota Simple, Catastro, CEE y posibles servidumbres con casas medianeras.',
            'Confirma qué muros son de carga antes de prometerte una planta abierta.',
          ],
        },
      ],
      checklist: [
        { label: 'Consulté si la casa tiene protección patrimonial o de fachada' },
        { label: 'Diferencié si la reforma que planeo es obra menor o mayor' },
        { label: 'Comprobé estado de medianeras y posibles servidumbres vecinales' },
      ],
      script: {
        title: 'Consulta rápida para el Ayuntamiento',
        text: 'Me gustaría confirmar si la referencia catastral [X] está afectada por alguna protección arquitectónica o alineación urbanística antes de plantear una reforma integral.',
      },
    },
    {
      pillar: 'busqueda',
      shortTitle: 'Valorar la reforma',
      title: 'Cómo valorar si merece la pena comprar una casa usada para reformar',
      subtitle: 'Compara precio + reforma + margen frente a una casa ya lista para entrar.',
      readingTime: '5 min',
      goldenRule: 'Solo te compensa comprar para reformar si (precio + obra + 20 % imprevistos) queda claramente por debajo del valor de una vivienda reformada en la zona.',
      keywords: ['reforma', 'presupuesto', 'imprevistos', 'valorar', 'rentabilidad'],
      sections: [
        {
          title: 'Checklist de reforma por partidas',
          bullets: [
            'Demoliciones, fontanería, electricidad, climatización, ventanas y aislamiento térmico.',
            'Cocina y baños (las dos estancias con mayor coste por metro cuadrado).',
            'Rehabilitación de cubierta/fachada si procede, más tasas municipales (ICIO) y dirección técnica.',
          ],
        },
        {
          title: 'Cómo visitar con ventaja',
          bullets: [
            'Si ya sabes la obra que necesitas, lleva un contratista o arquitecto de confianza en la segunda visita.',
            'Pide dos presupuestos desglosados por partidas (no un número global a ojo).',
          ],
        },
      ],
      checklist: [
        { label: 'Estimé el coste real por partidas de obra, no solo una cifra a ojo' },
        { label: 'Añadí un 15 %–20 % extra para imprevistos típicos de casa antigua' },
        { label: 'Comparé el total con casas ya reformadas en el mismo entorno' },
      ],
      script: {
        title: 'Solicitud de segunda visita técnica',
        text: 'La casa me encaja mucho para reformar. ¿Podríamos concertar una segunda visita rápida con mi técnico/constructor para afinar el presupuesto antes de presentar la oferta?',
      },
    },
    {
      pillar: 'errores',
      shortTitle: 'Cuándo descartar',
      title: 'Señales para descartar una casa usada (o negociar una rebaja fuerte)',
      subtitle: 'Problemas estructurales graves, accesos sin luz ni desagüe y plazos de obra irreales.',
      readingTime: '4 min',
      goldenRule: 'Cuando ves grietas activas, vigas podridas o humedades graves desde el cimiento, el coste de arreglarlo suele superar la compra.',
      keywords: ['descartar', 'rebaja', 'negociar', 'grietas', 'cimientos'],
      sections: [
        {
          title: 'Banderas rojas difíciles de asumir',
          bullets: [
            'Grietas escalonadas en muros de carga o hundimientos visibles del suelo.',
            'Fachada interior húmeda permanentemente con salitre hasta más de 1 metro.',
            'Viviendas muy estrechas entre medianeras donde no entra maquinaria ni es fácil meter luz natural.',
          ],
        },
        {
          title: 'Cómo usar los defectos para negociar bien',
          bullets: [
            'Presenta presupuestos objetivos de las reparaciones urgentes (tejado, cuadro, ventanas).',
            'Prioriza estructura y envolvente antes que acabados estéticos.',
          ],
        },
      ],
      checklist: [
        { label: 'Descarté daños graves de cimentación o estructura no presupuestados' },
        { label: 'Ajusté mi oferta teniendo en cuenta obras obligatorias urgentes' },
        { label: 'Previsto tiempo real (y alquiler temporal si vivo fuera) durante la obra' },
      ],
      script: {
        title: 'Negociación con presupuesto de obra',
        text: 'Tras revisarlo con el técnico, la casa requiere intervenir en [cubierta / instalación eléctrica / ventanas] con un coste estimado de [X] €. Por eso planteamos ajustar la oferta a [Y] €.',
      },
    },
    {
      pillar: 'presupuesto',
      shortTitle: 'Compra + reforma',
      title: 'Financiación y presupuesto real de compra + reforma integral',
      subtitle: 'Cómo pagar la obra, licencias ICIO, IVA reducido del 10 % y colchón obligatorio.',
      readingTime: '4 min',
      goldenRule: 'La mayoría de hipotecas estándar financian la compra, no la reforma: calcula por separado el dinero líquido que necesitas para obra e impuestos.',
      keywords: ['hipoteca reforma', 'icio', 'iva 10', 'colchon', 'presupuesto obra'],
      sections: [
        {
          title: 'Gastos extra que suelen olvidarse',
          bullets: [
            'Licencia de obra / ICIO municipal (suele rondar el 2 %–5 % del presupuesto de ejecución).',
            'Honorarios de arquitecto/aparejador si hay obra mayor.',
            'Contenedor de escombros, mudanza, alta de suministros y alquiler puente mientras duran las obras.',
          ],
        },
        {
          title: 'Ahorro fiscal legal en reformas',
          bullets: [
            'Verifica si cumples requisitos de IVA reducido (10 %) en obras de renovación y reparación de vivienda.',
            'Consulta ayudas vigentes por mejora de eficiencia energética (ventanas, aislamiento, aerotermia).',
          ],
        },
      ],
      checklist: [
        { label: 'Separé claramente ahorros para entrada, impuestos y presupuesto de obra' },
        { label: 'Incluí licencia ICIO, proyecto técnico y colchón del 20 %' },
        { label: 'Consulté si puedo aplicar IVA reducido o subvenciones energéticas' },
      ],
      script: {
        title: 'Consulta al constructor sobre IVA y plazos',
        text: 'En el presupuesto desglosado, ¿puedes indicar plazos de ejecución por hitos de pago, si incluye licencias/escombros y qué tipo de IVA corresponde aplicar?',
      },
    },
  ],

  venta_vivienda: [
    {
      pillar: 'seguridad',
      shortTitle: 'Filtrar compradores',
      title: 'Cómo vender tu piso, casa o chalet particular de forma segura',
      subtitle: 'Evita curiosos, estafas con cheques/transferencias falsas y exclusivas que no necesitas.',
      readingTime: '4 min',
      goldenRule: 'Antes de enseñar tu casa en solitario, valida nombre, teléfono y si el comprador ya tiene financiación o ahorros reales.',
      keywords: ['vender', 'particular', 'comprador', 'seguridad', 'arras'],
      sections: [
        {
          title: 'Seguridad durante visitas y reserva',
          bullets: [
            'Confirma previamente si compra al contado o con hipoteca y su banco aproximado.',
            'No entregues llaves ni documentación original (DNI, escrituras) hasta la firma en notaría.',
            'Exige transferencia bancaria verificada o cheque bancario conformado en notaría.',
          ],
        },
        {
          title: 'Diferencia clave al vender chalet frente a piso',
          bullets: [
            'En chalet prepara un plano sencillo de parcela, pozo/riego y reformas realizadas para dar confianza.',
            'En piso destaca cuota de comunidad, altura, ascensor, orientación y estado de la finca.',
          ],
        },
      ],
      checklist: [
        { label: 'Cualifico al comprador (financiación/ahorros) antes de concertar visita' },
        { label: 'Recibo arras solo con contrato firmado e identificación completa' },
        { label: 'El pago final se confirma en notaría con cheque bancario o transferencia OMF' },
      ],
      script: {
        title: 'Filtro educado para compradores interesados',
        text: 'Gracias por tu interés en la vivienda. Para organizarnos mejor antes de la visita: ¿planeas comprar al contado o con hipoteca preaprobada, y qué plazo aproximado manejas?',
      },
    },
    {
      pillar: 'documentacion',
      shortTitle: 'Papeles para vender',
      title: 'Documentos obligatorios para vender tu vivienda o chalet sin retrasos',
      subtitle: 'CEE, Nota Simple, IBI, comunidad al día, cancelación registral de hipoteca y cédula.',
      readingTime: '5 min',
      goldenRule: 'Tener el Certificado Energético y los recibos listos desde el primer día acelera la venta y transmite seriedad para defender tu precio.',
      keywords: ['cee', 'nota simple', 'ibi', 'comunidad', 'cancelar hipoteca', 'vender'],
      sections: [
        {
          title: 'Carpeta del vendedor lista antes de publicar',
          bullets: [
            'Escritura original de compraventa/herencia y Nota Simple actualizada.',
            'Certificado de Eficiencia Energética (obligatorio ya para anunciar).',
            'Últimos recibos de IBI y certificado del administrador de estar al corriente en comunidad.',
          ],
        },
        {
          title: 'Si aún tienes hipoteca o es un chalet',
          bullets: [
            'Solicita al banco el certificado de deuda cero o saldo pendiente para cancelar el día de la firma.',
            'En chalet: revisa coincidencia Catastro-Registro y licencia de obras/piscina.',
          ],
        },
      ],
      checklist: [
        { label: 'Tengo Certificado Energético (CEE) en vigor antes de anunciar' },
        { label: 'Preparé escritura, último IBI y certificado de comunidad' },
        { label: 'Consulté con el banco el certificado de saldo hipotecario (si procede)' },
      ],
      script: {
        title: 'Mensaje al administrador para el certificado',
        text: 'Hola, voy a vender mi vivienda [dirección/puerta]. Necesito el certificado de estar al corriente de pagos de la comunidad y saber si existe alguna derrama aprobada pendiente.',
      },
    },
    {
      pillar: 'busqueda',
      shortTitle: 'Precio y presentación',
      title: 'Cómo fijar el precio y preparar tu casa para vender antes y mejor',
      subtitle: 'Valoración realista, fotos luminosas, orden y cómo responder ofertas a la baja.',
      readingTime: '5 min',
      goldenRule: 'Los anuncios que salen pasados de precio se «queman» en 3 semanas y acaban recibiendo ofertas mucho más bajas que un precio ajustado desde el día 1.',
      keywords: ['valorar', 'precio venta', 'fotos', 'home staging', 'negociar'],
      sections: [
        {
          title: 'Preparación con alto retorno y bajo coste',
          bullets: [
            'Despeja encimeras, abre persianas, quita objetos personales y haz fotos horizontales con luz natural.',
            'Repara pequeños detalles visibles (un grifo que gotea, una bombilla fundida, un tirador suelto).',
            'En chalets, fotografía jardín, piscina y fachada a media tarde con el césped y agua limpios.',
          ],
        },
        {
          title: 'Cómo fijar tu precio de salida',
          bullets: [
            'Compara cierres reales y competencia activa de tu misma calle o urbanización.',
            'Deja un pequeño margen realista de negociación (5 %–8 %), no un 25 % hinchado.',
          ],
        },
      ],
      checklist: [
        { label: 'Ajusté el precio según viviendas comparables reales de mi zona' },
        { label: 'Hice fotos claras, ordenadas y con luz natural en todas las estancias' },
        { label: 'Indiqué claramente metros, gastos de comunidad y estado real' },
      ],
      script: {
        title: 'Respuesta profesional a una oferta baja',
        text: 'Gracias por tu propuesta. El precio ya refleja las características y comparables reales de la zona, pero si tienes financiación lista y flexibilidad de fecha, podemos acercar posturas en torno a [X] €.',
      },
    },
    {
      pillar: 'errores',
      shortTitle: 'Errores al vender',
      title: 'Errores que frenan la venta de un piso o chalet (y cómo evitarlos)',
      subtitle: 'Ocultar derramas, fotos oscuras, no contestar rápido o firmar arras mal redactadas.',
      readingTime: '4 min',
      goldenRule: 'La transparencia sobre comunidad, reformas o estado técnico vende más rápido que esconder defectos que luego rompen la operación en notaría.',
      keywords: ['errores venta', 'derrama', 'arras', 'comision', 'exclusiva'],
      sections: [
        {
          title: 'Fallos frecuentes de vendedores particulares',
          bullets: [
            'No contestar llamadas o mensajes el mismo día (el comprador ya está viendo otro piso).',
            'Ocultar derramas aprobadas o metros no registrados en chalets hasta una semana antes de firmar.',
            'No especificar qué muebles o electrodomésticos quedan incluidos en el precio.',
          ],
        },
      ],
      checklist: [
        { label: 'Respondo consultas y organizo visitas agrupadas con rapidez' },
        { label: 'Aclaré qué muebles/electrodomésticos se quedan o se retiran' },
        { label: 'Revisé las condiciones de devolución antes de firmar cualquier reserva' },
      ],
      script: {
        title: 'Anexo claro sobre mobiliario incluido',
        text: 'En el precio acordado de compraventa se incluyen únicamente los elementos fijos (cocina, baños, climatización) y [lista concreta], quedando el resto retirado antes de la entrega de llaves.',
      },
    },
    {
      pillar: 'presupuesto',
      shortTitle: 'Impuestos al vender',
      title: 'Gastos e impuestos al vender una vivienda: plusvalía, IRPF y cancelación',
      subtitle: 'Calcula cuánto dinero te quedará limpio en la cuenta tras la escritura.',
      readingTime: '5 min',
      goldenRule: 'No hagas cuentas con el precio de venta bruto: resta plusvalía municipal, IRPF sobre ganancia (si aplica) y cancelación registral de hipoteca.',
      keywords: ['plusvalia', 'irpf', 'ganancia patrimonial', 'exencion', 'neto venta'],
      sections: [
        {
          title: 'Principales pagos del vendedor en España',
          bullets: [
            'Plusvalía municipal (IIVTNU): compara método objetivo vs ganancia real para elegir el menor.',
            'IRPF sobre ganancia patrimonial (19 %–28 %): existen exenciones si reinviertes en vivienda habitual o eres mayor de 65 años (vivienda habitual).',
            'Cancelación registral de hipoteca (si existía) y certificado energético.',
          ],
        },
        {
          title: 'Qué se prorratea el día de la venta',
          bullets: [
            'El IBI del año en curso suele repartirse proporcionalmente según la fecha de escritura.',
            'Cierra lecturas de luz, agua y gas el mismo día de entrega de llaves.',
          ],
        },
      ],
      checklist: [
        { label: 'Calculé la plusvalía municipal y posible IRPF antes de fijar mi mínimo' },
        { label: 'Incluí coste de cancelación registral si había hipoteca previa' },
        { label: 'Anoté lecturas de suministros el día exacto de la firma' },
      ],
      script: {
        title: 'Consulta rápida al asesor fiscal',
        text: 'Compré mi vivienda en [año] por [X] € (más gastos/reformas) y la vendo por [Y] €. ¿Puedes estimarme la plusvalía municipal y el IRPF neto o si aplico exención por reinversión?',
      },
    },
  ],

  garaje_parking: [
    {
      pillar: 'seguridad',
      shortTitle: 'Propiedad vs concesión',
      title: 'Cómo comprar o alquilar un garaje sin errores: propiedad vs concesión',
      subtitle: 'Comprueba titularidad real, duración de concesiones municipales y cargas registrales.',
      readingTime: '4 min',
      goldenRule: 'Asegúrate de si compras el pleno dominio en propiedad o solo un derecho de uso (concesión municipal de 30–50 años que caduca).',
      keywords: ['garaje', 'parking', 'concesion', 'plaza', 'nota simple'],
      sections: [
        {
          title: 'Diferencia enorme entre propiedad y concesión',
          bullets: [
            'Propiedad: finca registral propia (para siempre), se escritura e inscribe en el Registro.',
            'Concesión PAR / municipal: compras un derecho temporal; el Ayuntamiento fija condiciones y precio máximo de transmisión.',
            'Comprueba que la plaza coincide físicamente con el número plano del Registro.',
          ],
        },
      ],
      checklist: [
        { label: 'Confirmé si la plaza es en pleno dominio o concesión temporal' },
        { label: 'Comprobé el número real de la plaza en escritura y en el suelo' },
        { label: 'Verifiqué en la Nota Simple que no tiene cargas ni deudas' },
      ],
      script: {
        title: 'Pregunta clave antes de comprar un garaje',
        text: '¿La plaza es de propiedad en pleno dominio con finca registral independiente o concesión municipal? ¿Coincide el número pintado con el de la escritura?',
      },
    },
    {
      pillar: 'documentacion',
      shortTitle: 'Papeles de la plaza',
      title: 'Documentación y impuestos al comprar o alquilar una plaza de garaje',
      subtitle: 'IBI propio, cuotas de comunidad, IVA vs ITP y contratos de alquiler de garaje.',
      readingTime: '4 min',
      goldenRule: 'Si alquilas una plaza de garaje suelta (no vinculada a una vivienda), la operación lleva IVA (21 %) en lugar de estar exenta.',
      keywords: ['iva garaje', 'itp', 'ibi', 'comunidad', 'contrato garaje'],
      sections: [
        {
          title: 'Qué revisar en los papeles',
          bullets: [
            'En compra: Nota Simple, último recibo IBI y certificado de comunidad del garaje.',
            'En alquiler suelto: contrato claro con fianza, mando a distancia, horario y si incluye IVA.',
            'Comprueba si existe derrama pendiente de pintura, puerta automática o protección contra incendios.',
          ],
        },
      ],
      checklist: [
        { label: 'Revisé IBI anual, cuota trimestral de comunidad y posibles derramas' },
        { label: 'Confirmé si el alquiler suelto aplica IVA o si va vinculado a vivienda' },
        { label: 'Anoté entrega de mando/llave de acceso y su depósito' },
      ],
      script: {
        title: 'Consulta de comunidad y derramas',
        text: '¿Cuánto se paga de comunidad e IBI al año por la plaza? ¿Hay prevista alguna reforma en la puerta automática, rampa o iluminación?',
      },
    },
    {
      pillar: 'busqueda',
      shortTitle: 'Probar con tu coche',
      title: 'Cómo probar una plaza de garaje antes de pagar: medidas, rampa y cargador',
      subtitle: 'Prueba tu coche real, giro de rampa, columnas, altura de techo y punto de recarga.',
      readingTime: '4 min',
      goldenRule: 'Nunca compres ni alquiles una plaza por medidas «de catálogo»: baja con TU coche real, aparca y abre ambas puertas.',
      keywords: ['medidas', 'rampa', 'maniobra', 'cargador electrico', 'suv'],
      sections: [
        {
          title: 'Pruebas físicas en 5 minutos',
          bullets: [
            'Prueba entrada y salida en la rampa (bajos de coche bajo, espejos, radio de giro).',
            'Mira si puedes abrir cómodamente la puerta del conductor sin golpear columna o vecino.',
            'Comprueba humedad/goteras en el techo (dañan la pintura) y señal de móvil/mando.',
          ],
        },
        {
          title: 'Coche eléctrico (punto de recarga)',
          bullets: [
            'En garajes comunitarios puedes instalar tu cargador informando previamente por escrito a la comunidad (Ley de Propiedad Horizontal).',
            'Comprueba distancia al cuarto de contadores: cuanto más cerca, más barata la instalación.',
          ],
        },
      ],
      checklist: [
        { label: 'Metí mi coche real y comprobé giro de rampa y apertura de puertas' },
        { label: 'Revisé techo por goteras/filtraciones y ancho útil entre columnas' },
        { label: 'Miré dónde está el cuarto de contadores por si instalo cargador' },
      ],
      script: {
        title: 'Solicitud de prueba rápida',
        text: 'Antes de confirmar la plaza, ¿puedo bajar un minuto con mi coche para probar la maniobra en la rampa y el espacio real de apertura de puertas?',
      },
    },
    {
      pillar: 'errores',
      shortTitle: 'Errores habituales',
      title: 'Errores típicos en plazas de parking y garajes comunitarios',
      subtitle: 'Plazas «coche y moto» imposibles, ascensores montacoches averiados y vados.',
      readingTime: '3 min',
      goldenRule: 'Desconfía de las plazas con montacoches en edificios antiguos: sus averías y cuotas de mantenimiento suelen ser elevadas.',
      keywords: ['montacoches', 'columna', 'vado', 'inundable', 'moto'],
      sections: [
        {
          title: 'Qué suele dar problemas después',
          bullets: [
            'Plazas vendidas para «coche grande» donde solo entra un utilitario de 3,80 m.',
            'Sótano -3 o -4 con riesgo de inundación o maniobras muy estrechas.',
            'Vecino que suele invadir la línea porque la suya también es estrecha.',
          ],
        },
      ],
      checklist: [
        { label: 'Comprobé el nivel de sótano y posibles antecedentes de humedad/agua' },
        { label: 'Verifiqué si hay montacoches o puerta muy estrecha' },
        { label: 'Confirmé si el vecino respeta las líneas pintadas de la plaza' },
      ],
      script: {
        title: 'Pregunta práctica al vendedor',
        text: '¿Qué coche aparca habitualmente aquí? ¿Ha habido alguna avería frecuente en la puerta automática o en el montacoches?',
      },
    },
    {
      pillar: 'presupuesto',
      shortTitle: 'Rentabilidad y gastos',
      title: 'Gastos anuales y rentabilidad real al invertir en un garaje',
      subtitle: 'Calcula rentabilidad neta restando comunidad, IBI, vacíos y mantenimiento.',
      readingTime: '3 min',
      goldenRule: 'Resta siempre comunidad + IBI + 1 mes vacío al año antes de comparar la rentabilidad de un garaje con otra inversión.',
      keywords: ['rentabilidad', 'inversion', 'gastos', 'comunidad', 'ibi'],
      sections: [
        {
          title: 'Cálculo sencillo de rentabilidad neta',
          bullets: [
            'Ejemplo: plaza de 18.000 € + 2.000 € gastos = 20.000 €. Alquiler 90 €/mes = 1.080 €/año.',
            'Menos 240 € comunidad e IBI = 840 €/año netos → 4,2 % neto aproximado.',
          ],
        },
      ],
      checklist: [
        { label: 'Incluí ITP, notaría y registro en la inversión total real' },
        { label: 'Resté IBI y cuotas anuales de comunidad para ver el rendimiento neto' },
        { label: 'Comprobé demanda real de aparcamiento en un radio de 250 m' },
      ],
      script: {
        title: 'Consulta de alquiler medio de la zona',
        text: '¿Sabes en cuánto se están alquilando actualmente plazas similares en esta misma planta o finca?',
      },
    },
  ],

  terreno_parcela: [
    {
      pillar: 'seguridad',
      shortTitle: 'Clasificación del suelo',
      title: 'Cómo comprar un terreno, parcela o solar sin comprar suelo no edificable',
      subtitle: 'Diferencia entre urbano, urbanizable y rústico, y por qué la cédula urbanística manda.',
      readingTime: '6 min',
      goldenRule: 'Nunca compres un terreno fiándote de «aquí pronto van a dejar construir»: pide la Cédula Urbanística oficial en el Ayuntamiento antes de pagar arras.',
      keywords: ['terreno', 'parcela', 'solar', 'urbano', 'urbanizable', 'rustico', 'edificable'],
      sections: [
        {
          title: 'Los 3 tipos de suelo que cambian todo',
          bullets: [
            'Suelo urbano consolidado: el único listo para pedir licencia y construir si cumple parámetros.',
            'Suelo urbanizable: requiere plan parcial y fuertes costes de urbanización (aceras, luz, saneamiento).',
            'Suelo rústico: normalmente prohibido construir vivienda salvo excepciones estrictas (ej.: gran extensión o uso agrario).',
          ],
        },
      ],
      checklist: [
        { label: 'Solicité informe/cédula urbanística en el Ayuntamiento' },
        { label: 'Comprobé edificabilidad máxima, alturas, retranqueos y uso permitido' },
        { label: 'Confirmé si existe alguna expropiación o afección de carretera/línea eléctrica' },
      ],
      script: {
        title: 'Consulta obligatoria al vendedor del terreno',
        text: '¿Dispones de cédula o certificado urbanístico reciente que acredite la clasificación del suelo y qué metros exactos se pueden construir?',
      },
    },
    {
      pillar: 'documentacion',
      shortTitle: 'Topográfico y geotécnico',
      title: 'Documentación clave para terrenos: Catastro, topográfico, geotécnico y cargas',
      subtitle: 'Verifica cabida real, lindes, servidumbres de paso, riego y riesgos del subsuelo.',
      readingTime: '5 min',
      goldenRule: 'Un terreno en pendiente o con roca/arcilla expansiva puede encarecer la cimentación entre 20.000 y 60.000 €.',
      keywords: ['topografico', 'geotecnico', 'catastro', 'servidumbres', 'lindes'],
      sections: [
        {
          title: 'Estudios antes de edificar',
          bullets: [
            'Levantamiento topográfico: confirma metros reales, desniveles y posición exacta de lindes.',
            'Estudio geotécnico: revela si el suelo resiste bien o requiere pilotaje especial.',
            'Nota Simple: revisa servidumbres de paso, acequias, líneas aéreas o embargos.',
          ],
        },
      ],
      checklist: [
        { label: 'Contrasté metros de Registro con plano de Catastro' },
        { label: 'Revisé posibles servidumbres de paso, aguas o tendidos eléctricos' },
        { label: 'Preví topográfico y estudio geotécnico antes de cerrar el proyecto' },
      ],
      script: {
        title: 'Petición de documentos del solar',
        text: '¿Me podéis enviar Nota Simple, referencia catastral y, si existe, levantamiento topográfico o informe geotécnico anterior?',
      },
    },
    {
      pillar: 'busqueda',
      shortTitle: 'Agua, luz y accesos',
      title: 'Cómo comprobar acometidas de agua, luz, alcantarillado y acceso rodado',
      subtitle: 'Una parcela barata sin servicios puede salir más cara que una urbana terminada.',
      readingTime: '5 min',
      goldenRule: 'Pregunta en la compañía eléctrica y de agua el coste real de traer la acometida a pie de parcela: puede ir de 1.500 € a más de 30.000 €.',
      keywords: ['acometidas', 'agua', 'luz', 'alcantarillado', 'acceso', 'fibra'],
      sections: [
        {
          title: 'Checklist de urbanización real',
          bullets: [
            '¿Hay farolas, aceras, red de saneamiento, agua potable y caja eléctrica en la linde?',
            'Acceso rodado apto para camión de hormigón y grúa durante la obra.',
            'Orientación solar, viento dominante y posibles sombras de edificios o montes cercanos.',
          ],
        },
      ],
      checklist: [
        { label: 'Comprobé puntos reales de agua, luz y alcantarillado a pie de parcela' },
        { label: 'Verifiqué acceso de vehículos pesados para construir' },
        { label: 'Revisé orientación solar y desniveles de evacuación de lluvia' },
      ],
      script: {
        title: 'Consulta de suministros del solar',
        text: '¿Las acometidas de luz, agua, alcantarillado y fibra llegan ya a pie de parcela o requieren extensión desde otra calle?',
      },
    },
    {
      pillar: 'errores',
      shortTitle: 'Errores que impiden construir',
      title: 'Errores críticos al comprar parcelas y solares urbanos o rústicos',
      subtitle: 'Ignorar retranqueos, árboles protegidos, ramblas o cuotas de reparcelación.',
      readingTime: '4 min',
      goldenRule: 'Que una parcela se llame «urbanizable» no significa que puedas pedir licencia mañana: exige proyecto de urbanización aprobado.',
      keywords: ['retranqueos', 'inundable', 'rambla', 'reparcelacion', 'arboles'],
      sections: [
        {
          title: 'Sorpresas habituales en terrenos',
          bullets: [
            'Parcela demasiado estrecha que tras aplicar retranqueos deja un ancho imposible para casa.',
            'Proximidad a barrancos, cauces o zonas inundables con prohibición de construir.',
            'Cuotas de urbanización pendientes del agente urbanizador.',
          ],
        },
      ],
      checklist: [
        { label: 'Verifiqué ancho útil restante tras aplicar retranqueos municipales' },
        { label: 'Comprobé cartografía oficial de zonas inundables / ramblas' },
        { label: 'Aseguré que no existen cargas de urbanización pendientes' },
      ],
      script: {
        title: 'Pregunta sobre cargas urbanísticas',
        text: '¿La parcela está totalmente urbanizada y libre de cuotas de reparcelación o derramas pendientes con el Ayuntamiento o agente urbanizador?',
      },
    },
    {
      pillar: 'presupuesto',
      shortTitle: 'Costes e impuestos',
      title: 'Impuestos y costes ocultos al comprar un terreno (ITP o IVA 21 %)',
      subtitle: 'Diferencia clave si vende particular (ITP) o empresa/promotor (IVA 21 % + AJD).',
      readingTime: '4 min',
      goldenRule: 'Si le compras el solar a una empresa o promotor, pagas 21 % de IVA + AJD (mucho más alto que el 10 % de una vivienda nueva).',
      keywords: ['iva 21', 'itp', 'ajd', 'impuestos terreno', 'cerramiento'],
      sections: [
        {
          title: 'Diferencia fiscal según quién venda',
          bullets: [
            'Vendedor particular: tributa por ITP según comunidad autónoma.',
            'Vendedor empresa / sociedad: tributa normalmente por IVA (21 %) + AJD.',
            'Suma también cerramiento/vallado, desbroce, topográfico, geotécnico y tasas municipales.',
          ],
        },
      ],
      checklist: [
        { label: 'Confirmé si el vendedor es particular (ITP) o empresa (IVA 21 % + AJD)' },
        { label: 'Incluí vallado, limpieza, acometidas y estudios previos en el presupuesto' },
        { label: 'Comprobé financiación de suelo (los bancos financian menos % que en vivienda)' },
      ],
      script: {
        title: 'Confirmación fiscal antes de ofertar',
        text: '¿La parcela pertenece a un particular o a una sociedad mercantil? Necesitamos confirmarlo para calcular correctamente si aplica ITP o IVA.',
      },
    },
  ],

  local_nave_oficina: [
    {
      pillar: 'seguridad',
      shortTitle: 'Licencia y actividad',
      title: 'Cómo comprar o alquilar un local, nave u oficina con licencia viable',
      subtitle: 'Compatibilidad urbanística, salida de humos, insonorización y prohibiciones de comunidad.',
      readingTime: '6 min',
      goldenRule: 'Antes de firmar un local o nave, confirma por escrito con un ingeniero y el Ayuntamiento que TU actividad exacta está permitida en ese espacio.',
      keywords: ['local', 'nave', 'oficina', 'licencia actividad', 'salida humos', 'insonorizacion'],
      sections: [
        {
          title: 'Filtros imprescindibles según tipo',
          bullets: [
            'Local comercial / hostelería: salida de humos hasta cubierta, insonorización, aseo adaptado y licencia de terraza.',
            'Nave industrial: altura libre, resistencia del suelo, puerta de tráiler, normativa contraincendios y potencia trifásica.',
            'Oficina: climatización independiente, fibra simétrica, accesibilidad y permiso estatutario para recibir clientes.',
          ],
        },
      ],
      checklist: [
        { label: 'Verifiqué compatibilidad urbanística de mi actividad exacta' },
        { label: 'Confirmé que los estatutos de la comunidad no prohíben mi negocio' },
        { label: 'Comprobé salida de humos, accesibilidad o carga/descarga según necesite' },
      ],
      script: {
        title: 'Pregunta previa para un local comercial',
        text: '¿Qué actividad tenía licencia anterior en este local y dispone de salida de humos a cubierta o autorización de la comunidad para instalarla?',
      },
    },
    {
      pillar: 'documentacion',
      shortTitle: 'Contrato y fianza 2 meses',
      title: 'Documentación y contratos comerciales: fianza de 2 meses, IVA y traspasos',
      subtitle: 'Uso distinto de vivienda, retención de IRPF, carencia de obra y estatutos.',
      readingTime: '5 min',
      goldenRule: 'En alquileres de local, nave u oficina la fianza legal obligatoria es de 2 mensualidades y la renta lleva IVA (21 %) más retención según corresponda.',
      keywords: ['fianza 2 meses', 'iva 21', 'irpf', 'traspaso', 'carencia', 'contrato local'],
      sections: [
        {
          title: 'Puntos críticos en contratos comerciales',
          bullets: [
            'Fianza legal de 2 meses + posibles garantías adicionales acordadas entre partes.',
            'Cláusula de carencia de renta (1 a 3 meses gratis) mientras ejecutas la obra y tramitas licencia.',
            'Condición resolutoria si el Ayuntamiento deniega la licencia de actividad por causas del inmueble.',
          ],
        },
        {
          title: 'Si hay traspaso de negocio',
          bullets: [
            'Audita deudas previas con Seguridad Social, Hacienda, proveedores y licencia vigente.',
          ],
        },
      ],
      checklist: [
        { label: 'Revisé fianza (2 meses), IVA (21 %) y posible retención de IRPF' },
        { label: 'Negocié carencia de alquiler durante el periodo de reforma/licencia' },
        { label: 'Incluí cláusula si la licencia se deniega por defecto estructural del local' },
      ],
      script: {
        title: 'Propuesta de carencia para adaptar el local',
        text: 'Para adaptar el local a nuestra actividad y tramitar la licencia, necesitamos [X] meses de carencia de renta desde la firma. Si encaja, avanzamos esta semana.',
      },
    },
    {
      pillar: 'busqueda',
      shortTitle: 'Ubicación y potencia',
      title: 'Cómo valorar ubicación, paso de clientes, escaparate y potencia eléctrica',
      subtitle: 'Afluencia real por franja horaria, aparcamiento, luz natural y accesos logísticos.',
      readingTime: '4 min',
      goldenRule: 'Siéntate enfrente del local a tres horas distintas (mañana, mediodía y tarde) y cuenta cuánta gente real pasa por tu acera.',
      keywords: ['ubicacion', 'escaparate', 'afluencia', 'potencia', 'trifasica', 'logistica'],
      sections: [
        {
          title: 'Comprobaciones prácticas de negocio',
          bullets: [
            'Visibilidad de fachada/escaparate, ancho de acera y competencia directa en 200 m.',
            'En naves: radio de giro de camiones, muelle de carga y seguridad del polígono de noche.',
            'Potencia eléctrica contratada (monofásica o trifásica) y boletín eléctrico vigente.',
          ],
        },
      ],
      checklist: [
        { label: 'Analicé el flujo peatonal o de vehículos en distintos horarios' },
        { label: 'Comprobé escaparate, rótulo permitido y aparcamiento cercano' },
        { label: 'Revisé boletín eléctrico, potencia instalada y salida de agua' },
      ],
      script: {
        title: 'Consulta técnica rápida',
        text: '¿Qué potencia eléctrica tiene instalada actualmente (monofásica o trifásica) y qué normativa contraincendios o de ruido tiene ya certificada?',
      },
    },
    {
      pillar: 'errores',
      shortTitle: 'Riesgos de adecuación',
      title: 'Errores caros al alquilar o comprar locales, naves y oficinas',
      subtitle: 'Subestimar insonorización, obra de accesibilidad, baños adaptados o cláusulas de salida.',
      readingTime: '4 min',
      goldenRule: 'Adecuar un local en bruto (suelo, techo, baño adaptado, clima, electricidad e insonorización) puede costar fácilmente 600–1.200 €/m².',
      keywords: ['en bruto', 'baño adaptado', 'accesibilidad', 'insonorizacion', 'salida'],
      sections: [
        {
          title: 'Costes sorpresa frecuentes',
          bullets: [
            'Baño adaptado para personas con movilidad reducida y rampa de acceso desde la calle.',
            'Sistemas de extinción contraincendios en naves o aislamiento acústico en locales.',
            'Penalizaciones duras si el negocio no funciona y quieres salir antes del año 3 o 5.',
          ],
        },
      ],
      checklist: [
        { label: 'Estimé el coste real de adecuación y licencia antes de firmar' },
        { label: 'Comprobé requisitos de baño adaptado y accesibilidad de entrada' },
        { label: 'Negocié cláusula de salida razonable con preaviso si necesito cesar' },
      ],
      script: {
        title: 'Cláusula de salida flexible',
        text: 'Para mayor equilibrio, proponemos poder desistir tras el primer año avisando con 2 meses de antelación, o dejar pactada una penalización máxima acotada.',
      },
    },
    {
      pillar: 'presupuesto',
      shortTitle: 'Costes y tesorería',
      title: 'Presupuesto total de arranque: renta/compra + fianza + obra + licencia',
      subtitle: 'Calcula tu tesorería real de los 6 primeros meses sin quedarte sin liquidez.',
      readingTime: '4 min',
      goldenRule: 'Además de la fianza y la reforma, guarda al menos 6 meses de gastos fijos (alquiler, luz, autónomos/personal) como colchón de arranque.',
      keywords: ['presupuesto negocio', 'tesoreria', 'licencia', 'comunidad', 'ibi'],
      sections: [
        {
          title: 'Desglose realista inicial',
          bullets: [
            'Entrada: 2 meses fianza + primer mes + posible garantía adicional.',
            'Proyecto técnico de ingeniero, tasas de licencia de actividad y seguros obligatorios (RC).',
            'En compra: revisa si se aplica IVA con inversión del sujeto pasivo (entre empresas) o ITP.',
          ],
        },
      ],
      checklist: [
        { label: 'Calculé fianza, carencia, obra, tasas de licencia y seguro RC' },
        { label: 'Verifiqué si IBI y comunidad los asume la propiedad o el inquilino' },
        { label: 'Dispongo de colchón de liquidez para los primeros meses' },
      ],
      script: {
        title: 'Confirmación de gastos de comunidad e IBI',
        text: '¿El importe mensual indicado incluye gastos de comunidad e IBI, o se repercuten aparte en factura?',
      },
    },
  ],

  trastero: [
    {
      pillar: 'seguridad',
      shortTitle: 'Humedad y seguridad',
      title: 'Cómo elegir un trastero seguro y libre de humedades o robos',
      subtitle: 'Puerta blindada, ventilación, vigilancia 24h y seguro para evitar pérdidas.',
      readingTime: '3 min',
      goldenRule: 'Mira siempre las esquinas inferiores y el techo en busca de salitre o tuberías generales: una fuga puede arruinar todo lo que guardes.',
      keywords: ['trastero', 'humedad', 'robo', 'seguridad', 'seguro'],
      sections: [
        {
          title: 'Qué revisar en seguridad y conservación',
          bullets: [
            'Cámaras, acceso con código/llave electrónica, iluminación automática y puerta reforzada.',
            'Ventilación real (rejillas) y ausencia de olor a moho o humedad.',
            'Evita tuberías bajantes o cuadros generales justo encima del techo del trastero.',
          ],
        },
      ],
      checklist: [
        { label: 'Revisé ausencia de humedades, moho o tuberías sobre el techo' },
        { label: 'Comprobé cerradura, ventilación y cámaras de acceso' },
        { label: 'Valoré seguro de contenido si guardaré material de valor' },
      ],
      script: {
        title: 'Pregunta de seguridad y acceso',
        text: '¿El trastero tiene acceso 24 horas con mando/llave propia? ¿Se ha producido alguna humedad o incidencia en el sótano últimamente?',
      },
    },
    {
      pillar: 'documentacion',
      shortTitle: 'Escritura vs anejo',
      title: 'Documentación de un trastero: escritura independiente o anejo a piso',
      subtitle: 'Qué comprobar en la Nota Simple, división horizontal, comunidad y contrato.',
      readingTime: '3 min',
      goldenRule: 'Solo puedes vender o alquilar un trastero por separado con libertad si figura como finca registral independiente (no como anejo inseparable de un piso).',
      keywords: ['anejo', 'escritura', 'finca registral', 'iva trastero', 'contrato'],
      sections: [
        {
          title: 'Claves legales sencillas',
          bullets: [
            'Revisa Nota Simple para confirmar metros útiles, número exacto y si es finca independiente.',
            'Comprueba si tiene cuota propia de comunidad e IBI.',
            'En alquiler independiente, suele aplicarse IVA (21 %) si no va vinculado a vivienda.',
          ],
        },
      ],
      checklist: [
        { label: 'Verifiqué si es finca registral independiente o anejo' },
        { label: 'Comprobé que el número de puerta coincide con la escritura' },
        { label: 'Aclaré IVA, fianza y entrega de llaves en el contrato' },
      ],
      script: {
        title: 'Consulta registral rápida',
        text: '¿El trastero tiene escritura y referencia catastral independiente o es anejo vinculado a alguna vivienda de la finca?',
      },
    },
    {
      pillar: 'busqueda',
      shortTitle: 'Tamaño y carga',
      title: 'Cómo medir bien un trastero y comprobar acceso para cajas o muebles',
      subtitle: 'Altura libre, pasillos, ascensor de carga y zona para parar con el coche.',
      readingTime: '3 min',
      goldenRule: 'Un trastero de 4 m² con 3 metros de altura y buenas estanterías cabe casi el doble que uno de 5 m² bajo escalera.',
      keywords: ['metros', 'altura', 'estanterias', 'ascensor', 'carga'],
      sections: [
        {
          title: 'Qué probar antes de pagar',
          bullets: [
            'Mide largo × ancho × altura real (ojo con techos inclinados o vigas bajas).',
            'Comprueba si puedes acercar el coche o furgoneta y si hay carrito o ascensor.',
            'Verifica si tiene enchufe propio o luz comunitaria temporizada.',
          ],
        },
      ],
      checklist: [
        { label: 'Medí largo, ancho y altura útil real (sin contar vigas)' },
        { label: 'Comprobé pasillos y ascensor para meter muebles o bicicletas' },
        { label: 'Revisé si puedo parar unos minutos con el coche para descargar' },
      ],
      script: {
        title: 'Consulta práctica de acceso',
        text: '¿Se puede llegar con ascensor desde el garaje o la calle hasta el trastero para cargar cómodamente cajas y bicis?',
      },
    },
    {
      pillar: 'errores',
      shortTitle: 'Errores frecuentes',
      title: 'Errores comunes al comprar o alquilar un trastero',
      subtitle: 'Guardar materiales prohibidos, ignorar derramas o elegir un sótano inundable.',
      readingTime: '3 min',
      goldenRule: 'Nunca guardes bombonas, gasolina, baterías dañadas ni objetos pegados al suelo: usa palés o estanterías metálicas.',
      keywords: ['inundacion', 'prohibido', 'derrama', 'palés'],
      sections: [
        {
          title: 'Qué evitar desde el primer día',
          bullets: [
            'No dejes cajas de cartón directamente sobre el suelo (usa estanterías o plástico).',
            'Revisa que no existan deudas de comunidad ni prohibición de acceso en ciertos horarios.',
            'En urbanizaciones, confirma si los vecinos tienen derecho de uso restringido.',
          ],
        },
      ],
      checklist: [
        { label: 'No guardo sustancias inflamables ni alimentos perecederos' },
        { label: 'Elevo las cajas del suelo con estanterías o bases plásticas' },
        { label: 'Confirmé horarios y normas de la comunidad' },
      ],
      script: {
        title: 'Pregunta sobre normas de uso',
        text: '¿Existen restricciones de horario o normas de la comunidad sobre carga/descarga o qué objetos guardar en el trastero?',
      },
    },
    {
      pillar: 'presupuesto',
      shortTitle: 'Costes y rendimiento',
      title: 'Gastos fijos y rentabilidad real de comprar un trastero',
      subtitle: 'Comunidad, IBI, demanda en zonas con pisos sin espacio y rendimiento neto.',
      readingTime: '3 min',
      goldenRule: 'Los trasteros tienen muy poco desgaste, pero asegúrate de que la comunidad e IBI no se coman más del 20 %–25 % de la renta anual.',
      keywords: ['rentabilidad', 'gastos', 'comunidad', 'ibi', 'inversion'],
      sections: [
        {
          title: 'Números rápidos antes de comprar',
          bullets: [
            'Ejemplo: trastero de 8.000 € + gastos = 9.000 €. Alquiler 65 €/mes = 780 €/año.',
            'Resta comunidad + IBI (~150 €/año) = 630 €/año netos (~7 % neto aproximado si está bien ubicado).',
          ],
        },
      ],
      checklist: [
        { label: 'Incluí impuestos y notaría en el coste total de compra' },
        { label: 'Resté IBI y comunidad anual para calcular la rentabilidad neta' },
        { label: 'Confirmé que en la zona hay edificios antiguos sin trasteros' },
      ],
      script: {
        title: 'Pregunta de gastos anuales',
        text: '¿Cuál es exactamente el recibo anual de IBI y la cuota de comunidad de este trastero?',
      },
    },
  ],
};

function buildCatalog(): PropertyGuideItem[] {
  const result: PropertyGuideItem[] = [];
  for (const cat of GUIDE_CATEGORIES) {
    const specs = RAW_GUIDES_BY_CATEGORY[cat.id];
    for (const spec of specs) {
      const pillarMeta = PILLAR_META[spec.pillar];
      const guideId = `${cat.id}:${spec.pillar}`;
      result.push({
        id: guideId,
        categoryId: cat.id,
        categoryLabel: cat.label,
        categoryShortLabel: cat.shortLabel,
        operation: cat.operation,
        operationLabel: cat.operationLabel,
        pillar: spec.pillar,
        pillarLabel: pillarMeta.label,
        accent: pillarMeta.accent,
        title: spec.title,
        shortTitle: spec.shortTitle,
        subtitle: spec.subtitle,
        readingTime: spec.readingTime,
        goldenRule: spec.goldenRule,
        keywords: Array.from(
          new Set([...cat.keywords, ...spec.keywords, spec.pillar, cat.operation])
        ),
        sections: spec.sections,
        checklist: spec.checklist.map((item, idx) => ({
          id: `${guideId}:c${idx + 1}`,
          label: item.label,
          hint: item.hint,
        })),
        script: spec.script,
      });
    }
  }
  return result;
}

export const PROPERTY_GUIDES_CATALOG: ReadonlyArray<PropertyGuideItem> = buildCatalog();

export function getGuidesByCategory(categoryId: GuideCategoryId): PropertyGuideItem[] {
  return PROPERTY_GUIDES_CATALOG.filter((g) => g.categoryId === categoryId);
}

export function normalizeGuideSearchText(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SYNONYM_EXPANSION: Readonly<Record<string, string[]>> = {
  chale: ['chalet', 'casa'],
  chalet: ['chale', 'casa', 'rustico', 'independiente'],
  rustico: ['rustica', 'campo', 'chalet', 'finca'],
  rustica: ['rustico', 'campo', 'chalet', 'finca'],
  piso: ['vivienda', 'urbano', 'apartamento'],
  apartamento: ['piso', 'vivienda'],
  estudio: ['piso', 'vivienda'],
  atico: ['piso', 'vivienda'],
  duplex: ['piso', 'vivienda'],
  parking: ['garaje', 'plaza'],
  plaza: ['garaje', 'parking'],
  solar: ['terreno', 'parcela'],
  parcela: ['terreno', 'solar'],
  terreno: ['parcela', 'solar', 'suelo'],
  oficina: ['local', 'nave'],
  nave: ['local', 'oficina'],
  alquilar: ['alquiler'],
  comprar: ['compra'],
  vender: ['venta'],
  reforma: ['reformar', 'casa usada'],
  reformar: ['reforma', 'casa usada'],
  habitaciones: ['habitacion'],
  garajes: ['garaje', 'parking'],
  terrenos: ['terreno', 'parcela'],
  locales: ['local'],
  chalets: ['chalet'],
  pisos: ['piso'],
  casas: ['casa'],
  trasteros: ['trastero'],
};

export function searchPropertyGuides(
  query: string,
  options?: {
    categoryId?: GuideCategoryId | 'todas';
    operation?: GuideOperationFilter;
  }
): PropertyGuideItem[] {
  const categoryFilter = options?.categoryId || 'todas';
  const opFilter = options?.operation || 'todas';
  const normalizedQuery = normalizeGuideSearchText(query);
  const rawTokens = normalizedQuery ? normalizedQuery.split(' ').filter(Boolean) : [];

  const filteredByFacet = PROPERTY_GUIDES_CATALOG.filter((guide) => {
    if (categoryFilter !== 'todas' && guide.categoryId !== categoryFilter) {
      return false;
    }
    if (opFilter !== 'todas') {
      if (guide.operation === 'mixta') {
        if (opFilter === 'venta') return false;
      } else if (guide.operation !== opFilter) {
        return false;
      }
    }
    return true;
  });

  if (rawTokens.length === 0) {
    return filteredByFacet;
  }

  const scored: Array<{ guide: PropertyGuideItem; score: number }> = [];

  for (const guide of filteredByFacet) {
    const titleNorm = normalizeGuideSearchText(guide.title);
    const catNorm = normalizeGuideSearchText(`${guide.categoryLabel} ${guide.categoryShortLabel}`);
    const opNorm = normalizeGuideSearchText(guide.operationLabel);
    const subNorm = normalizeGuideSearchText(guide.subtitle);
    const kwNorm = normalizeGuideSearchText(guide.keywords.join(' '));
    const secNorm = normalizeGuideSearchText(
      guide.sections.map((s) => `${s.title} ${s.bullets.join(' ')}`).join(' ')
    );
    const fullHaystack = `${titleNorm} ${catNorm} ${opNorm} ${subNorm} ${kwNorm} ${secNorm}`;

    let totalScore = 0;
    let allMatched = true;

    for (const token of rawTokens) {
      const candidates = [token, ...(SYNONYM_EXPANSION[token] || [])];
      let bestTokenScore = 0;

      for (const c of candidates) {
        const isExact = c === token;
        const boost = isExact ? 1 : 0.72;
        if (titleNorm.includes(c)) bestTokenScore = Math.max(bestTokenScore, 10 * boost);
        else if (catNorm.includes(c)) bestTokenScore = Math.max(bestTokenScore, 9 * boost);
        else if (opNorm.includes(c)) bestTokenScore = Math.max(bestTokenScore, 7 * boost);
        else if (kwNorm.includes(c)) bestTokenScore = Math.max(bestTokenScore, 6 * boost);
        else if (subNorm.includes(c)) bestTokenScore = Math.max(bestTokenScore, 4 * boost);
        else if (fullHaystack.includes(c)) bestTokenScore = Math.max(bestTokenScore, 2 * boost);
      }

      if (bestTokenScore === 0) {
        allMatched = false;
        break;
      }
      totalScore += bestTokenScore;
    }

    if (allMatched) {
      scored.push({ guide, score: totalScore });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((item) => item.guide);
}

function escapeHtml(text: string): string {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildPrintableCatalogGuideHtml(
  guide: PropertyGuideItem,
  checks: Readonly<Record<string, boolean>> = {},
  logoSrc = '/assets/aistudio/image_99db041c.png'
): string {
  const sectionsHtml = guide.sections
    .map(
      (s) => `
      <section style="margin-top:20px;padding:16px;border:1px solid #dbe3ee;border-radius:12px;">
        <h2 style="margin:0 0 10px;font-size:15px;color:#06143d;">${escapeHtml(s.title)}</h2>
        <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.55;color:#273b53;">
          ${s.bullets.map((b) => `<li style="margin-bottom:6px;">${escapeHtml(b)}</li>`).join('')}
        </ul>
      </section>`
    )
    .join('');

  const checklistHtml = guide.checklist
    .map((item) => {
      const done = Boolean(checks[item.id]);
      return `<li style="margin-bottom:6px;list-style:none;">
        <span style="display:inline-block;width:14px;height:14px;border:1.5px solid ${done ? '#0b7a4b' : '#94a3b8'};background:${done ? '#0b7a4b' : '#fff'};color:#fff;font-size:10px;line-height:12px;text-align:center;border-radius:3px;margin-right:8px;">${done ? '✓' : ''}</span>
        <span style="font-size:13px;color:${done ? '#065f46' : '#0f2342'};${done ? 'text-decoration:line-through;' : ''}">${escapeHtml(item.label)}</span>
      </li>`;
    })
    .join('');

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(guide.title)} — RastreaPisos</title>
</head>
<body style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:780px;margin:28px auto;padding:0 20px;color:#0f2342;">
  <header style="display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #06143d;padding-bottom:14px;">
    <div>
      <p style="margin:0;font-size:11px;font-weight:700;text-transform:uppercase;color:#ff4d36;letter-spacing:.04em;">${escapeHtml(guide.categoryLabel)} · ${escapeHtml(guide.operationLabel)} · ${escapeHtml(guide.pillarLabel)}</p>
      <h1 style="margin:4px 0 0;font-size:21px;color:#06143d;">${escapeHtml(guide.title)}</h1>
      <p style="margin:6px 0 0;font-size:13px;color:#5c6f84;">${escapeHtml(guide.subtitle)}</p>
    </div>
    <img src="${escapeHtml(logoSrc)}" alt="RastreaPisos" style="height:36px;width:auto;margin-left:16px;" />
  </header>

  <div style="margin-top:18px;padding:14px 16px;background:#fffbeb;border:1px solid #fcd34d;border-radius:10px;font-size:13px;color:#92400e;">
    <strong>Regla de oro:</strong> ${escapeHtml(guide.goldenRule)}
  </div>

  ${sectionsHtml}

  <section style="margin-top:20px;padding:16px;background:#f8fafc;border:1px solid #dbe3ee;border-radius:12px;">
    <h2 style="margin:0 0 10px;font-size:15px;color:#06143d;">Lista de comprobación</h2>
    <ul style="margin:0;padding:0;">${checklistHtml}</ul>
  </section>

  <section style="margin-top:20px;padding:16px;background:#eff6ff;border:1px solid #93c5fd;border-radius:12px;">
    <h2 style="margin:0 0 8px;font-size:14px;color:#1e3a8a;">${escapeHtml(guide.script.title)}</h2>
    <p style="margin:0;font-size:13px;line-height:1.5;color:#1e293b;white-space:pre-line;">${escapeHtml(guide.script.text)}</p>
  </section>

  <footer style="margin-top:24px;padding-top:12px;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;">
    RastreaPisos · Guía práctica orientativa (${escapeHtml(guide.readingTime)}).
  </footer>
</body>
</html>`;
}

export function getCatalogGuideDownloadFilename(guide: PropertyGuideItem): string {
  const slug = normalizeGuideSearchText(`${guide.categoryId} ${guide.pillar}`).replace(/\s+/g, '-');
  return `rastreapisos-guia-${slug}.html`;
}
