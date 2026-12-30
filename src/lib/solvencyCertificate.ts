export type SolvencyEmploymentType =
  | 'sin_trabajo'
  | 'temporal_obra'
  | 'fijo_discontinuo'
  | 'indefinido'
  | 'pensionista'
  | 'funcionario';

export type SolvencyLetterGrade = 'A+' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

export interface SolvencyGradeDefinition {
  grade: SolvencyLetterGrade;
  minScore: number;
  maxScore: number;
  label: string;
  shortLabel: string;
  color: string;
  textColor: string;
  barWidthPct: number;
}

export const SOLVENCY_GRADE_SCALE: ReadonlyArray<SolvencyGradeDefinition> = [
  {
    grade: 'A+',
    minScore: 92,
    maxScore: 100,
    label: 'Solvencia máxima',
    shortLabel: 'Máxima',
    color: '#007a3d',
    textColor: '#ffffff',
    barWidthPct: 44,
  },
  {
    grade: 'A',
    minScore: 82,
    maxScore: 91,
    label: 'Solvencia muy alta',
    shortLabel: 'Muy alta',
    color: '#129442',
    textColor: '#ffffff',
    barWidthPct: 52,
  },
  {
    grade: 'B',
    minScore: 70,
    maxScore: 81,
    label: 'Solvencia alta',
    shortLabel: 'Alta',
    color: '#52b73c',
    textColor: '#ffffff',
    barWidthPct: 60,
  },
  {
    grade: 'C',
    minScore: 58,
    maxScore: 69,
    label: 'Solvencia media-alta',
    shortLabel: 'Media-alta',
    color: '#a6cf2c',
    textColor: '#0f2342',
    barWidthPct: 68,
  },
  {
    grade: 'D',
    minScore: 45,
    maxScore: 57,
    label: 'Solvencia moderada',
    shortLabel: 'Moderada',
    color: '#f2cf1d',
    textColor: '#0f2342',
    barWidthPct: 76,
  },
  {
    grade: 'E',
    minScore: 32,
    maxScore: 44,
    label: 'Solvencia ajustada',
    shortLabel: 'Ajustada',
    color: '#f39c12',
    textColor: '#0f2342',
    barWidthPct: 84,
  },
  {
    grade: 'F',
    minScore: 18,
    maxScore: 31,
    label: 'Solvencia baja',
    shortLabel: 'Baja',
    color: '#e65c1c',
    textColor: '#ffffff',
    barWidthPct: 92,
  },
  {
    grade: 'G',
    minScore: 0,
    maxScore: 17,
    label: 'Solvencia muy baja · Requiere aval o adelanto',
    shortLabel: 'Muy baja',
    color: '#c81e1e',
    textColor: '#ffffff',
    barWidthPct: 100,
  },
];

export const SOLVENCY_EMPLOYMENT_OPTIONS: ReadonlyArray<{
  value: SolvencyEmploymentType;
  label: string;
  description: string;
  basePoints: number;
}> = [
  {
    value: 'sin_trabajo',
    label: 'Sin trabajo / Sin ingresos fijos',
    description: 'Puntuación base reducida salvo pago anticipado o aval.',
    basePoints: 4,
  },
  {
    value: 'temporal_obra',
    label: 'Temporal / Obra y servicio / Autónomo reciente',
    description: 'Contrato no indefinido o actividad reciente (< 1 año).',
    basePoints: 18,
  },
  {
    value: 'fijo_discontinuo',
    label: 'Fijo discontinuo / Autónomo consolidado',
    description: 'Ingresos recurrentes o actividad consolidada.',
    basePoints: 26,
  },
  {
    value: 'indefinido',
    label: 'Contrato indefinido',
    description: 'Mayor estabilidad contractual, reforzada por antigüedad.',
    basePoints: 35,
  },
  {
    value: 'pensionista',
    label: 'Pensionista / Prestación estable',
    description: 'Ingresos públicos recurrentes y estables.',
    basePoints: 38,
  },
  {
    value: 'funcionario',
    label: 'Funcionario / Empleado público',
    description: 'Máxima puntuación laboral por estabilidad del puesto.',
    basePoints: 45,
  },
];

