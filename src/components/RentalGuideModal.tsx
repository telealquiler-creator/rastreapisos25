import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  Compass,
  Copy,
  Download,
  FolderCheck,
  Lightbulb,
  Lock,
  Printer,
  RotateCcw,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  GuideChecksMap,
  GuideListingContext,
  RENTAL_GUIDES,
  RentalGuide,
  RentalGuideId,
  buildCombinedPrintableGuidesHtml,
  buildPrintableGuideHtml,
  calculateIncomeRequirement,
  getCombinedGuidesDownloadFilename,
  getGuideDownloadFilename,
  getGuideProgress,
  getPropertyGuideTerms,
  getTailoredRentalGuide,
  getTailoredRentalGuides,
  loadGuideChecks,
  saveGuideChecks,
  toggleGuideCheck,
} from '../lib/rentalGuides';

interface RentalGuideModalProps {
  guideId: RentalGuideId | null;
  onChangeGuide: (id: RentalGuideId) => void;
  onClose: () => void;
  locked?: boolean;
  onUpgradeClick?: () => void;
  listingContext?: GuideListingContext | null;
}

const RP_LOGO_PATH = '/assets/aistudio/image_99db041c.png';

const GUIDE_ICONS: Record<RentalGuideId, typeof ShieldAlert> = {
  'anti-estafa': ShieldAlert,
  documentos: FolderCheck,
  'encontrar-habitacion': Compass,
  'motivos-rechazo': Lightbulb,
  'cuanto-ganar': Calculator,
};

const ACCENT_STYLES: Record<
  RentalGuide['accent'],
  {
    headerTag: string;
    calloutBg: string;
    calloutBorder: string;
    calloutText: string;
    tabActive: string;
    progressBar: string;
    tagBg: string;
  }
