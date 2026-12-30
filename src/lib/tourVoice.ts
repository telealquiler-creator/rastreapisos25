import type { TourPlaybackSpeed } from './guidedTour';

export const TOUR_VOICE_STORAGE_KEY = 'rastreapisos_tour_voice_default_v2';

export interface SpeechSynthesisVoiceLike {
  name: string;
  lang: string;
  default?: boolean;
  localService?: boolean;
}

export interface TourNarrationStepInput {
  title: string;
  summary: string;
  howTo: string;
  bullets: string[];
}

const KNOWN_FEMALE_HINTS = [
  'elvira',
  'helena',
  'laura',
  'monica',
  'mónica',
  'paulina',
  'marisol',
  'lucia',
  'lucía',
  'sabina',
  'paloma',
  'conchita',
  'dalia',
  'sofia',
  'sofía',
  'salome',
  'salomé',
  'camila',
  'fernanda',
  'catalina',
  'elena',
  'mia',
  'valeria',
  'valentina',
  'esperanza',
  'isabel',
  'carmen',
  'pilar',
  'maria',
  'maría',
  'soledad',
  'beatriz',
  'nuria',
  'irene',
  'ana',
  'clara',
  'rosa',
  'sara',
  'eva',
  'alicia',
  'victoria',
  'julia',
  'google español',
  'google spanish',
  'samantha',
  'female',
  'woman',
  'mujer',
  'femenin',
];

const KNOWN_MALE_HINTS = [
  'pablo',
  'alvaro',
  'álvaro',
  'jorge',
  'diego',
  'juan',
  'raul',
  'raúl',
  'carlos',
  'enrique',
  'andres',
  'andrés',
  'antonio',
  'manuel',
  'miguel',
  'mateo',
  'javier',
  'pedro',
  'fernando',
  'tomas',
  'tomás',
  'hector',
  'héctor',
  'hugo',
  'sergio',
  'david',
  'daniel',
  'alberto',
  'francisco',
  'alonso',
  'gerardo',
  'male',
  'hombre',
  'masculin',
];

function scoreVoice(
  voice: SpeechSynthesisVoiceLike,
  targetLangPrefix: string
): number {
  const lang = (voice.lang || '').toLowerCase().replace(/_/g, '-');
  const name = (voice.name || '').toLowerCase();
  const target = targetLangPrefix.toLowerCase().replace(/_/g, '-');
  const targetBase = target.split('-')[0] || 'es';

  let score = 0;

  if (lang === target) {
    score += 120;
  } else if (lang === 'es-es' && targetBase === 'es') {
    score += 110;
  } else if (lang.startsWith(`${targetBase}-`)) {
    score += targetBase === 'es' && (lang === 'es-mx' || lang === 'es-us') ? 90 : 85;
  } else if (lang === targetBase) {
    score += 80;
  } else {
    // Non-matching language should only win if nothing else exists
    score -= 200;
  }

  const isFemale = KNOWN_FEMALE_HINTS.some((hint) => name.includes(hint));
  const isMale = KNOWN_MALE_HINTS.some((hint) => {
    // Avoid false positive e.g. "female" containing "male"
    if (hint === 'male') return /\bmale\b/.test(name);
    return name.includes(hint);
  });

  if (isFemale) score += 60;
  if (isMale) score -= 50;

  // Prefer natural / neural / online voices when available
  if (name.includes('natural') || name.includes('neural') || name.includes('online')) {
    score += 20;
  }
  if (name.includes('google')) {
    score += 15;
  }
  if (voice.localService) {
    score += 5;
  }

  return score;
}

/**
 * Picks the best available female voice for the target language (defaults to Spanish es-ES).
 */
export function pickPreferredFemaleSpanishVoice<T extends SpeechSynthesisVoiceLike>(
  voices: readonly T[],
  preferredLang = 'es-ES'
): T | null {
  if (!Array.isArray(voices) || voices.length === 0) return null;

  let bestVoice: T | null = null;
  let bestScore = -Infinity;

  for (const voice of voices) {
    const s = scoreVoice(voice, preferredLang);
    if (s > bestScore) {
      bestScore = s;
      bestVoice = voice;
    }
  }

  return bestVoice;
}

/**
 * Converts a tour playback speed preset into a comfortable SpeechSynthesis rate.
 */
export function speedToSpeechRate(speed: TourPlaybackSpeed): number {
  switch (speed) {
    case 'slow':
      return 0.85;
    case 'fast':
      return 1.3;
    case 'normal':
    default:
      return 1.0;
  }
}

/**
 * Normalizes tour step copy into natural, fluent spoken Spanish text.
 */
export function buildTourNarrationText(step: TourNarrationStepInput): string {
  const cleanPiece = (raw: string): string =>
    raw
      .replace(/→/g, ', ')
      .replace(/·/g, '. ')
      .replace(/[«»"“”]/g, '')
      .replace(/\s*\/\s*mes\b/gi, ' al mes')
      .replace(/\s*\/\s*cita\b/gi, ' por cita')
      .replace(/\bm²(?![a-z0-9])/gi, ' metros cuadrados')
      .replace(/\bhab\./gi, 'habitaciones')
      .replace(/\bej\.:/gi, 'por ejemplo')
      .replace(/\bvs\./gi, 'frente a')
      .replace(/€/g, ' euros')
      .replace(/\s*%\s*/g, ' por ciento ')
      .replace(/\(\s*\)/g, '')
      .replace(/\s+([,.;:!?])/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();

  const ensurePeriod = (txt: string): string => {
    if (!txt) return '';
    return /[.!?…]$/.test(txt) ? txt : `${txt}.`;
  };

  const parts: string[] = [];
  const title = cleanPiece(step.title);
  const summary = cleanPiece(step.summary);
  const howTo = cleanPiece(step.howTo);

  if (title) parts.push(ensurePeriod(title));
  if (summary) parts.push(ensurePeriod(summary));
  if (howTo && howTo.toLowerCase() !== summary.toLowerCase()) {
    parts.push(ensurePeriod(howTo));
  }
  for (const bullet of step.bullets || []) {
    const clean = cleanPiece(bullet);
    if (clean) parts.push(ensurePeriod(clean));
  }

  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * Estimates spoken duration (ms) for fallback safety timers and progress bar animation.
 */
export function estimateNarrationDurationMs(
  text: string,
  speed: TourPlaybackSpeed
): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const wordsPerSecond = speed === 'slow' ? 2.0 : speed === 'fast' ? 3.2 : 2.45;
  const ms = Math.round((Math.max(4, words) / wordsPerSecond) * 1000) + 1200;
  return Math.min(28000, Math.max(3000, ms));
}

export function loadTourVoiceDefault(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const raw = window.localStorage.getItem(TOUR_VOICE_STORAGE_KEY);
    if (raw === '1' || raw === 'true') return true;
    return false;
  } catch {
    return false;
  }
}

/**
 * Parses a 1-based step number entered by the user and returns a valid 0-based index (or null).
 */
export function parseTourStepJump(raw: string, totalSteps: number): number | null {
  if (!Number.isFinite(totalSteps) || totalSteps <= 0) return null;
  const cleaned = raw.trim();
  if (!/^\d+$/.test(cleaned)) return null;
  const num = Number.parseInt(cleaned, 10);
  if (!Number.isFinite(num) || num < 1) return null;
  return Math.min(totalSteps, num) - 1;
}

export function saveTourVoiceDefault(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(TOUR_VOICE_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}