export interface SolvencyDeclarationInput {
  fullName: string;
  documentId: string;
  phone: string;
  email: string;
  currentAddress: string;
  city: string;
  requestDate: string; // YYYY-MM-DD
  incomeMonth1: number; // mes actual
  incomeMonth2: number; // mes anterior
  incomeMonth3: number; // hace 2 meses
  employmentType: SolvencyEmploymentType;
  companyOrSector: string;
  profession?: string;
  workingLifeYears?: number;
  seniorityMonths: number;
  showEmploymentOnCertificate: boolean;
  hasGuarantorPayroll?: boolean;
  hasGuarantorProperty?: boolean;
  showGuarantorsOnCertificate?: boolean;
  targetRent: number;
  leaseDurationMonths: number;
  advanceMonths: number;
  declaresNoDebts: boolean;
  declaresTrueIncome: boolean;
  understandsSelfDeclaration: boolean;
}

export interface SolvencyEvaluation {
  score: number; // 0..100
  grade: SolvencyGradeDefinition;
  averageMonthlyIncome: number;
  reportedMonthsCount: number;
  recommendedMaxRent30: number;
  recommendedMaxRent35: number;
  effortRatioPct: number | null;
  advanceCoveragePct: number;
  isFullPeriodPrepaid: boolean;
  incomeStabilityLabel: 'Muy estable' | 'Moderada' | 'Variable' | 'Sin datos';
  breakdown: {
    employmentPoints: number;
    seniorityPoints: number;
    workingLifePoints: number;
    guarantorPoints: number;
    incomePoints: number;
    advancePoints: number;
  };
  employmentLabel: string;
  summaryText: string;
  viabilityBand: 'verde' | 'amarillo' | 'naranja' | 'rojo';
  referenceCode: string;
  isDeclarationComplete: boolean;
}

export function createEmptySolvencyInput(todayIso?: string): SolvencyDeclarationInput {
  const dateStr =
    todayIso ||
    new Date().toISOString().slice(0, 10);
  return {
    fullName: '',
    documentId: '',
    phone: '',
    email: '',
    currentAddress: '',
    city: 'València',
    requestDate: dateStr,
    incomeMonth1: 0,
    incomeMonth2: 0,
    incomeMonth3: 0,
    employmentType: 'indefinido',
    companyOrSector: '',
    profession: '',
    workingLifeYears: 0,
    seniorityMonths: 12,
    showEmploymentOnCertificate: true,
    hasGuarantorPayroll: false,
    hasGuarantorProperty: false,
    showGuarantorsOnCertificate: true,
    targetRent: 0,
    leaseDurationMonths: 6,
    advanceMonths: 0,
    declaresNoDebts: false,
    declaresTrueIncome: false,
    understandsSelfDeclaration: false,
  };
}

export function createSampleSolvencyInput(todayIso?: string): SolvencyDeclarationInput {
  const dateStr = todayIso || new Date().toISOString().slice(0, 10);
  return {
    fullName: 'Ana Pérez López (Ejemplo ficticio)',
    documentId: '00000000T',
    phone: '600 000 000',
    email: 'ejemplo@correo.es',
    currentAddress: 'C/ Ejemplo 12, 46001 València',
    city: 'València',
    requestDate: dateStr,
    incomeMonth1: 1850,
    incomeMonth2: 1820,
    incomeMonth3: 1880,
    employmentType: 'indefinido',
    companyOrSector: 'Sector sanitario · Ejemplo',
    profession: 'Enfermera',
    workingLifeYears: 7,
    seniorityMonths: 28,
    showEmploymentOnCertificate: true,
    hasGuarantorPayroll: true,
    hasGuarantorProperty: false,
    showGuarantorsOnCertificate: true,
    targetRent: 600,
    leaseDurationMonths: 6,
    advanceMonths: 1,
    declaresNoDebts: true,
    declaresTrueIncome: true,
    understandsSelfDeclaration: true,
  };
}

