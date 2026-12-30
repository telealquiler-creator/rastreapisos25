import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calculator,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  Download,
  FolderCheck,
  Lightbulb,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  GUIDE_CATEGORIES,
  GuideCategoryId,
  GuideOperationFilter,
  GuidePillarId,
  PROPERTY_GUIDES_CATALOG,
  PropertyGuideItem,
  buildPrintableCatalogGuideHtml,
  getCatalogGuideDownloadFilename,
  searchPropertyGuides,
} from '../lib/propertyGuidesCatalog';
import { GuideChecksMap, loadGuideChecks, saveGuideChecks, toggleGuideCheck } from '../lib/rentalGuides';

interface GuidesLibraryViewProps {
  onBackToSearch: () => void;
  initialQuery?: string;
}

const RP_LOGO_PATH = '/assets/aistudio/image_99db041c.png';

const PILLAR_ICONS: Record<GuidePillarId, typeof ShieldAlert> = {
  seguridad: ShieldAlert,
  documentacion: FolderCheck,
  busqueda: Compass,
  errores: Lightbulb,
  presupuesto: Calculator,
};

const ACCENT_STYLES: Record<
  PropertyGuideItem['accent'],
  {
    badge: string;
    iconBg: string;
    callout: string;
    btn: string;
  }
> = {
  amber: {
    badge: 'bg-[#fef3c7] text-[#92400e]',
    iconBg: 'bg-[#fffbeb] text-[#b45309]',
    callout: 'border-[#fcd34d] bg-[#fffbeb] text-[#92400e]',
    btn: 'bg-[#b45309] hover:bg-[#92400e]',
  },
  blue: {
    badge: 'bg-[#dbeafe] text-[#1e40af]',
    iconBg: 'bg-[#eff6ff] text-[#0073b7]',
    callout: 'border-[#93c5fd] bg-[#eff6ff] text-[#1e3a8a]',
    btn: 'bg-[#0073b7] hover:bg-[#005a8f]',
  },
  emerald: {
    badge: 'bg-[#d1fae5] text-[#065f46]',
    iconBg: 'bg-[#ecfdf5] text-[#0b7a4b]',
    callout: 'border-[#6ee7b7] bg-[#ecfdf5] text-[#065f46]',
    btn: 'bg-[#0b7a4b] hover:bg-[#09623d]',
  },
  coral: {
    badge: 'bg-[#fee2e2] text-[#991b1b]',
    iconBg: 'bg-[#fff4f2] text-[#e63e28]',
    callout: 'border-[#fca5a5] bg-[#fff4f2] text-[#991b1b]',
    btn: 'bg-[#e63e28] hover:bg-[#c5301c]',
  },
  violet: {
    badge: 'bg-[#ede9fe] text-[#5b21b6]',
    iconBg: 'bg-[#f5f3ff] text-[#6d28d9]',
    callout: 'border-[#c4b5fd] bg-[#f5f3ff] text-[#5b21b6]',
    btn: 'bg-[#6d28d9] hover:bg-[#5b21b6]',
  },
};

const QUICK_SEARCH_CHIPS: ReadonlyArray<string> = [
  'alquiler habitación',
  'alquiler piso',
  'compra piso',
  'compra chalet rústico',
  'casa usada reforma',
  'garaje',
  'terreno',
  'local',
  'vender chalet',
  'trastero',
];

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

