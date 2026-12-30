import {
  SolvencyEmploymentType,
  SolvencyLetterGrade,
  evaluateSolvencyDeclaration,
  createEmptySolvencyInput,
  getGradeForScore,
} from './solvencyCertificate.ts';

export type SolvencyTrafficLight = 'verde' | 'ambar' | 'rojo';

export interface PrivateCertificateFile {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  uploadedAt: string; // ISO
}

export interface PrivateCertificateMeta {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string; // ISO
}

export interface SolvencyProfileData {
  stayMonthsRange: string; // e.g. '1 a 6'
  monthlyIncomeEur: number;
  employmentType: SolvencyEmploymentType;
  seniorityMonths: number;
  hasPassedInsuranceFilter: boolean;
  hasEmploymentContract: boolean;
  isCleanAndSociable: boolean;
  seekingToBuyNote: boolean;
  certificateGrade?: SolvencyLetterGrade;
  certificateScore?: number;
  certificateRefCode?: string;
  updatedAt: string;
}

export const ALLOWED_CERTIFICATE_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export const MAX_CERTIFICATE_FILE_BYTES = 8 * 1024 * 1024; // 8 MB

export const SOLVENCY_PROFILE_STORAGE_KEY = 'rastreapisos_solvency_profile_v1';

export function createDefaultSolvencyProfile(): SolvencyProfileData {
  return {
    stayMonthsRange: '1 a 6',
    monthlyIncomeEur: 0,
    employmentType: 'indefinido',
    seniorityMonths: 12,
    hasPassedInsuranceFilter: false,
    hasEmploymentContract: true,
    isCleanAndSociable: true,
    seekingToBuyNote: true,
    updatedAt: new Date().toISOString(),
  };
}

export interface SolvencyTrafficEvaluation {
  light: SolvencyTrafficLight;
  label: string;
  shortLabel: string;
  summary: string;
  score: number;
  grade: SolvencyLetterGrade;
  colorHex: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
}

export function evaluateSolvencyTrafficLight(
  profile: SolvencyProfileData,
  hasPrivateCertificate: boolean
): SolvencyTrafficEvaluation {
  const baseEval = evaluateSolvencyDeclaration({
    ...createEmptySolvencyInput(),
    incomeMonth1: profile.monthlyIncomeEur,
    incomeMonth2: profile.monthlyIncomeEur,
    incomeMonth3: profile.monthlyIncomeEur,
    employmentType: profile.employmentType,
    seniorityMonths: profile.seniorityMonths,
    targetRent: 0,
    leaseDurationMonths: 6,
    advanceMonths: 0,
    declaresNoDebts: profile.hasPassedInsuranceFilter,
    declaresTrueIncome: profile.monthlyIncomeEur > 0,
    understandsSelfDeclaration: true,
  });

  // Boost responsibly when user declares real insurance filter passed or attached private PDF
  let adjustedScore = baseEval.score;
  if (typeof profile.certificateScore === 'number' && profile.certificateScore > adjustedScore) {
    adjustedScore = profile.certificateScore;
  }
  if (profile.hasPassedInsuranceFilter) adjustedScore += 10;
  if (hasPrivateCertificate) adjustedScore += 8;
  adjustedScore = Math.max(0, Math.min(100, Math.round(adjustedScore)));

  const gradeDef = getGradeForScore(adjustedScore);
  const grade = profile.certificateGrade && (profile.certificateScore ?? 0) >= adjustedScore - 8
    ? profile.certificateGrade
    : gradeDef.grade;

  if (adjustedScore >= 68 || (hasPrivateCertificate && profile.monthlyIncomeEur >= 1200)) {
    return {
      light: 'verde',
      label: 'Semáforo Verde · Solvencia alta',
      shortLabel: 'Verde · Alta',
      summary: hasPrivateCertificate
        ? 'Perfil sólido con ingresos declarados y tu certificado real guardado en privado para enviarlo cuando te lo pidan.'
        : 'Perfil sólido y atractivo para propietarios. Puedes reforzarlo adjuntando tu certificado real en privado.',
      score: adjustedScore,
      grade,
      colorHex: '#16a34a',
      bgClass: 'bg-[#ecfdf5]',
      borderClass: 'border-[#86efac]',
      textClass: 'text-[#166534]',
    };
  }

  if (adjustedScore >= 40 || profile.monthlyIncomeEur > 0 || profile.hasPassedInsuranceFilter) {
    return {
      light: 'ambar',
      label: 'Semáforo Ámbar · Solvencia media',
      shortLabel: 'Ámbar · Media',
      summary:
        'Buen punto de partida. Indica tus ingresos netos, marca si has pasado filtro de aseguradora o guarda tu certificado privado para pasar a verde.',
      score: adjustedScore,
      grade,
      colorHex: '#d97706',
      bgClass: 'bg-[#fffbeb]',
      borderClass: 'border-[#fcd34d]',
      textClass: 'text-[#92400e]',
    };
  }

  return {
    light: 'rojo',
    label: 'Semáforo Rojo · Perfil incompleto',
    shortLabel: 'Rojo · Incompleto',
    summary:
      'Completa tus ingresos mensuales, situación laboral o sube tu certificado real (privado) para activar tu perfil ante propietarios.',
    score: adjustedScore,
    grade,
    colorHex: '#dc2626',
    bgClass: 'bg-[#fef2f2]',
    borderClass: 'border-[#fca5a5]',
    textClass: 'text-[#991b1b]',
  };
}

