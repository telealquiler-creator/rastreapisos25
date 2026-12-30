import { useState } from 'react';
import {
  BookOpen,
  Calculator,
  Compass,
  Download,
  ExternalLink,
  FolderCheck,
  Lightbulb,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import {
  RENTAL_GUIDES,
  RentalGuide,
  RentalGuideId,
  buildCombinedPrintableGuidesHtml,
  buildPrintableGuideHtml,
  getCombinedGuidesDownloadFilename,
  getGuideDownloadFilename,
  getGuideProgress,
  loadGuideChecks,
} from '../lib/rentalGuides';

const RP_LOGO_PATH = '/assets/aistudio/image_99db041c.png';

const GUIDE_ICONS: Record<RentalGuideId, typeof ShieldAlert> = {
  'anti-estafa': ShieldAlert,
  documentos: FolderCheck,
  'encontrar-habitacion': Compass,
  'motivos-rechazo': Lightbulb,
  'cuanto-ganar': Calculator,
};

let cachedLogoDataUrl: string | null = null;

async function resolveEmbeddedLogoDataUrl(): Promise<string> {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  try {
    const response = await fetch(RP_LOGO_PATH);
    if (!response.ok) return `${window.location.origin}${RP_LOGO_PATH}`;
    const blob = await response.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        typeof reader.result === 'string'
          ? resolve(reader.result)
          : reject(new Error('No se pudo leer el logo'));
      reader.onerror = () => reject(reader.error ?? new Error('Error de lectura'));
      reader.readAsDataURL(blob);
    });
    cachedLogoDataUrl = dataUrl;
    return dataUrl;
  } catch {
    return `${window.location.origin}${RP_LOGO_PATH}`;
  }
}

function triggerHtmlDownload(html: string, filename: string): void {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function printHtmlViaIframe(html: string): void {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.srcdoc = html;
  document.body.appendChild(iframe);
  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 2000);
    }
  };
}

interface ProfilePremiumGuidesPanelProps {
  onOpenGuide?: (guideId: RentalGuideId) => void;
}

export function ProfilePremiumGuidesPanel({
  onOpenGuide,
}: ProfilePremiumGuidesPanelProps) {
  const [isExporting, setIsExporting] = useState(false);
  const checks = loadGuideChecks();

  const handleDownloadAll = async () => {
    setIsExporting(true);
    try {
      const logoSrc = await resolveEmbeddedLogoDataUrl();
      const html = buildCombinedPrintableGuidesHtml(checks, logoSrc);
      triggerHtmlDownload(html, getCombinedGuidesDownloadFilename());
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrintAll = async () => {
    setIsExporting(true);
    try {
      const logoSrc = await resolveEmbeddedLogoDataUrl();
      const html = buildCombinedPrintableGuidesHtml(checks, logoSrc);
      printHtmlViaIframe(html);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadSingle = async (guide: RentalGuide) => {
    setIsExporting(true);
    try {
      const logoSrc = await resolveEmbeddedLogoDataUrl();
      const html = buildPrintableGuideHtml(guide, checks, logoSrc);
      triggerHtmlDownload(html, getGuideDownloadFilename(guide));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <section
      data-testid="profile-premium-guides-card"
      className="rounded-xl border border-[#fcd34d] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 border-b border-[#f1f5f9] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <img
            src={RP_LOGO_PATH}
            alt="RastreaPisos"
            className="hidden h-8 w-auto shrink-0 rounded-md border border-[#e2e8f0] bg-[#f8fafc] px-1.5 py-1 object-contain sm:block"
          />
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-[#92400e] uppercase">
              <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Biblioteca exclusiva Premium</span>
            </p>
            <h3 className="mt-0.5 font-display text-lg font-extrabold text-[#06143d]">
              Tus {RENTAL_GUIDES.length} guías descargables de RastreaPisos
            </h3>
            <p className="mt-0.5 text-xs text-[#5c6f84]">
              Abre cualquiera, descárgala por separado o llévate las {RENTAL_GUIDES.length} juntas en un único archivo HTML o PDF con el logo de RastreaPisos.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleDownloadAll()}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#ff4d36] px-3.5 text-xs font-extrabold text-white transition-colors hover:bg-[#e63e28] disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Descargar las {RENTAL_GUIDES.length} guías</span>
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handlePrintAll()}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#cfd6df] bg-white px-3 text-xs font-bold text-[#0f2342] transition-colors hover:border-[#06143d] hover:text-[#06143d] disabled:opacity-60"
          >
            <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>PDF ({RENTAL_GUIDES.length} guías)</span>
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {RENTAL_GUIDES.map((guide, index) => {
          const Icon = GUIDE_ICONS[guide.id];
          const progress = getGuideProgress(guide, checks);
          const isLastOdd =
            RENTAL_GUIDES.length % 2 === 1 &&
            index === RENTAL_GUIDES.length - 1;
          return (
            <div
              key={guide.id}
              className={`flex flex-col justify-between gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5 ${
                isLastOdd ? 'sm:col-span-2' : ''
              }`}
            >
              <div className="flex items-start gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#0f2342] shadow-xs">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#06143d] sm:text-[13px]">
                    {guide.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#64748b] tabular-nums">
                    {guide.readingTime} · Lista: {progress.completed}/{progress.total} ({progress.percent} %)
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[#e2e8f0] pt-2.5">
                <img
                  src={RP_LOGO_PATH}
                  alt="RastreaPisos"
                  className="h-3.5 w-auto object-contain opacity-80"
                />
                <div className="flex items-center gap-1.5">
                  {onOpenGuide && (
                    <button
                      type="button"
                      onClick={() => onOpenGuide(guide.id)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#cfd6df] bg-white px-2.5 text-[11px] font-bold text-[#0f2342] transition-colors hover:border-[#0073b7] hover:text-[#0073b7]"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Ver</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => void handleDownloadSingle(guide)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#06143d] px-2.5 text-[11px] font-bold text-white transition-colors hover:bg-[#102766] disabled:opacity-60"
                  >
                    <Download className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>HTML</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
