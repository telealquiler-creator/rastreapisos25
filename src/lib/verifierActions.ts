import { VerificationProofImage } from '../types';
import { normalizeSafeListingUrl } from './listingFilters';

export const VERIFIER_DEFAULT_WHATSAPP_MESSAGE =
  'Hola, ¿se puede visitar? ¿Es particular?';

export interface VerifierLaunchTargets {
  adUrl: string;
  waUrl: string;
  message: string;
}

/**
 * Normalizes a phone string into WhatsApp-ready international digits.
 * Spanish 9-digit mobile/landline numbers (6/7/8/9...) get prefixed with 34.
 */
export function normalizeSpanishWaDigits(phone: string): string {
  let digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.length === 9 && /^[6789]/.test(digits)) {
    return `34${digits}`;
  }
  return digits;
}

/**
 * Builds the WhatsApp Web chat URL for the owner with a pre-filled message.
 */
export function buildVerifierWhatsAppUrl(
  phone: string,
  text: string = VERIFIER_DEFAULT_WHATSAPP_MESSAGE
): string {
  const waDigits = normalizeSpanishWaDigits(phone);
  if (!waDigits) return '';
  return `https://web.whatsapp.com/send?phone=${waDigits}&text=${encodeURIComponent(text)}`;
}

/**
 * Returns the safe listing URL, WhatsApp Web URL, and message to launch
 * when a verifier clicks "Verificar" on a listing.
 */
export function buildVerifierLaunchTargets(
  listing: { listingUrl?: string; phoneFull?: string },
  message: string = VERIFIER_DEFAULT_WHATSAPP_MESSAGE
): VerifierLaunchTargets {
  const adUrl = normalizeSafeListingUrl(listing.listingUrl || '') || '';
  const waUrl = buildVerifierWhatsAppUrl(listing.phoneFull || '', message);
  return { adUrl, waUrl, message };
}

/**
 * True when a proof image/file represents the full listing webpage capture
 * shown in the first ("1. Cargar PNG de la pantalla de la web del anuncio") slot.
 */
export function isFullPageScreenshotProof(
  proof: Pick<VerificationProofImage, 'kind' | 'dataUrl'>
): boolean {
  if (
    proof.kind === 'completa' ||
    proof.kind === 'anuncio_retirado' ||
    proof.kind === 'pagina_completa_pdf'
  ) {
    return true;
  }
  return (proof.dataUrl || '').toLowerCase().startsWith('data:application/pdf');
}

export const VERIFIER_SECOND_TAB_DELAY_MS = 0;
export const VERIFIER_WA_RESULT_EVENT = 'rp:verifier-wa-result';

/**
 * Broadcasts whether the WhatsApp tab was blocked by the browser so
 * the verification modal can react even after the clicked card unmounts.
 */
export function notifyVerifierWaResult(listingId: string, waBlocked: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      new CustomEvent(VERIFIER_WA_RESULT_EVENT, {
        detail: { listingId, waBlocked },
      })
    );
  } catch {
    // Ignore in non-DOM environments
  }
}

/**
 * Opens only the WhatsApp Web chat tab synchronously from a user click gesture.
 * Returns true if the popup was blocked.
 */
export function openVerifierWhatsAppTab(waUrl: string): boolean {
  if (!waUrl || typeof window === 'undefined') return false;
  const waWin = window.open(waUrl, '_blank');
  if (waWin) {
    try {
      waWin.opener = null;
    } catch {
      // Cross-origin opener assignment may throw in some browsers
    }
    return false;
  }
  return true;
}

/**
 * Opens WhatsApp Web optionally delayed after the listing URL tab.
 */
export function scheduleVerifierWhatsAppTab(
  waUrl: string,
  delayMs: number = VERIFIER_SECOND_TAB_DELAY_MS,
  onResult?: (waBlocked: boolean) => void
): number | null {
  if (!waUrl || typeof window === 'undefined') {
    onResult?.(false);
    return null;
  }
  if (delayMs <= 0) {
    const waBlocked = openVerifierWhatsAppTab(waUrl);
    onResult?.(waBlocked);
    return null;
  }
  return window.setTimeout(() => {
    const waBlocked = openVerifierWhatsAppTab(waUrl);
    onResult?.(waBlocked);
  }, delayMs);
}

/**
 * Opens the listing URL and the owner WhatsApp Web chat simultaneously
 * (synchronously inside the same user click gesture by default).
 */