export function validateCertificateFile(file: {
  name: string;
  type: string;
  size: number;
}): { ok: true } | { ok: false; error: string } {
  const normalizedType = (file.type || '').toLowerCase();
  const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
  const validExt = ['pdf', 'jpg', 'jpeg', 'png', 'webp'].includes(ext);

  if (!ALLOWED_CERTIFICATE_MIME_TYPES.has(normalizedType) && !validExt) {
    return {
      ok: false,
      error: 'Formato no válido. Sube un PDF o una imagen (JPG, PNG o WebP).',
    };
  }
  if (file.size <= 0) {
    return { ok: false, error: 'El archivo seleccionado está vacío.' };
  }
  if (file.size > MAX_CERTIFICATE_FILE_BYTES) {
    return {
      ok: false,
      error: 'El archivo supera el límite de 8 MB. Prueba a comprimirlo o subir una foto más ligera.',
    };
  }
  return { ok: true };
}

export function formatFileSizeKbMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function buildSolvencyProfileWhatsAppLine(
  profile: SolvencyProfileData,
  hasPrivateCertificate: boolean
): string {
  const traffic = evaluateSolvencyTrafficLight(profile, hasPrivateCertificate);
  const emoji =
    traffic.light === 'verde' ? '🟢' : traffic.light === 'ambar' ? '🟡' : '🔴';
  const parts: string[] = [
    `${emoji} Perfil de solvencia: ${traffic.shortLabel} (orientativo ${traffic.grade})`,
  ];
  if (profile.monthlyIncomeEur > 0) {
    parts.push(`Ingresos: ${profile.monthlyIncomeEur.toLocaleString('es-ES')} €/mes`);
  }
  if (profile.hasPassedInsuranceFilter) {
    parts.push('Filtro de solvencia de aseguradora superado');
  }
  if (hasPrivateCertificate) {
    parts.push('Certificado de solvencia listo para mostrar si te encaja');
  }
  return parts.join(' · ');
}

export function loadSolvencyProfileFromStorage(): SolvencyProfileData {
  if (typeof window === 'undefined') return createDefaultSolvencyProfile();
  try {
    const raw = window.localStorage.getItem(SOLVENCY_PROFILE_STORAGE_KEY);
    if (!raw) return createDefaultSolvencyProfile();
    const parsed = JSON.parse(raw) as Partial<SolvencyProfileData>;
    return {
      ...createDefaultSolvencyProfile(),
      ...parsed,
      monthlyIncomeEur:
        typeof parsed.monthlyIncomeEur === 'number' && Number.isFinite(parsed.monthlyIncomeEur)
          ? Math.max(0, Math.round(parsed.monthlyIncomeEur))
          : 0,
      seniorityMonths:
        typeof parsed.seniorityMonths === 'number' && Number.isFinite(parsed.seniorityMonths)
          ? Math.max(0, Math.min(600, Math.round(parsed.seniorityMonths)))
          : 12,
      stayMonthsRange:
        typeof parsed.stayMonthsRange === 'string' && parsed.stayMonthsRange.trim()
          ? parsed.stayMonthsRange.trim()
          : '1 a 6',
    };
  } catch {
    return createDefaultSolvencyProfile();
  }
}

export function saveSolvencyProfileToStorage(profile: SolvencyProfileData): void {
  if (typeof window === 'undefined') return;
  try {
    const next: SolvencyProfileData = {
      ...profile,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(SOLVENCY_PROFILE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}