function sanitizeAmount(value: number): number {
  return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

export function getGradeForScore(score: number): SolvencyGradeDefinition {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  for (const def of SOLVENCY_GRADE_SCALE) {
    if (clamped >= def.minScore) return def;
  }
  return SOLVENCY_GRADE_SCALE[SOLVENCY_GRADE_SCALE.length - 1];
}

export function formatSeniorityLabel(months: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(months) ? months : 0));
  if (safe === 0) return 'Menos de 1 mes';
  if (safe < 12) return `${safe} ${safe === 1 ? 'mes' : 'meses'}`;
  const years = Math.floor(safe / 12);
  const rem = safe % 12;
  const yearText = `${years} ${years === 1 ? 'año' : 'años'}`;
  if (rem === 0) return yearText;
  return `${yearText} y ${rem} ${rem === 1 ? 'mes' : 'meses'}`;
}

export function buildSolvencyReferenceCode(
  fullName: string,
  requestDate: string
): string {
  const year = (requestDate || '').slice(0, 4) || String(new Date().getFullYear());
  const seed = `${fullName.trim().toLowerCase()}|${requestDate}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = String(Math.abs(hash >>> 0) % 900000 + 100000);
  return `RP-SOL-${year}-${suffix}`;
}

function getEmploymentMeta(type: SolvencyEmploymentType) {
  return (
    SOLVENCY_EMPLOYMENT_OPTIONS.find((opt) => opt.value === type) ||
    SOLVENCY_EMPLOYMENT_OPTIONS[0]
  );
}

function computeSeniorityPoints(
  employmentType: SolvencyEmploymentType,
  months: number
): number {
  if (employmentType === 'sin_trabajo') return 0;
  const safe = Math.max(0, Math.floor(Number.isFinite(months) ? months : 0));
  if (safe >= 36) return 16;
  if (safe >= 24) return 14;
  if (safe >= 12) return 12;
  if (safe >= 6) return 7;
  if (safe >= 1) return 3;
  return 0;
}

function computeIncomePoints(
  averageIncome: number,
  targetRent: number
): number {
  if (averageIncome <= 0) return 0;
  if (targetRent > 0) {
    const ratio = (targetRent / averageIncome) * 100;
    if (ratio <= 25) return 32;
    if (ratio <= 30) return 29;
    if (ratio <= 35) return 26;
    if (ratio <= 45) return 17;
    if (ratio <= 60) return 9;
    return 2;
  }
  if (averageIncome >= 2200) return 26;
  if (averageIncome >= 1500) return 22;
  if (averageIncome >= 1000) return 17;
  if (averageIncome >= 600) return 10;
  return 5;
}

function computeAdvancePoints(
  advanceMonths: number,
  leaseDurationMonths: number
): number {
  const safeAdv = Math.max(0, Math.floor(Number.isFinite(advanceMonths) ? advanceMonths : 0));
  if (safeAdv <= 0) return 0;
  if (leaseDurationMonths > 0 && safeAdv >= leaseDurationMonths) return 30;
  if (safeAdv >= 4) return 30;
  if (safeAdv === 3) return 25;
  if (safeAdv === 2) return 18;
  return 10;
}

export function evaluateSolvencyDeclaration(
  input: SolvencyDeclarationInput
): SolvencyEvaluation {
  const m1 = sanitizeAmount(input.incomeMonth1);
  const m2 = sanitizeAmount(input.incomeMonth2);
  const m3 = sanitizeAmount(input.incomeMonth3);
  const reported = [m1, m2, m3].filter((v) => v > 0);
  const averageMonthlyIncome =
    reported.length > 0
      ? Math.round(reported.reduce((sum, v) => sum + v, 0) / reported.length)
      : 0;

  let incomeStabilityLabel: SolvencyEvaluation['incomeStabilityLabel'] = 'Sin datos';
  if (reported.length === 1) {
    incomeStabilityLabel = 'Moderada';
  } else if (reported.length >= 2 && averageMonthlyIncome > 0) {
    const variance =
      reported.reduce((sum, v) => sum + (v - averageMonthlyIncome) ** 2, 0) /
      reported.length;
    const cv = Math.sqrt(variance) / averageMonthlyIncome;
    incomeStabilityLabel = cv <= 0.1 ? 'Muy estable' : cv <= 0.25 ? 'Moderada' : 'Variable';
  }

  const targetRent = sanitizeAmount(input.targetRent);
  const leaseDurationMonths = Math.max(
    1,
    Math.min(60, Math.floor(Number.isFinite(input.leaseDurationMonths) ? input.leaseDurationMonths : 6))
  );
  const advanceMonths = Math.max(
    0,
    Math.min(60, Math.floor(Number.isFinite(input.advanceMonths) ? input.advanceMonths : 0))
  );

  const isFullPeriodPrepaid = advanceMonths >= leaseDurationMonths;
  const advanceCoveragePct = Math.min(
    100,
    Math.round((advanceMonths / leaseDurationMonths) * 100)
  );

  const recommendedMaxRent30 = Math.round(averageMonthlyIncome * 0.3);
  const recommendedMaxRent35 = Math.round(averageMonthlyIncome * 0.35);
  const effortRatioPct =
    targetRent > 0 && averageMonthlyIncome > 0
      ? Math.round((targetRent / averageMonthlyIncome) * 100)
      : null;

  const empMeta = getEmploymentMeta(input.employmentType);
  const employmentPoints = empMeta.basePoints;
  const seniorityPoints = computeSeniorityPoints(
    input.employmentType,
    input.seniorityMonths
  );
  const safeWorkYears = Math.max(
    0,
    Math.min(55, Math.floor(Number.isFinite(input.workingLifeYears) ? Number(input.workingLifeYears) : 0))
  );
  const workingLifePoints =
    safeWorkYears >= 10 ? 8 : safeWorkYears >= 6 ? 6 : safeWorkYears >= 3 ? 4 : safeWorkYears >= 1 ? 2 : 0;
  const guarantorPoints =
    (input.hasGuarantorPayroll ? 7 : 0) + (input.hasGuarantorProperty ? 10 : 0);
  const incomePoints = computeIncomePoints(averageMonthlyIncome, targetRent);
  const advancePoints = computeAdvancePoints(advanceMonths, leaseDurationMonths);

  const rawScore = isFullPeriodPrepaid
    ? 100
    : Math.min(
        98,
        employmentPoints +
          seniorityPoints +
          workingLifePoints +
          guarantorPoints +
          incomePoints +
          advancePoints
      );
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));
  const grade = getGradeForScore(score);

  const viabilityBand: SolvencyEvaluation['viabilityBand'] =
    isFullPeriodPrepaid || score >= 70
      ? 'verde'
      : score >= 45
      ? 'amarillo'
      : score >= 25
      ? 'naranja'
      : 'rojo';

  const summaryText = isFullPeriodPrepaid
    ? `El solicitante declara abonar por adelantado el 100 % de las mensualidades del periodo previsto (${advanceMonths} de ${leaseDurationMonths} meses). Máxima cobertura de renta del plazo.`
    : averageMonthlyIncome > 0
    ? `Ingresos medios autodeclarados de ${averageMonthlyIncome.toLocaleString('es-ES')} €/mes. Renta orientativa asumible hasta ${recommendedMaxRent35.toLocaleString('es-ES')} €/mes (regla del 35 %).`
    : 'Completa los ingresos de los últimos 3 meses o el número de mensualidades adelantadas para calcular la renta asumible.';

  const isDeclarationComplete = Boolean(
    input.fullName.trim().length >= 3 &&
      (averageMonthlyIncome > 0 || advanceMonths > 0) &&
      input.declaresNoDebts &&
      input.declaresTrueIncome &&
      input.understandsSelfDeclaration
  );

  return {
    score,
    grade,
    averageMonthlyIncome,
    reportedMonthsCount: reported.length,
    recommendedMaxRent30,
    recommendedMaxRent35,
    effortRatioPct,
    advanceCoveragePct,
    isFullPeriodPrepaid,
    incomeStabilityLabel,
    breakdown: {
      employmentPoints,
      seniorityPoints,
      workingLifePoints,
      guarantorPoints,
      incomePoints,
      advancePoints,
    },
    employmentLabel: empMeta.label,
    summaryText,
    viabilityBand,
    referenceCode: buildSolvencyReferenceCode(input.fullName, input.requestDate),
    isDeclarationComplete,
  };
}

export function buildSolvencyWhatsAppSummary(
  input: SolvencyDeclarationInput,
  evaluation: SolvencyEvaluation
): string {
  const lines: string[] = [
    `*Certificado de Inquilino Solvente (Autodeclaración)*`,
    `Ref.: ${evaluation.referenceCode}`,
    `Calificación orientativa: *${evaluation.grade.grade} — ${evaluation.grade.label}* (${evaluation.score}/100)`,
  ];
  if (input.fullName.trim()) {
    lines.push(`Solicitante: ${input.fullName.trim()}`);
  }
  if (evaluation.averageMonthlyIncome > 0) {
    lines.push(
      `Ingresos netos medios (últimos ${evaluation.reportedMonthsCount} meses): *${evaluation.averageMonthlyIncome.toLocaleString('es-ES')} €/mes*`
    );
    lines.push(
      `Renta asumible (35 %): hasta *${evaluation.recommendedMaxRent35.toLocaleString('es-ES')} €/mes*`
    );
  }
  if (input.showEmploymentOnCertificate) {
    const profText = input.profession?.trim() ? ` · ${input.profession.trim()}` : '';
    const lifeYearsText =
      input.workingLifeYears && input.workingLifeYears > 0
        ? ` · Vida laboral: ${input.workingLifeYears} ${input.workingLifeYears === 1 ? 'año' : 'años'}`
        : '';
    lines.push(
      `Situación laboral: ${evaluation.employmentLabel}${profText}${
        input.employmentType !== 'sin_trabajo'
          ? ` (${formatSeniorityLabel(input.seniorityMonths)})`
          : ''
      }${lifeYearsText}`
    );
  }
  if (
    input.showGuarantorsOnCertificate !== false &&
    (input.hasGuarantorPayroll || input.hasGuarantorProperty)
  ) {
    const guarantors: string[] = [];
    if (input.hasGuarantorPayroll) guarantors.push('avalista con nómina');
    if (input.hasGuarantorProperty) guarantors.push('avalista con propiedad');
    lines.push(`Avalistas disponibles: *${guarantors.join(' y ')}*`);
  }
  if (input.advanceMonths > 0) {
    lines.push(
      `Pago por adelantado: *${input.advanceMonths} ${
        input.advanceMonths === 1 ? 'mes' : 'meses'
      }* (${evaluation.advanceCoveragePct} % del plazo de ${input.leaseDurationMonths} meses)`
    );
  }
  lines.push(
    `_Nota: Declaración responsable elaborada por el propio solicitante en RastreaPisos. Sin consulta a bases de datos externas de morosidad._`
  );
  return lines.join('\n');
}

export type GapCheckStatus = 'cumple' | 'ajustado' | 'pendiente';

export interface TenantGapComparison {
  referenceRent: number;
  hasCustomRent: boolean;
  currentIncome: number;
  targetIncome3x: number;
  targetIncome35Pct: number;
  incomeGap3x: number;
  incomeCoveragePct: number;
  incomeStatus: GapCheckStatus;
  contractStatus: GapCheckStatus;
  contractMessage: string;
  seniorityMonths: number;
  targetSeniorityMonths: number;
  seniorityStatus: GapCheckStatus;
  guarantorCount: number;
  hasAdvanceBuffer: boolean;
  legalAlternatives: string[];
}

export function buildTenantGapComparison(
  input: SolvencyDeclarationInput,
  evaluation: SolvencyEvaluation
): TenantGapComparison {
  const hasCustomRent = input.targetRent > 0;
  const referenceRent = hasCustomRent ? Math.round(input.targetRent) : 1000;
  const currentIncome = evaluation.averageMonthlyIncome;
  const targetIncome3x = Math.round(referenceRent * 3);
  const targetIncome35Pct = Math.round(referenceRent / 0.35);
  const incomeGap3x = Math.max(0, targetIncome3x - currentIncome);
  const incomeCoveragePct =
    targetIncome3x > 0
      ? Math.min(100, Math.round((currentIncome / targetIncome3x) * 100))
      : 0;

  let incomeStatus: GapCheckStatus = 'pendiente';
  if (currentIncome >= targetIncome3x) {
    incomeStatus = 'cumple';
  } else if (currentIncome >= targetIncome35Pct) {
    incomeStatus = 'ajustado';
  }

  let contractStatus: GapCheckStatus = 'pendiente';
  let contractMessage =
    'Suele pedir apoyo adicional: avalista, co-titular o pago anticipado legal.';
  if (
    input.employmentType === 'funcionario' ||
    input.employmentType === 'indefinido' ||
    input.employmentType === 'pensionista'
  ) {
    contractStatus = 'cumple';
    contractMessage =
      'Perfil contractual habitualmente aceptado por propietarios y aseguradoras.';
  } else if (input.employmentType === 'fijo_discontinuo') {
    contractStatus = 'ajustado';
    contractMessage =
      'Aceptable si demuestras recurrencia anual o ingresos medios estables.';
  }

  const targetSeniorityMonths = 12;
  let seniorityStatus: GapCheckStatus = 'pendiente';
  if (input.employmentType === 'sin_trabajo') {
    seniorityStatus = 'pendiente';
  } else if (input.seniorityMonths >= targetSeniorityMonths) {
    seniorityStatus = 'cumple';
  } else if (input.seniorityMonths >= 6) {
    seniorityStatus = 'ajustado';
  }

  const guarantorCount =
    (input.hasGuarantorPayroll ? 1 : 0) + (input.hasGuarantorProperty ? 1 : 0);
  const hasAdvanceBuffer = input.advanceMonths >= 2;

  const legalAlternatives: string[] = [];
  if (incomeStatus !== 'cumple' && !input.hasGuarantorPayroll) {
    legalAlternatives.push(
      'Sumar un co-titular al contrato o aportar avalista con nómina estable en España.'
    );
  }
  if (!input.hasGuarantorProperty && (incomeStatus !== 'cumple' || contractStatus !== 'cumple')) {
    legalAlternatives.push(
      'Ofrecer avalista con vivienda en propiedad libre de cargas o de fácil comprobación.'
    );
  }
  if (!hasAdvanceBuffer) {
    legalAlternatives.push(
      'En vivienda habitual (LAU), negociar garantía adicional legal de hasta 2 mensualidades (además de 1 mes de fianza).'
    );
  }
  if (legalAlternatives.length === 0) {
    legalAlternatives.push(
      'Tu perfil cumple o se respalda bien con las referencias habituales. Mantén tus justificantes reales listos antes de la visita.'
    );
  }

  return {
    referenceRent,
    hasCustomRent,
    currentIncome,
    targetIncome3x,
    targetIncome35Pct,
    incomeGap3x,
    incomeCoveragePct,
    incomeStatus,
    contractStatus,
    contractMessage,
    seniorityMonths: input.seniorityMonths,
    targetSeniorityMonths,
    seniorityStatus,
    guarantorCount,
    hasAdvanceBuffer,
    legalAlternatives,
  };
}