> = {
  amber: {
    headerTag: 'text-[#fde68a]',
    calloutBg: 'bg-[#fffbeb]',
    calloutBorder: 'border-[#fcd34d]',
    calloutText: 'text-[#92400e]',
    tabActive: 'bg-[#b45309] text-white border-[#b45309]',
    progressBar: 'bg-[#d97706]',
    tagBg: 'bg-[#fef3c7] text-[#92400e]',
  },
  blue: {
    headerTag: 'text-[#93c5fd]',
    calloutBg: 'bg-[#eff6ff]',
    calloutBorder: 'border-[#93c5fd]',
    calloutText: 'text-[#1e3a8a]',
    tabActive: 'bg-[#0073b7] text-white border-[#0073b7]',
    progressBar: 'bg-[#0073b7]',
    tagBg: 'bg-[#dbeafe] text-[#1d4ed8]',
  },
  emerald: {
    headerTag: 'text-[#86efac]',
    calloutBg: 'bg-[#ecfdf5]',
    calloutBorder: 'border-[#6ee7b7]',
    calloutText: 'text-[#065f46]',
    tabActive: 'bg-[#0b7a4b] text-white border-[#0b7a4b]',
    progressBar: 'bg-[#0b7a4b]',
    tagBg: 'bg-[#d1fae5] text-[#065f46]',
  },
  coral: {
    headerTag: 'text-[#ffb4a9]',
    calloutBg: 'bg-[#fff4f2]',
    calloutBorder: 'border-[#fca5a5]',
    calloutText: 'text-[#991b1b]',
    tabActive: 'bg-[#e63e28] text-white border-[#e63e28]',
    progressBar: 'bg-[#ff4d36]',
    tagBg: 'bg-[#fee2e2] text-[#b91c1c]',
  },
  violet: {
    headerTag: 'text-[#ddd6fe]',
    calloutBg: 'bg-[#f5f3ff]',
    calloutBorder: 'border-[#c4b5fd]',
    calloutText: 'text-[#5b21b6]',
    tabActive: 'bg-[#6d28d9] text-white border-[#6d28d9]',
    progressBar: 'bg-[#7c3aed]',
    tagBg: 'bg-[#ede9fe] text-[#5b21b6]',
  },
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

export function RentalGuideModal({
  guideId,
  onChangeGuide,
  onClose,
  locked = false,
  onUpgradeClick,
  listingContext = null,
}: RentalGuideModalProps) {
  const [checks, setChecks] = useState<GuideChecksMap>(() => loadGuideChecks());
  const [copiedScriptId, setCopiedScriptId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [calcRent, setCalcRent] = useState<string>('500');
  const [calcIncome, setCalcIncome] = useState<string>('1500');

  useEffect(() => {
    if (!guideId) return;
    setChecks(loadGuideChecks());
    setCopiedScriptId(null);
  }, [guideId]);

  useEffect(() => {
    if (!guideId) return;
    if (listingContext?.price && listingContext.price > 0) {
      setCalcRent(String(Math.round(listingContext.price)));
      setCalcIncome(String(Math.ceil(listingContext.price / 0.35 / 50) * 50));
    } else if (listingContext?.propertyType === 'Habitación') {
      setCalcRent('450');
      setCalcIncome('1400');
    } else if (listingContext?.propertyType === 'Estudio') {
      setCalcRent('750');
      setCalcIncome('2200');
    } else if (listingContext?.propertyType === 'Ático') {
      setCalcRent('1200');
      setCalcIncome('3500');
    } else {
      setCalcRent('1000');
      setCalcIncome('3000');
    }
  }, [guideId, listingContext?.price, listingContext?.propertyType]);

  useEffect(() => {
    if (!guideId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [guideId, onClose]);

  if (!guideId) return null;

  const propertyType = listingContext?.propertyType ?? null;
  const propertyTerms = propertyType ? getPropertyGuideTerms(propertyType) : null;
  const tailoredGuides = getTailoredRentalGuides(propertyType);
  const guide = getTailoredRentalGuide(guideId, propertyType);
  const accent = ACCENT_STYLES[guide.accent];
  const HeaderIcon = GUIDE_ICONS[guide.id];
  const progress = getGuideProgress(guide, checks);

  const handleToggle = (itemId: string) => {
    setChecks((prev) => {
      const next = toggleGuideCheck(prev, itemId);
      saveGuideChecks(next);
      return next;
    });
  };

  const handleResetChecklist = () => {
    setChecks((prev) => {
      const next = { ...prev };
      for (const item of guide.checklist) {
        delete next[item.id];
      }
      saveGuideChecks(next);
      return next;
    });
  };

  const handleCopyScript = async (scriptId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedScriptId(scriptId);
      window.setTimeout(() => {
        setCopiedScriptId((prev) => (prev === scriptId ? null : prev));
      }, 2000);
    } catch {
      // ignore clipboard errors in restricted browsers
    }
  };

  const handleDownloadGuide = async () => {
    setIsExporting(true);
    try {
      const logoSrc = await resolveEmbeddedLogoDataUrl();
      const html = buildPrintableGuideHtml(guide, checks, logoSrc);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = getGuideDownloadFilename(guide, propertyType);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrintPdf = async () => {
    setIsExporting(true);
    try {
      const logoSrc = await resolveEmbeddedLogoDataUrl();
      const html = buildPrintableGuideHtml(guide, checks, logoSrc);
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
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadAllGuides = async () => {
    setIsExporting(true);
    try {
      const logoSrc = await resolveEmbeddedLogoDataUrl();
      const html = buildCombinedPrintableGuidesHtml(checks, logoSrc, propertyType);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = getCombinedGuidesDownloadFilename(propertyType);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrintAllGuides = async () => {
    setIsExporting(true);
    try {
      const logoSrc = await resolveEmbeddedLogoDataUrl();
      const html = buildCombinedPrintableGuidesHtml(checks, logoSrc, propertyType);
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
    } finally {
      setIsExporting(false);
    }
  };

  if (locked) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#06143d]/60 p-3 backdrop-blur-[2px] sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rental-guide-locked-title"
        onClick={onClose}
      >
        <div
          className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#dce3ec] bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="shrink-0 bg-gradient-to-r from-[#06143d] via-[#0f2342] to-[#163a6b] px-5 py-4 text-white sm:px-6">
            <div className="mb-3 flex items-center justify-between gap-3 border-b border-white/15 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center rounded-lg bg-white px-2.5 py-1 shadow-sm">
                  <img
                    src={RP_LOGO_PATH}
                    alt="RastreaPisos"
                    className="h-6 w-auto object-contain"
                  />
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-[#fde68a]/20 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-[#fde68a] uppercase">
                  <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Solo Premium</span>
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar aviso de guías Premium"
                className="shrink-0 rounded-lg bg-white/10 p-1.5 text-white/85 transition-colors hover:bg-white/20 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <h2
              id="rental-guide-locked-title"
              className="font-display text-xl font-extrabold leading-tight tracking-tight text-white sm:text-2xl"
            >
              Las {RENTAL_GUIDES.length} guías prácticas de RastreaPisos son exclusivas Premium
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-white/85 sm:text-[13px]">
              Activa un pase Premium para leerlas completas, copiar los mensajes listos para WhatsApp, marcar tus listas y descargarlas en HTML o PDF con el sello de RastreaPisos.
            </p>
          </div>

          <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-5 sm:p-6">
            {tailoredGuides.map((g) => {
              const Icon = GUIDE_ICONS[g.id];
              const isSelected = g.id === guide.id;
              return (
                <div
                  key={g.id}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 ${
                    isSelected
                      ? 'border-[#fcd34d] bg-[#fffbeb]'
                      : 'border-[#e2e8f0] bg-[#f8fafc]'
                  }`}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#0f2342] shadow-xs">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-[#06143d] sm:text-[13px]">
                        {g.title}
                      </p>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#e2e8f0] px-1.5 py-0.5 text-[10px] font-bold text-[#475569] uppercase">
                        <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                        <span>{g.readingTime}</span>
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#475569]">
                      {g.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#e6ecf2] bg-[#f8fafc] px-5 py-3.5 sm:px-6">
            <img
              src={RP_LOGO_PATH}
              alt="RastreaPisos"
              className="h-5 w-auto shrink-0 object-contain"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-lg border border-[#cfd6df] bg-white px-4 text-xs font-bold text-[#0f2342] transition-colors hover:bg-[#f1f5f9]"
              >
                Ahora no
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onUpgradeClick?.();
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#ff4d36] px-4 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#e63e28]"
              >
                <span>Ver planes Premium</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06143d]/60 p-3 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rental-guide-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#dce3ec] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top navy header with prominent RastreaPisos logo */}
        <div className="shrink-0 bg-gradient-to-r from-[#06143d] via-[#0f2342] to-[#163a6b] px-5 py-4 text-white sm:px-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center rounded-lg bg-white px-2.5 py-1 shadow-sm">
                <img
                  src={RP_LOGO_PATH}
                  alt="RastreaPisos"
                  className="h-6 w-auto object-contain"
                />
              </span>
              <span className="text-[11px] font-bold tracking-wide text-[#fde68a] uppercase">
                Exclusivo Premium
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isExporting}
                onClick={() => void handleDownloadGuide()}
                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#ff4d36] px-3 text-[11px] font-extrabold text-white transition-colors hover:bg-[#e63e28] disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Descargar guía</span>
              </button>
              <button
                type="button"
                disabled={isExporting}
                onClick={() => void handlePrintPdf()}
                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/25 bg-white/10 px-2.5 text-[11px] font-bold text-white transition-colors hover:bg-white/20 disabled:opacity-60"
                title="Imprimir o guardar en PDF con el logo de RastreaPisos"
              >
                <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">PDF / Imprimir</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar guía"
                className="shrink-0 rounded-lg bg-white/10 p-1.5 text-white/85 transition-colors hover:bg-white/20 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="min-w-0">
            <p
              className={`inline-flex flex-wrap items-center gap-1.5 text-[11px] font-bold tracking-wide uppercase ${accent.headerTag}`}
            >
              <HeaderIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Guía práctica RastreaPisos · Lectura {guide.readingTime}
                {propertyTerms ? ` · Adaptada a ${propertyTerms.noun}` : ''}
                {listingContext?.price ? ` (${listingContext.price} €/mes)` : ''}
              </span>
            </p>
            <h2
              id="rental-guide-modal-title"
              className="mt-1 font-display text-xl font-extrabold leading-tight tracking-tight text-white sm:text-2xl"
            >
              {guide.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-white/85 sm:text-[13px]">
              {guide.subtitle}
            </p>
          </div>

          {/* Quick switcher across all 5 guides */}
          <div
            role="tablist"
            aria-label="Cambiar de guía"
            className="mt-3.5 flex flex-wrap gap-1.5"
          >
            {tailoredGuides.map((g) => {
              const Icon = GUIDE_ICONS[g.id];
              const isActive = g.id === guide.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onChangeGuide(g.id)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                    isActive
                      ? ACCENT_STYLES[g.accent].tabActive
                      : 'border-white/20 bg-white/10 text-white/90 hover:bg-white/20'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{g.shortTitle}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable body with repeating subtle RastreaPisos watermark */}
        <div className="relative min-h-0 flex-1 overflow-y-auto">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 grid grid-cols-3 gap-6 overflow-hidden p-4 opacity-[0.055]"
          >
            {Array.from({ length: 12 }).map((_, idx) => (
              <div
                key={idx}
                className="flex flex-col items-center justify-center gap-1 -rotate-[22deg]"
              >
                <img
                  src={RP_LOGO_PATH}
                  alt=""
                  className="h-8 w-auto object-contain"
                />
                <span className="text-[9px] font-black tracking-[0.2em] text-[#06143d]">
                  RASTREAPISOS
                </span>
              </div>
            ))}
          </div>

          <div className="relative z-10 space-y-5 p-5 sm:p-6">
            {/* Golden rule callout stamped with RastreaPisos logo */}
            <div
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-[13px] font-semibold leading-relaxed ${accent.calloutBg} ${accent.calloutBorder} ${accent.calloutText}`}
            >
              <img
                src={RP_LOGO_PATH}
                alt="RastreaPisos"
                className="hidden h-7 w-auto shrink-0 rounded-md bg-white px-1.5 py-0.5 object-contain shadow-xs sm:block"
              />
              <span>{guide.keyRule}</span>
            </div>

            {guide.id === 'cuanto-ganar' && (() => {
              const rentNum = Number(calcRent.replace(',', '.'));
              const incomeNum = Number(calcIncome.replace(',', '.'));
              const calc = calculateIncomeRequirement(
                Number.isFinite(rentNum) ? rentNum : 0,
                Number.isFinite(incomeNum) && incomeNum > 0 ? incomeNum : null
              );
              return (
                <section className="rounded-xl border border-[#c4b5fd] bg-[#f5f3ff]/95 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="inline-flex items-center gap-1.5 font-display text-base font-extrabold text-[#4c1d95]">
                      <Calculator className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Calculadora rápida de solvencia</span>
                    </h3>
                    <img
                      src={RP_LOGO_PATH}
                      alt="RastreaPisos"
                      className="h-4 w-auto shrink-0 object-contain opacity-85"
                    />
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-[11px] font-bold text-[#4c1d95] uppercase">
                        {propertyTerms
                          ? `Alquiler mensual de ${propertyTerms.demo} (€)`
                          : 'Alquiler mensual (€)'}
                      </span>
                      <input
                        type="number"
                        min={100}
                        step={25}
                        value={calcRent}
                        onChange={(e) => setCalcRent(e.target.value)}
                        className="mt-1 h-9 w-full rounded-lg border border-[#c4b5fd] bg-white px-3 text-sm font-bold text-[#0f2342] tabular-nums focus:border-[#6d28d9] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] font-bold text-[#4c1d95] uppercase">
                        Tus ingresos netos/mes (€)
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={50}
                        value={calcIncome}
                        onChange={(e) => setCalcIncome(e.target.value)}
                        placeholder="Ej: 1500 (o suma de pareja)"
                        className="mt-1 h-9 w-full rounded-lg border border-[#c4b5fd] bg-white px-3 text-sm font-bold text-[#0f2342] tabular-nums focus:border-[#6d28d9] focus:outline-none"
                      />
                    </label>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <div className="rounded-lg border border-[#ddd6fe] bg-white px-3 py-2">
                      <p className="text-[10px] font-bold text-[#64748b] uppercase">
                        Seguro impago (35 %)
                      </p>
                      <p className="text-base font-extrabold text-[#4c1d95] tabular-nums">
                        {calc.strictMinNet.toLocaleString('es-ES')} €
                      </p>
                    </div>
                    <div className="rounded-lg border border-[#ddd6fe] bg-white px-3 py-2">
                      <p className="text-[10px] font-bold text-[#64748b] uppercase">
                        Particular flexible (40 %)
                      </p>
                      <p className="text-base font-extrabold text-[#0f2342] tabular-nums">
                        {calc.flexibleMinNet.toLocaleString('es-ES')} €
                      </p>
                    </div>
                    <div
                      className={`rounded-lg border px-3 py-2 ${
                        calc.status === 'ideal'
                          ? 'border-[#86efac] bg-[#ecfdf5] text-[#065f46]'
                          : calc.status === 'acceptable'
                          ? 'border-[#fcd34d] bg-[#fffbeb] text-[#92400e]'
                          : calc.status === 'tight'
                          ? 'border-[#fca5a5] bg-[#fff4f2] text-[#991b1b]'
                          : 'border-[#e2e8f0] bg-white text-[#64748b]'
                      }`}
                    >
                      <p className="text-[10px] font-bold uppercase opacity-80">
                        Tu esfuerzo
                      </p>
                      <p className="text-sm font-extrabold tabular-nums">
                        {calc.ratioPercent === null
                          ? 'Introduce ingresos'
                          : `${calc.ratioPercent} % · ${
                              calc.status === 'ideal'
                                ? 'Encaje alto'
                                : calc.status === 'acceptable'
                                ? 'Aceptable'
                                : 'Justo (usa aval)'
                            }`}
                      </p>
                    </div>
                  </div>
                </section>
              );
            })()}

            {/* Sections */}
            {guide.sections.map((section) => (
              <section key={section.heading} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-extrabold text-[#06143d]">
                    {section.heading}
                  </h3>
                  <img
                    src={RP_LOGO_PATH}
                    alt="RastreaPisos"
                    className="h-4 w-auto shrink-0 object-contain opacity-85"
                  />
                </div>
                <div className="divide-y divide-[#eef2f6] rounded-xl border border-[#e2e8f0] bg-white/95">
                  {section.points.map((point) => (
                    <div key={point.title} className="px-4 py-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-sm font-bold text-[#0f2342]">
                          {point.title}
                        </p>
                        {point.tag && (
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${accent.tagBg}`}
                          >
                            {point.tag}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[13px] leading-relaxed text-[#475569]">
                        {point.detail}
                      </p>
                    </div>
                  ))}
                  <div className="flex items-center justify-end gap-1.5 bg-[#f8fafc] px-4 py-1.5 text-[10px] font-bold tracking-wide text-[#64748b] uppercase">
                    <span>Guía exclusiva Premium · RastreaPisos</span>
                  </div>
                </div>
              </section>
            ))}

            {/* Problem -> Solution comparison (guide 4) */}
            {guide.comparisons && (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-extrabold text-[#06143d]">
                    {guide.comparisons.heading}
                  </h3>
                  <img
                    src={RP_LOGO_PATH}
                    alt="RastreaPisos"
                    className="h-4 w-auto shrink-0 object-contain opacity-85"
                  />
                </div>
                <div className="space-y-2">
                  {guide.comparisons.rows.map((row) => (
                    <div
                      key={row.problem}
                      className="grid gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc]/95 p-3.5 sm:grid-cols-[1fr_auto_1fr] sm:items-center"
                    >
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#b91c1c]">
                          Lo que frena al dueño
                        </p>
                        <p className="mt-0.5 text-[13px] font-semibold text-[#0f2342]">
                          {row.problem}
                        </p>
                      </div>
                      <ArrowRight
                        className="hidden h-4 w-4 shrink-0 text-[#64748b] sm:block"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#0b7a4b]">
                          Solución práctica
                        </p>
                        <p className="mt-0.5 text-[13px] leading-relaxed text-[#334155]">
                          {row.solution}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Copyable scripts */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-extrabold text-[#06143d]">
                  Mensajes listos para copiar y enviar
                </h3>
                <img
                  src={RP_LOGO_PATH}
                  alt="RastreaPisos"
                  className="h-4 w-auto shrink-0 object-contain opacity-85"
                />
              </div>
              <div className="space-y-2.5">
                {guide.scripts.map((script) => {
                  const isCopied = copiedScriptId === script.id;
                  return (
                    <div
                      key={script.id}
                      className="rounded-xl border border-[#dbeafe] bg-[#f8fbff]/95 p-3.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#0f2342]">
                            {script.title}
                          </p>
                          <p className="text-xs text-[#64748b]">{script.context}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopyScript(script.id, script.text)}
                          className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#cfd6df] bg-white px-3 text-xs font-bold text-[#0f2342] transition-colors hover:border-[#0073b7] hover:text-[#0073b7]"
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#0b7a4b]" />
                              <span>Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p className="mt-2.5 rounded-lg border border-[#e2e8f0] bg-white px-3 py-2.5 text-[13px] leading-relaxed text-[#334155]">
                        {script.text}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Interactive saved checklist */}
            <section className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc]/95 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-extrabold text-[#06143d]">
                    {guide.checklistTitle}
                  </h3>
                  <p className="text-xs text-[#64748b] tabular-nums">
                    {progress.completed} de {progress.total} completados ({progress.percent} %) · Se guarda en tu navegador
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <img
                    src={RP_LOGO_PATH}
                    alt="RastreaPisos"
                    className="h-4 w-auto shrink-0 object-contain opacity-85"
                  />
                  {progress.completed > 0 && (
                    <button
                      type="button"
                      onClick={handleResetChecklist}
                      className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[#64748b] transition-colors hover:bg-white hover:text-[#0f2342]"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Desmarcar</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#e2e8f0]">
                <div
                  className={`h-full transition-all duration-200 ${accent.progressBar}`}
                  style={{ width: `${progress.percent}%` }}
                />
              </div>

              <div className="mt-3 space-y-2">
                {guide.checklist.map((item) => {
                  const checked = Boolean(checks[item.id]);
                  return (
                    <label
                      key={item.id}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors ${
                        checked
                          ? 'border-[#86efac] bg-[#f0fdf4]'
                          : 'border-[#e2e8f0] bg-white hover:border-[#cbd5e1]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggle(item.id)}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#0b7a4b]"
                      />
                      <span className="min-w-0">
                        <span
                          className={`block text-[13px] font-semibold leading-snug ${
                            checked ? 'text-[#14532d] line-through' : 'text-[#0f2342]'
                          }`}
                        >
                          {item.label}
                        </span>
                        {item.hint && (
                          <span className="mt-0.5 block text-xs text-[#64748b]">
                            {item.hint}
                          </span>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          </div>
        </div>

        {/* Full-pack quick download bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#fde68a] bg-[#fffbeb] px-5 py-2.5 sm:px-6">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#92400e]">
            <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Pack completo: las {RENTAL_GUIDES.length} guías juntas</span>
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="modal-download-all-html"
              disabled={isExporting}
              onClick={() => void handleDownloadAllGuides()}
              className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-lg bg-[#06143d] px-2.5 text-[11px] font-bold text-white transition-colors hover:bg-[#102766] disabled:opacity-60"
            >
              <Download className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Descargar pack (HTML)</span>
            </button>
            <button
              type="button"
              data-testid="modal-download-all-pdf"
              disabled={isExporting}
              onClick={() => void handlePrintAllGuides()}
              className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-lg border border-[#fcd34d] bg-white px-2.5 text-[11px] font-bold text-[#92400e] transition-colors hover:bg-[#fef3c7] disabled:opacity-60"
            >
              <Printer className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>PDF ({RENTAL_GUIDES.length})</span>
            </button>
          </div>
        </div>

        {/* Footer with RastreaPisos logo & download reminder */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#e6ecf2] bg-[#f8fafc] px-5 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <img
              src={RP_LOGO_PATH}
              alt="RastreaPisos"
              className="h-5 w-auto shrink-0 object-contain"
            />
            <p className="text-[11px] text-[#64748b]">
              Guía exclusiva Premium · Consejos orientativos.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isExporting}
              onClick={() => void handleDownloadGuide()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#cfd6df] bg-white px-3.5 text-xs font-bold text-[#0f2342] transition-colors hover:border-[#ff4d36] hover:text-[#ff4d36] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Descargar</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-9 shrink-0 rounded-lg bg-[#06143d] px-5 text-xs font-bold text-white transition-colors hover:bg-[#0f2342]"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