export function openVerifierTabs(
  targets: VerifierLaunchTargets,
  options?: { delayMs?: number; onWaResult?: (waBlocked: boolean) => void }
): {
  adOpened: boolean;
  waBlocked: boolean;
  waScheduled: boolean;
} {
  let adOpened = false;

  if (targets.adUrl && typeof window !== 'undefined') {
    const adWin = window.open(targets.adUrl, '_blank');
    if (adWin) {
      adOpened = true;
      try {
        adWin.opener = null;
      } catch {
        // Cross-origin opener assignment may throw in some browsers
      }
    }
  }

  const delayMs = options?.delayMs ?? VERIFIER_SECOND_TAB_DELAY_MS;
  if (targets.waUrl && delayMs > 0) {
    scheduleVerifierWhatsAppTab(targets.waUrl, delayMs, options?.onWaResult);
    return { adOpened, waBlocked: false, waScheduled: true };
  }

  const waBlocked = openVerifierWhatsAppTab(targets.waUrl);
  options?.onWaResult?.(waBlocked);
  return { adOpened, waBlocked, waScheduled: false };
}

export type PastedImageSource =
  | { kind: 'data_url'; url: string }
  | { kind: 'image_url'; url: string }
  | { kind: 'gofullpage_text'; fileName: string; listingUrl: string }
  | { kind: 'none' };

