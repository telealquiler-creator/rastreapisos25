import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  HelpCircle,
  ListChecks,
  MapPin,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  UserCircle2,
  X,
} from 'lucide-react';
import type { AppView } from '../types';
import {
  APP_FAQ_CATEGORIES,
  APP_FAQ_ITEMS,
  AppFaqCategoryId,
  AppFaqItem,
  filterAppFaqItems,
  formatAppFaqCopyText,
} from '../lib/appFaq';

interface AppFaqViewProps {
  onBackToSearch: () => void;
  onNavigate: (view: AppView) => void;
}

const CATEGORY_ICON: Record<AppFaqCategoryId, typeof HelpCircle> = {
  filtros: SlidersHorizontal,
  cuenta: UserCircle2,
  anuncio: MapPin,
  'perfil-facturas-visitas': UserCircle2,
  'tienda-contactar': ShoppingBag,
  'solvente-historia': Sparkles,
  recursos: BookMarked,
  listas: ListChecks,
};

export function AppFaqView({ onBackToSearch, onNavigate }: AppFaqViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'todas' | AppFaqCategoryId>('todas');
  const [query, setQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(['app-faq-1', 'app-faq-10', 'app-faq-11', 'app-faq-23'])
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredItems = useMemo(
    () => filterAppFaqItems(categoryFilter, query),
    [categoryFilter, query]
  );

  const categoryCounts = useMemo(() => {
    const map: Record<AppFaqCategoryId, number> = {
      filtros: 0,
      cuenta: 0,
      anuncio: 0,
      'perfil-facturas-visitas': 0,
      'tienda-contactar': 0,
      'solvente-historia': 0,
      recursos: 0,
      listas: 0,
    };
    for (const item of APP_FAQ_ITEMS) {
      map[item.categoryId] += 1;
    }
    return map;
  }, []);

  const groupedItems = useMemo(() => {
    const groups: Array<{ categoryId: AppFaqCategoryId; items: AppFaqItem[] }> = [];
    for (const item of filteredItems) {
      const last = groups[groups.length - 1];
      if (last && last.categoryId === item.categoryId) {
        last.items.push(item);
      } else {
        groups.push({ categoryId: item.categoryId, items: [item] });
      }
    }
    return groups;
  }, [filteredItems]);

  const toggleItem = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAllVisible = () => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      for (const item of filteredItems) next.add(item.id);
      return next;
    });
  };

  const collapseAllVisible = () => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      for (const item of filteredItems) next.delete(item.id);
      return next;
    });
  };

  const handleCopy = async (item: AppFaqItem) => {
    try {
      await navigator.clipboard.writeText(formatAppFaqCopyText(item));
      setCopiedId(item.id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === item.id ? null : cur));
      }, 2000);
    } catch {
      // Clipboard may be restricted inside preview frames
    }
  };

  return (
    <section
      data-testid="app-faq-view"
      className="mx-auto max-w-5xl space-y-5 pb-12"
    >
      {/* Top navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToSearch}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6dee8] bg-white px-3 py-1.5 text-xs font-bold text-[#0f2342] transition-colors hover:border-[#0073b7] hover:text-[#0073b7]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Volver a buscar pisos
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('faq')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3 py-1.5 text-xs font-bold text-[#1e40af] transition-colors hover:bg-[#dbeafe]"
          >
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Preguntas frecuentes inmobiliarias (44)</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('contactar')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6dee8] bg-white px-3 py-1.5 text-xs font-bold text-[#0f2342] transition-colors hover:border-[#ff4d36] hover:text-[#ff4d36]"
          >
            <span>Contactar con soporte</span>
          </button>
        </div>
      </div>

      {/* Hero banner */}
      <div className="overflow-hidden rounded-2xl border border-[#dce3ec] bg-white">
        <div className="bg-[#06143d] px-5 py-6 text-white sm:px-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 text-[11px] font-bold tracking-wide uppercase">
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Guía de uso de RastreaPisos · Mi cuenta
              </div>
              <h1 className="mt-2.5 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                Preguntas frecuentes de RastreaPisos
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#cbd5e1]">
                Todas las respuestas sobre cómo sacar el máximo partido a la página: filtros,
                anuncios, «¿Cómo es la zona?», Perfil, Facturas, Visitas, Tienda a la carta,
                Contactar, Solvente, Historia de…, recursos inmobiliarios y todas tus listas.
              </p>
            </div>

            <div className="flex shrink-0 gap-2 text-center">
              <div className="rounded-xl bg-white/10 px-3.5 py-2">
                <p className="font-mono text-xl font-extrabold tabular-nums">
                  {APP_FAQ_ITEMS.length}
                </p>
                <p className="text-[10px] font-bold tracking-wide text-[#cbd5e1] uppercase">
                  FAQs
                </p>
              </div>
              <div className="rounded-xl bg-white/10 px-3.5 py-2">
                <p className="font-mono text-xl font-extrabold tabular-nums">
                  {APP_FAQ_CATEGORIES.length}
                </p>
                <p className="text-[10px] font-bold tracking-wide text-[#cbd5e1] uppercase">
                  Bloques
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and blog-style category filter strip */}
        <div className="p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <label htmlFor="app-faq-search-input" className="sr-only">
                Buscar en preguntas frecuentes de RastreaPisos
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748b]"
                aria-hidden="true"
              />
              <input
                id="app-faq-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar duda (filtros, viviendas, factura, visita, carrito, favoritos, no contesta, zona…)"
                className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] py-2.5 pr-9 pl-9 text-sm font-medium text-[#0f2342] placeholder-[#64748b] focus:border-[#0073b7] focus:bg-white focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Limpiar búsqueda"
                  onClick={() => setQuery('')}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[#64748b] hover:bg-[#e2e8f0] hover:text-[#0f2342]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={expandAllVisible}
                className="rounded-lg border border-[#d6dee8] bg-white px-2.5 py-2 text-xs font-bold text-[#0f2342] transition-colors hover:border-[#0073b7] hover:text-[#0073b7]"
              >
                Abrir todas
              </button>
              <button
                type="button"
                onClick={collapseAllVisible}
                className="rounded-lg border border-[#d6dee8] bg-white px-2.5 py-2 text-xs font-bold text-[#475569] transition-colors hover:bg-[#f1f5f9]"
              >
                Cerrar todas
              </button>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="app-faq-filter-todas"
              onClick={() => setCategoryFilter('todas')}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                categoryFilter === 'todas'
                  ? 'border-[#06143d] bg-[#06143d] text-white'
                  : 'border-[#d6dee8] bg-white text-[#334155] hover:bg-[#f1f5f9]'
              }`}
            >
              Todos los bloques ({APP_FAQ_ITEMS.length})
            </button>
            {APP_FAQ_CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICON[cat.id];
              const isActive = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  data-testid={`app-faq-filter-${cat.id}`}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                    isActive
                      ? cat.activeBtn
                      : 'border-[#d6dee8] bg-white text-[#334155] hover:bg-[#f1f5f9]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {cat.shortLabel} ({categoryCounts[cat.id]})
                  </span>
                </button>
              );
            })}
          </div>

          <p className="mt-2.5 text-xs font-semibold text-[#64748b] tabular-nums">
            Mostrando {filteredItems.length} de {APP_FAQ_ITEMS.length} preguntas frecuentes
            {query ? ` para «${query}»` : ''}
          </p>
        </div>
      </div>

      {/* Category blocks */}
      {groupedItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#cbd5e1] bg-white p-10 text-center">
          <p className="font-display text-base font-extrabold text-[#06143d]">
            No encontramos preguntas con «{query}»
          </p>
          <p className="mt-1 text-sm text-[#64748b]">
            Prueba con palabras como «filtros», «factura», «visitas», «tienda», «favoritos» o «alquilados».
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategoryFilter('todas');
            }}
            className="mt-4 rounded-lg bg-[#0073b7] px-4 py-2 text-xs font-bold text-white hover:bg-[#005a8f]"
          >
            Ver las {APP_FAQ_ITEMS.length} preguntas
          </button>
        </div>
      ) : (
        groupedItems.map((group) => {
          const cat = APP_FAQ_CATEGORIES.find((c) => c.id === group.categoryId)!;
          const Icon = CATEGORY_ICON[group.categoryId];
          return (
            <div
              key={group.categoryId}
              className="overflow-hidden rounded-2xl border border-[#dce3ec] bg-white"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${cat.accentBg} ${cat.accentBorder} ${cat.accentText}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-sm font-extrabold text-[#06143d] sm:text-base">
                      {cat.label}
                    </h2>
                    <p className="text-[11px] font-medium text-[#64748b]">{cat.subtitle}</p>
                  </div>
                </div>
                <span className="rounded-md border border-[#e2e8f0] bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#475569] tabular-nums">
                  {group.items.length} {group.items.length === 1 ? 'pregunta' : 'preguntas'}
                </span>
              </div>

              <div className="divide-y divide-[#eef2f6]">
                {group.items.map((item) => {
                  const isExpanded = expandedIds.has(item.id) || query.trim().length > 0;
                  const isCopied = copiedId === item.id;
                  return (
                    <article key={item.id} data-testid={`app-faq-item-${item.number}`}>
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-controls={`app-answer-${item.id}`}
                        onClick={() => toggleItem(item.id)}
                        className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#f8fafc] sm:px-5"
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`mt-0.5 inline-flex h-6 min-w-[28px] shrink-0 items-center justify-center rounded-md border px-1.5 font-mono text-[11px] font-extrabold tabular-nums ${cat.accentBg} ${cat.accentBorder} ${cat.accentText}`}
                          >
                            {item.number}
                          </span>
                          <span className="text-sm font-bold leading-snug text-[#06143d] sm:text-[15px]">
                            {item.question}
                          </span>
                        </div>
                        <span className="mt-0.5 shrink-0 text-[#64748b]">
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-4 w-4" aria-hidden="true" />
                          )}
                        </span>
                      </button>

                      {isExpanded && (
                        <div
                          id={`app-answer-${item.id}`}
                          className="border-t border-[#f1f5f9] bg-[#fcfdff] px-4 pt-3 pb-4 sm:pr-6 sm:pl-16"
                        >
                          <p className="text-sm leading-relaxed text-[#334155]">{item.answer}</p>

                          {item.bullets && item.bullets.length > 0 && (
                            <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-[#334155]">
                              {item.bullets.map((bullet, idx) => (
                                <li key={idx}>{bullet}</li>
                              ))}
                            </ul>
                          )}

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            {item.relatedView && item.relatedLabel ? (
                              <button
                                type="button"
                                onClick={() => onNavigate(item.relatedView!)}
                                className="inline-flex items-center gap-1 rounded-md border border-[#bfdbfe] bg-[#eff6ff] px-2.5 py-1 text-[11px] font-bold text-[#1e40af] transition-colors hover:bg-[#dbeafe]"
                              >
                                <span>{item.relatedLabel}</span>
                                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                              </button>
                            ) : (
                              <span />
                            )}

                            <button
                              type="button"
                              aria-label={`Copiar respuesta ${item.number}`}
                              onClick={() => void handleCopy(item)}
                              className="inline-flex items-center gap-1.5 rounded-md border border-[#d6dee8] bg-white px-2.5 py-1 text-[11px] font-bold text-[#475569] transition-colors hover:border-[#0073b7] hover:text-[#0073b7]"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-[#0b7a4b]" aria-hidden="true" />
                                  <span className="text-[#0b7a4b]">Copiada</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Copiar respuesta</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          );
        })
      )}

      {/* Footer cross-link */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dce3ec] bg-white px-5 py-4">
        <div>
          <p className="font-display text-sm font-extrabold text-[#06143d]">
            ¿Tienes una duda legal sobre contratos, fianzas, arras o hipotecas?
          </p>
          <p className="text-xs text-[#64748b]">
            Para temas inmobiliarios de España tienes las 44 preguntas en «Preguntas frecuentes inmobiliarias».
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('faq')}
          className="rounded-lg bg-[#06143d] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0f2342]"
        >
          Ir a Preguntas frecuentes inmobiliarias
        </button>
      </div>
    </section>
  );
}