export function GuidesLibraryView({
  onBackToSearch,
  initialQuery = '',
}: GuidesLibraryViewProps) {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [operationFilter, setOperationFilter] = useState<GuideOperationFilter>('todas');
  const [categoryFilter, setCategoryFilter] = useState<GuideCategoryId | 'todas'>('todas');
  const [activeGuideId, setActiveGuideId] = useState<string | null>(null);
  const [checks, setChecks] = useState<GuideChecksMap>(() => loadGuideChecks());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredGuides = useMemo(
    () =>
      searchPropertyGuides(searchQuery, {
        categoryId: categoryFilter,
        operation: operationFilter,
      }),
    [searchQuery, categoryFilter, operationFilter]
  );

  const activeGuide = useMemo(
    () => PROPERTY_GUIDES_CATALOG.find((g) => g.id === activeGuideId) || null,
    [activeGuideId]
  );

  const activeFamilyGuides = useMemo(
    () =>
      activeGuide
        ? PROPERTY_GUIDES_CATALOG.filter((g) => g.categoryId === activeGuide.categoryId)
        : [],
    [activeGuide]
  );

  const activeFamilyIndex = useMemo(
    () =>
      activeGuide
        ? activeFamilyGuides.findIndex((g) => g.id === activeGuide.id)
        : -1,
    [activeGuide, activeFamilyGuides]
  );

  useEffect(() => {
    if (!activeGuideId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveGuideId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeGuideId]);

  const handleToggleCheck = (itemId: string) => {
    setChecks((prev) => {
      const next = toggleGuideCheck(prev, itemId);
      saveGuideChecks(next);
      return next;
    });
  };

  const handleResetGuideChecks = (guide: PropertyGuideItem) => {
    setChecks((prev) => {
      const next = { ...prev };
      for (const item of guide.checklist) {
        delete next[item.id];
      }
      saveGuideChecks(next);
      return next;
    });
  };

  const handleCopyScript = async (guide: PropertyGuideItem) => {
    try {
      await navigator.clipboard.writeText(guide.script.text);
      setCopiedId(guide.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === guide.id ? null : prev)), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadGuide = (guide: PropertyGuideItem) => {
    const html = buildPrintableCatalogGuideHtml(guide, checks, `${window.location.origin}${RP_LOGO_PATH}`);
    triggerHtmlDownload(html, getCatalogGuideDownloadFilename(guide));
  };

  const handlePrintGuide = (guide: PropertyGuideItem) => {
    const html = buildPrintableCatalogGuideHtml(guide, checks, `${window.location.origin}${RP_LOGO_PATH}`);
    printHtmlViaIframe(html);
  };

  const getProgress = (guide: PropertyGuideItem) => {
    const total = guide.checklist.length;
    const done = guide.checklist.filter((i) => Boolean(checks[i.id])).length;
    return { done, total, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
  };

  return (
    <div className="space-y-6" data-testid="guides-library-view">
      {/* Header + Instant Keyword Search */}
      <section className="rounded-2xl border border-[#dce3ec] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#fffbeb] text-[#b45309]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-extrabold tracking-wide text-[#92400e] uppercase">
                Biblioteca completa · {PROPERTY_GUIDES_CATALOG.length} guías prácticas distintas
              </p>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#06143d]">
                Guías Premium por tipo de inmueble y operación
              </h1>
              <p className="mt-1 max-w-3xl text-sm text-[#5c6f84]">
                5 guías adaptadas para cada tipo real: habitación, piso en alquiler, chalet en alquiler,
                compra de piso urbano, chalet o casa rústica, casa usada a reformar, venta de vivienda,
                garaje, terreno, local/nave/oficina y trastero.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onBackToSearch}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-[#cfd6df] bg-white px-3.5 text-xs font-bold text-[#0f2342] transition-colors hover:bg-[#f8fafc]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver al buscador</span>
          </button>
        </div>

        {/* Search Input + Operation Tabs */}
        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748b]"
              aria-hidden="true"
            />
            <input
              type="search"
              data-testid="guides-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Busca por tipo de inmueble y operación (ej.: compra chalet rústico, garaje, terreno, alquiler habitación...)"
              className="h-11 w-full rounded-xl border border-[#cfd6df] bg-[#f8fafc] pr-10 pl-10 text-sm font-medium text-[#0f2342] focus:border-[#06143d] focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#64748b] hover:text-[#06143d]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {(
              [
                ['todas', 'Todas'],
                ['alquiler', 'Alquiler'],
                ['compra', 'Compra'],
                ['venta', 'Venta'],
              ] as ReadonlyArray<[GuideOperationFilter, string]>
            ).map(([op, label]) => (
              <button
                key={op}
                type="button"
                onClick={() => setOperationFilter(op)}
                className={`h-10 rounded-lg px-3.5 text-xs font-extrabold transition-colors ${
                  operationFilter === op
                    ? 'bg-[#06143d] text-white'
                    : 'border border-[#cfd6df] bg-white text-[#4f6278] hover:border-[#06143d] hover:text-[#06143d]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Quick keyword suggestions */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-[#64748b]">Búsquedas rápidas:</span>
          {QUICK_SEARCH_CHIPS.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                setSearchQuery(term);
                setCategoryFilter('todas');
                setOperationFilter('todas');
              }}
              className="rounded-md border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1 text-[11px] font-semibold text-[#334155] transition-colors hover:border-[#0073b7] hover:bg-[#eff6ff] hover:text-[#0073b7]"
            >
              {term}
            </button>
          ))}
        </div>

        {/* Category Filter Row */}
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#e6ecf2] pt-4">
          <button
            type="button"
            onClick={() => setCategoryFilter('todas')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              categoryFilter === 'todas'
                ? 'bg-[#ff4d36] text-white'
                : 'border border-[#e2e8f0] bg-white text-[#334155] hover:bg-[#f8fafc]'
            }`}
          >
            Todos los tipos ({PROPERTY_GUIDES_CATALOG.length})
          </button>
          {GUIDE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                categoryFilter === cat.id
                  ? 'bg-[#ff4d36] text-white'
                  : 'border border-[#e2e8f0] bg-white text-[#334155] hover:bg-[#f8fafc]'
              }`}
            >
              {cat.shortLabel}
            </button>
          ))}
        </div>
      </section>

      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-sm font-bold text-[#06143d] tabular-nums" data-testid="guides-results-count">
          {filteredGuides.length}{' '}
          {filteredGuides.length === 1 ? 'guía encontrada' : 'guías encontradas'}
          {searchQuery.trim() ? ` para «${searchQuery.trim()}»` : ''}
        </p>
        {(searchQuery || categoryFilter !== 'todas' || operationFilter !== 'todas') && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCategoryFilter('todas');
              setOperationFilter('todas');
            }}
            className="text-xs font-bold text-[#0073b7] hover:underline"
          >
            Ver las {PROPERTY_GUIDES_CATALOG.length} guías
          </button>
        )}
      </div>

      {/* Guides Grid */}
      {filteredGuides.length === 0 ? (
        <div className="rounded-2xl border border-[#dce3ec] bg-white p-10 text-center">
          <p className="text-base font-extrabold text-[#06143d]">
            No encontramos guías para «{searchQuery}»
          </p>
          <p className="mt-1 text-sm text-[#5c6f84]">
            Prueba con palabras como <strong>chalet rústico</strong>, <strong>garaje</strong>,{' '}
            <strong>terreno</strong>, <strong>casa usada</strong>, <strong>local</strong> o{' '}
            <strong>alquiler habitación</strong>.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredGuides.map((guide) => {
            const Icon = PILLAR_ICONS[guide.pillar];
            const accent = ACCENT_STYLES[guide.accent];
            const progress = getProgress(guide);
            return (
              <article
                key={guide.id}
                data-testid={`guide-card-${guide.id}`}
                className="flex h-full flex-col justify-between rounded-2xl border border-[#dce3ec] bg-white p-5 transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${accent.iconBg}`}>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="flex flex-wrap justify-end gap-1">
                      <span className="rounded-md bg-[#f1f5f9] px-2 py-0.5 text-[10px] font-extrabold text-[#334155]">
                        {guide.operationLabel}
                      </span>
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${accent.badge}`}>
                        {guide.shortTitle}
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 text-[11px] font-bold text-[#64748b]">
                    {guide.categoryLabel}
                  </p>
                  <h2 className="mt-1 font-display text-base font-extrabold leading-snug text-[#06143d]">
                    {guide.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5c6f84]">
                    {guide.subtitle}
                  </p>
                </div>

                <div className="mt-4 space-y-3 border-t border-[#eef2f6] pt-3">
                  <div className="flex items-center justify-between text-[11px] text-[#64748b] tabular-nums">
                    <span>Lectura: {guide.readingTime}</span>
                    <span>
                      Checklist: {progress.done}/{progress.total} ({progress.pct} %)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveGuideId(guide.id)}
                      className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-extrabold text-white transition-colors ${accent.btn}`}
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Leer guía</span>
                    </button>
                    <button
                      type="button"
                      title="Descargar guía en HTML"
                      onClick={() => handleDownloadGuide(guide)}
                      className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-[#cfd6df] bg-white px-2.5 text-xs font-bold text-[#0f2342] transition-colors hover:border-[#06143d]"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Guide Reader Modal */}
      {activeGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#06143d]/60 p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          data-testid="guide-reader-modal"
          onClick={() => setActiveGuideId(null)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <header className="flex items-start justify-between gap-4 bg-[#06143d] px-5 py-4 text-white sm:px-6">
              <div className="min-w-0">
                <p className="text-[11px] font-bold tracking-wide text-[#fde68a] uppercase">
                  {activeGuide.categoryLabel} · {activeGuide.operationLabel} · {activeGuide.pillarLabel}
                </p>
                <h2 className="mt-1 font-display text-lg font-extrabold leading-snug sm:text-xl">
                  {activeGuide.title}
                </h2>
                <p className="mt-1 text-xs text-white/80">{activeGuide.subtitle}</p>
              </div>
              <button
                type="button"
                aria-label="Cerrar guía"
                onClick={() => setActiveGuideId(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </header>

            {/* Family Switcher Bar */}
            {activeFamilyGuides.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5 border-b border-[#e2e8f0] bg-[#f8fafc] px-5 py-2.5 sm:px-6">
                {activeFamilyGuides.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setActiveGuideId(g.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      g.id === activeGuide.id
                        ? 'bg-[#06143d] text-white'
                        : 'border border-[#cfd6df] bg-white text-[#334155] hover:bg-[#e2e8f0]'
                    }`}
                  >
                    {g.shortTitle}
                  </button>
                ))}
              </div>
            )}

            {/* Modal Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
              <div className={`rounded-xl border p-4 text-sm font-medium ${ACCENT_STYLES[activeGuide.accent].callout}`}>
                <strong className="font-extrabold">Regla de oro:</strong> {activeGuide.goldenRule}
              </div>

              {activeGuide.sections.map((section) => (
                <section
                  key={section.title}
                  className="rounded-xl border border-[#e2e8f0] bg-white p-4"
                >
                  <h3 className="font-display text-sm font-extrabold text-[#06143d]">
                    {section.title}
                  </h3>
                  <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#334155] sm:text-[13px]">
                    {section.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff4d36]" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}

              {/* Interactive Checklist */}
              <section className="rounded-xl border border-[#dce3ec] bg-[#f8fafc] p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-extrabold text-[#06143d]">
                    Lista de comprobación ({getProgress(activeGuide).done}/{getProgress(activeGuide).total})
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleResetGuideChecks(activeGuide)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#64748b] hover:text-[#06143d]"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Reiniciar</span>
                  </button>
                </div>
                <div className="mt-3 space-y-2">
                  {activeGuide.checklist.map((item) => {
                    const checked = Boolean(checks[item.id]);
                    return (
                      <label
                        key={item.id}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-xs transition-colors ${
                          checked
                            ? 'border-[#86efac] bg-[#ecfdf5] text-[#065f46]'
                            : 'border-[#e2e8f0] bg-white text-[#0f2342]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleCheck(item.id)}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-[#0b7a4b]"
                        />
                        <span className={checked ? 'line-through font-medium' : 'font-semibold'}>
                          {item.label}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </section>

              {/* Ready-to-copy Script */}
              <section className="rounded-xl border border-[#93c5fd] bg-[#eff6ff] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-extrabold text-[#1e3a8a]">
                    {activeGuide.script.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => void handleCopyScript(activeGuide)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0073b7] px-3 text-[11px] font-extrabold text-white transition-colors hover:bg-[#005a8f]"
                  >
                    {copiedId === activeGuide.id ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copiar texto</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#1e293b] sm:text-[13px]">
                  {activeGuide.script.text}
                </p>
              </section>
            </div>

            {/* Modal Footer */}
            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] bg-[#f8fafc] px-5 py-3 sm:px-6">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={activeFamilyIndex <= 0}
                  onClick={() =>
                    activeFamilyIndex > 0 &&
                    setActiveGuideId(activeFamilyGuides[activeFamilyIndex - 1].id)
                  }
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#cfd6df] bg-white px-2.5 text-xs font-bold text-[#0f2342] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Anterior</span>
                </button>
                <button
                  type="button"
                  disabled={
                    activeFamilyIndex < 0 ||
                    activeFamilyIndex >= activeFamilyGuides.length - 1
                  }
                  onClick={() =>
                    activeFamilyIndex >= 0 &&
                    activeFamilyIndex < activeFamilyGuides.length - 1 &&
                    setActiveGuideId(activeFamilyGuides[activeFamilyIndex + 1].id)
                  }
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#cfd6df] bg-white px-2.5 text-xs font-bold text-[#0f2342] disabled:opacity-40"
                >
                  <span>Siguiente</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePrintGuide(activeGuide)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#cfd6df] bg-white px-3 text-xs font-bold text-[#0f2342] hover:bg-[#e2e8f0]"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadGuide(activeGuide)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#06143d] px-3.5 text-xs font-bold text-white hover:bg-[#102766]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Descargar HTML</span>
                </button>
              </div>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