const IMAGE_EXT_URL_RE =
  /https?:\/\/[^\s"'<>()]+?\.(?:png|jpe?g|webp|gif|bmp)(?:\?[^\s"'<>()]*)?/i;
const ANY_HTTP_URL_RE = /https?:\/\/[^\s"'<>()]+/i;
const DATA_IMAGE_RE = /data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+/i;
const GOFULLPAGE_NAME_RE = /screencapture-[^\s"'<>]+/i;

/**
 * Inspects pasted plain text and HTML from the clipboard to extract:
 * - an embedded base64 data:image URL
 * - an embedded direct image URL (.png/.jpg/.jpeg/.webp/.gif/.bmp)
 * - or a GoFullPage metadata snippet (filename + webpage URL, not an image)
 */
export function extractPastedImageSource(
  plainText: string,
  htmlText: string = ''
): PastedImageSource {
  const htmlDataMatch = (htmlText || '').match(DATA_IMAGE_RE);
  if (htmlDataMatch?.[0]) {
    return { kind: 'data_url', url: htmlDataMatch[0] };
  }
  const plainDataMatch = (plainText || '').match(DATA_IMAGE_RE);
  if (plainDataMatch?.[0]) {
    return { kind: 'data_url', url: plainDataMatch[0] };
  }

  const combined = `${plainText || ''}\n${htmlText || ''}`;
  const imgUrlMatch = combined.match(IMAGE_EXT_URL_RE);
  if (imgUrlMatch?.[0]) {
    return { kind: 'image_url', url: imgUrlMatch[0] };
  }

  const htmlSrcMatch = (htmlText || '').match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i);
  if (htmlSrcMatch?.[1]) {
    return { kind: 'image_url', url: htmlSrcMatch[1] };
  }

  const goFullPageMatch = (plainText || '').match(GOFULLPAGE_NAME_RE);
  const anyUrlMatch = (plainText || '').match(ANY_HTTP_URL_RE);
  if (goFullPageMatch?.[0]) {
    return {
      kind: 'gofullpage_text',
      fileName: goFullPageMatch[0],
      listingUrl: anyUrlMatch?.[0] || '',
    };
  }

  return { kind: 'none' };
}

export const WA_REPLY_CAPTION_PREFIX = '[WA_RESPUESTA]';

export function isWhatsAppReplyProof(
  proof: Pick<VerificationProofImage, 'kind' | 'caption'>
): boolean {
  return (
    proof.kind === 'whatsapp_conversacion' &&
    (proof.caption || '').trimStart().startsWith(WA_REPLY_CAPTION_PREFIX)
  );
}

export function isWhatsAppSentProof(
  proof: Pick<VerificationProofImage, 'kind' | 'caption'>
): boolean {
  return proof.kind === 'whatsapp_conversacion' && !isWhatsAppReplyProof(proof);
}

export function formatWhatsAppReplyCaption(rawCaption?: string): string {
  const cleaned = (rawCaption || '').trim();
  const base = cleaned
    ? cleaned.startsWith(WA_REPLY_CAPTION_PREFIX)
      ? cleaned
      : `${WA_REPLY_CAPTION_PREFIX} ${cleaned}`
    : `${WA_REPLY_CAPTION_PREFIX} Respuesta del propietario`;
  return base.slice(0, 140);
}

export function stripProofInternalPrefix(caption?: string): string {
  const trimmed = (caption || '').trim();
  if (trimmed.startsWith(WA_REPLY_CAPTION_PREFIX)) {
    return trimmed.slice(WA_REPLY_CAPTION_PREFIX.length).trim();
  }
  return trimmed;
}

export interface VerifierReportStatementEntry<
  T extends Pick<VerificationProofImage, 'kind' | 'dataUrl' | 'uploadedAt' | 'caption'>
> {
  proof: T;
  uploadedAtIso: string;
  dateLabel: string;
  timeLabel: string;
  line: string;
}

export interface VerifierReportStatements<
  T extends Pick<VerificationProofImage, 'kind' | 'dataUrl' | 'uploadedAt' | 'caption'> = Pick<
    VerificationProofImage,
    'kind' | 'dataUrl' | 'uploadedAt' | 'caption'
  >
> {
  adSection: {
    proof: T;
    uploadedAtIso: string;
    dateLabel: string;
    timeLabel: string;
    visitedLine: string;
    particularLine: string;
    priceLine: string;
  } | null;
  waSent: VerifierReportStatementEntry<T> | null;
  waReply: VerifierReportStatementEntry<T> | null;
}

function formatEsDateTimeParts(iso: string): { dateLabel: string; timeLabel: string } | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return {
    dateLabel: parsed.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }),
    timeLabel: parsed.toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

/**
 * Builds the client-facing verification statements displayed in the
 * "Ver informe" modal from uploaded proofs:
 * - Listing webpage screenshot -> visited date/time, PARTICULAR, price check
 * - WhatsApp sent screenshot -> greeting/particular/visit message date/time + proof ref
 * - WhatsApp owner reply screenshot -> owner replied date/time + proof ref
 */
export function buildVerifierReportStatements<
  T extends Pick<VerificationProofImage, 'kind' | 'dataUrl' | 'uploadedAt' | 'caption'>
>(
  proofs: T[],
  options?: {
    priceMatchesListing?: boolean;
    listingPriceAtCheck?: number;
    newPriceSeen?: number;
  }
): VerifierReportStatements<T> | null {
  const sorted = [...proofs].sort((a, b) =>
    (b.uploadedAt || '').localeCompare(a.uploadedAt || '')
  );

  const adProof = sorted.find((p) => isFullPageScreenshotProof(p) && Boolean(p.uploadedAt));
  const adParts = adProof ? formatEsDateTimeParts(adProof.uploadedAt) : null;
  const adSection =
    adProof && adParts
      ? {
          proof: adProof,
          uploadedAtIso: adProof.uploadedAt,
          dateLabel: adParts.dateLabel,
          timeLabel: adParts.timeLabel,
          visitedLine: `Un verificador visitó el anuncio el ${adParts.dateLabel} a las ${adParts.timeLabel}.`,
          particularLine:
            'Revisó que el anuncio lo había publicado el titular como PARTICULAR.',
          priceLine:
            options?.priceMatchesListing === false
              ? options.newPriceSeen
                ? `Comprobó que el precio publicado en el anuncio cambió a ${options.newPriceSeen} €/mes (antes ${options.listingPriceAtCheck ?? '—'} €).`
                : 'Comprobó que el precio publicado en el anuncio no coincide con nuestra ficha.'
              : 'Comprobó que el precio que mostramos en el anuncio nosotros ES EL MISMO que el que publicó el propietario en el anuncio.',
        }
      : null;

  const waSentProof = sorted.find((p) => isWhatsAppSentProof(p) && Boolean(p.uploadedAt));
  const waSentParts = waSentProof ? formatEsDateTimeParts(waSentProof.uploadedAt) : null;
  const waSent =
    waSentProof && waSentParts
      ? {
          proof: waSentProof,
          uploadedAtIso: waSentProof.uploadedAt,
          dateLabel: waSentParts.dateLabel,
          timeLabel: waSentParts.timeLabel,
          line: `Además, envió un mensaje de saludo, preguntando si era particular y si se podía visitar el ${waSentParts.dateLabel} a las ${waSentParts.timeLabel}.`,
        }
      : null;

  const waReplyProof = sorted.find((p) => isWhatsAppReplyProof(p) && Boolean(p.uploadedAt));
  const waReplyParts = waReplyProof ? formatEsDateTimeParts(waReplyProof.uploadedAt) : null;
  const waReply =
    waReplyProof && waReplyParts
      ? {
          proof: waReplyProof,
          uploadedAtIso: waReplyProof.uploadedAt,
          dateLabel: waReplyParts.dateLabel,
          timeLabel: waReplyParts.timeLabel,
          line: `Y el ${waReplyParts.dateLabel} a las ${waReplyParts.timeLabel} el propietario respondió.`,
        }
      : null;

  if (!adSection && !waSent && !waReply) return null;

  return { adSection, waSent, waReply };
}
