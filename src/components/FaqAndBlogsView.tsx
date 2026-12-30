import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookMarked,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  HelpCircle,
  Home,
  KeyRound,
  Newspaper,
  Scale,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  BLOG_BLOCKS,
  BlogBlockId,
  FAQ_BLOCKS,
  FAQ_ITEMS,
  FAQ_LEGAL_NOTE,
  FaqBlockId,
  FaqItem,
  REAL_ESTATE_BLOGS,
  filterFaqItems,
  filterRealEstateBlogs,
  formatFaqCopyText,
} from '../lib/faqAndBlogs';

export type FaqBlogsTab = 'faq' | 'blogs';

interface FaqAndBlogsViewProps {
  initialTab?: FaqBlogsTab;
  onTabChange?: (tab: FaqBlogsTab) => void;
  onBackToSearch: () => void;
  onOpenGuides?: () => void;
  onOpenLegalAi?: () => void;
}

const BLOCK_ICON: Record<FaqBlockId, typeof Home> = {
  'vivienda-habitual': Home,
  habitacion: Users,
  compra: KeyRound,
};

export function FaqAndBlogsView({
  initialTab = 'faq',
  onTabChange,
  onBackToSearch,
  onOpenGuides,
  onOpenLegalAi,
}: FaqAndBlogsViewProps) {
  const [activeTab, setActiveTab] = useState<FaqBlogsTab>(initialTab);
  const [blockFilter, setBlockFilter] = useState<'todos' | FaqBlockId>('todos');
  const [blogBlockFilter, setBlogBlockFilter] = useState<'todos' | BlogBlockId>('todos');
  const [faqQuery, setFaqQuery] = useState('');
  const [blogQuery, setBlogQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(['faq-1', 'faq-21', 'faq-32'])
  );
  const [expandedBlogIds, setExpandedBlogIds] = useState<Set<string>>(() => new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const switchTab = (tab: FaqBlogsTab) => {
    setActiveTab(tab);
    onTabChange?.(tab);
  };

  const filteredFaqs = useMemo(
    () => filterFaqItems(blockFilter, faqQuery),
    [blockFilter, faqQuery]
  );

  const filteredBlogs = useMemo(
    () => filterRealEstateBlogs(blogQuery, blogBlockFilter),
    [blogQuery, blogBlockFilter]
  );

  const blogBlockCounts = useMemo(() => {
    const map: Record<BlogBlockId, number> = {
      alquiler: 0,
      portales: 0,
      compradores: 0,
    };
    for (const blog of REAL_ESTATE_BLOGS) {
      map[blog.blockId] += 1;
    }
    return map;
  }, []);

  const toggleBlogChecklist = (id: string) => {
    setExpandedBlogIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const groupedFaqs = useMemo(() => {
    const groups: Array<{
      blockId: FaqBlockId;
      sectionCode: string;
      sectionTitle: string;
      items: FaqItem[];
    }> = [];
    for (const item of filteredFaqs) {
      const last = groups[groups.length - 1];
      if (
        last &&
        last.blockId === item.blockId &&
        last.sectionCode === item.sectionCode
      ) {
        last.items.push(item);
      } else {
        groups.push({
          blockId: item.blockId,
          sectionCode: item.sectionCode,
          sectionTitle: item.sectionTitle,
          items: [item],
        });
      }
    }
    return groups;
  }, [filteredFaqs]);

  const toggleItem = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const expandAllVisible = () => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      for (const item of filteredFaqs) {
        next.add(item.id);
      }
      return next;
    });
  };

  const collapseAllVisible = () => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      for (const item of filteredFaqs) {
        next.delete(item.id);
      }
      return next;
    });
  };

  const handleCopyFaq = async (item: FaqItem) => {
    const text = formatFaqCopyText(item);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === item.id ? null : cur));
      }, 2000);
    } catch {
      // Clipboard API may be unavailable in restricted frames
    }
  };

  const blockCounts = useMemo(() => {
    const map: Record<FaqBlockId, number> = {
      'vivienda-habitual': 0,
      habitacion: 0,
      compra: 0,
    };
    for (const item of FAQ_ITEMS) {
      map[item.blockId] += 1;
    }
    return map;
  }, []);

  return (
    <section
      data-testid="faq-blogs-view"
      className="mx-auto max-w-5xl space-y-5 pb-12"
    >
      {/* Top navigation & quick cross-links */}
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
          {onOpenGuides && (
            <button
              type="button"
              onClick={onOpenGuides}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-3 py-1.5 text-xs font-bold text-[#92400e] transition-colors hover:bg-[#fef3c7]"
            >
              <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
              Guías Premium
            </button>
          )}
          {onOpenLegalAi && (
            <button
              type="button"
              onClick={onOpenLegalAi}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3 py-1.5 text-xs font-bold text-[#1e40af] transition-colors hover:bg-[#dbeafe]"
            >
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              Asesoría jurídica (IA)
            </button>
          )}
        </div>
      </div>

      {/* Hero banner */}
      <div className="overflow-hidden rounded-2xl border border-[#dce3ec] bg-white">
        <div className="bg-[#06143d] px-5 py-6 text-white sm:px-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 text-[11px] font-bold tracking-wide uppercase">
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Normativa española · LAU, Código Civil y Ley de Vivienda
              </div>
              <h1 className="mt-2.5 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                {activeTab === 'faq'
                  ? 'Preguntas frecuentes inmobiliarias'
                  : 'Blogs inmobiliarios de referencia'}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#cbd5e1]">
                {activeTab === 'faq'
                  ? 'Macro-guía práctica con 44 respuestas claras para inquilinos de piso completo, habitaciones en piso compartido y compradores de vivienda en España.'
                  : `Blogs y guías por portal (Fotocasa, pisos.com, yaencontre, habitaclia) y por tipo de comprador (viviendas, garajes, terrenos, edificios, hoteles, casas, casas de campo y chalets).`}
              </p>
            </div>
            <div className="flex shrink-0 gap-2 text-center">
              <div className="rounded-xl bg-white/10 px-3.5 py-2">
                <p className="font-mono text-xl font-extrabold tabular-nums">
                  {FAQ_ITEMS.length}
                </p>
                <p className="text-[10px] font-bold tracking-wide text-[#cbd5e1] uppercase">
                  FAQs
                </p>
              </div>
              <div className="rounded-xl bg-white/10 px-3.5 py-2">
                <p className="font-mono text-xl font-extrabold tabular-nums">
                  {REAL_ESTATE_BLOGS.length}
                </p>
                <p className="text-[10px] font-bold tracking-wide text-[#cbd5e1] uppercase">
                  Blogs
                </p>
              </div>
            </div>
          </div>

          {/* Primary section tabs */}
          <div
            role="tablist"
            aria-label="Secciones de ayuda inmobiliaria"
            className="mt-5 flex flex-wrap gap-2"
          >
            <button
              type="button"
              role="tab"
              id="tab-faq"
              aria-selected={activeTab === 'faq'}
              aria-controls="panel-faq"
              data-testid="tab-faq-btn"
              onClick={() => switchTab('faq')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-extrabold transition-colors sm:text-sm ${
                activeTab === 'faq'
                  ? 'bg-white text-[#06143d]'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              <span>Preguntas frecuentes</span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                  activeTab === 'faq'
                    ? 'bg-[#eff6ff] text-[#0073b7]'
                    : 'bg-white/15 text-white'
                }`}
              >
                {FAQ_ITEMS.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              id="tab-blogs"
              aria-selected={activeTab === 'blogs'}
              aria-controls="panel-blogs"
              data-testid="tab-blogs-btn"
              onClick={() => switchTab('blogs')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-extrabold transition-colors sm:text-sm ${
                activeTab === 'blogs'
                  ? 'bg-white text-[#06143d]'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Newspaper className="h-4 w-4" aria-hidden="true" />
              <span>Blogs inmobiliarios</span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                  activeTab === 'blogs'
                    ? 'bg-[#ecfdf5] text-[#0b7a4b]'
                    : 'bg-white/15 text-white'
                }`}
              >
                {REAL_ESTATE_BLOGS.length}
              </span>
            </button>
          </div>
        </div>

        {/* General legal notice */}
        <div className="flex items-start gap-2.5 border-t border-[#e2e8f0] bg-[#fffbeb] px-5 py-3 text-xs leading-relaxed text-[#78350f] sm:px-7">
          <Scale className="mt-0.5 h-4 w-4 shrink-0 text-[#b45309]" aria-hidden="true" />
          <p>{FAQ_LEGAL_NOTE}</p>
        </div>
      </div>

      {/* TAB 1: PREGUNTAS FRECUENTES */}
      {activeTab === 'faq' && (
        <div
          id="panel-faq"
          role="tabpanel"
          aria-labelledby="tab-faq"
          className="space-y-4"
        >
          {/* Search and block filter controls */}
          <div className="rounded-2xl border border-[#dce3ec] bg-white p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <label htmlFor="faq-search-input" className="sr-only">
                  Buscar en preguntas frecuentes
                </label>
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748b]"
                  aria-hidden="true"
                />
                <input
                  id="faq-search-input"
                  type="search"
                  value={faqQuery}
                  onChange={(e) => setFaqQuery(e.target.value)}
                  placeholder="Buscar por tema o palabra clave (fianza, LAU, mascotas, arras, hipoteca…)"
                  className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] py-2.5 pr-9 pl-9 text-sm font-medium text-[#0f2342] placeholder-[#64748b] focus:border-[#0073b7] focus:bg-white focus:outline-none"
                />
                {faqQuery && (
                  <button
                    type="button"
                    aria-label="Limpiar búsqueda de preguntas frecuentes"
                    onClick={() => setFaqQuery('')}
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

            {/* 3 Block filter buttons */}
            <div className="mt-3.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setBlockFilter('todos')}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                  blockFilter === 'todos'
                    ? 'border-[#06143d] bg-[#06143d] text-white'
                    : 'border-[#d6dee8] bg-white text-[#334155] hover:bg-[#f1f5f9]'
                }`}
              >
                Todos los bloques ({FAQ_ITEMS.length})
              </button>
              {FAQ_BLOCKS.map((block) => {
                const Icon = BLOCK_ICON[block.id];
                const isActive = blockFilter === block.id;
                return (
                  <button
                    key={block.id}
                    type="button"
                    data-testid={`faq-block-filter-${block.id}`}
                    onClick={() => setBlockFilter(block.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                      isActive
                        ? block.activeBtn
                        : 'border-[#d6dee8] bg-white text-[#334155] hover:bg-[#f1f5f9]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {block.shortLabel} ({blockCounts[block.id]})
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="mt-2.5 text-xs font-semibold text-[#64748b] tabular-nums">
              Mostrando {filteredFaqs.length} de {FAQ_ITEMS.length} preguntas frecuentes
              {faqQuery ? ` para «${faqQuery}»` : ''}
            </p>
          </div>

          {/* Results */}
          {groupedFaqs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#cbd5e1] bg-white p-10 text-center">
              <p className="font-display text-base font-extrabold text-[#06143d]">
                No se encontraron preguntas con esos criterios
              </p>
              <p className="mt-1 text-sm text-[#64748b]">
                Prueba otra palabra clave como «fianza», «honorarios», «empadronarme» o «arras».
              </p>
              <button
                type="button"
                onClick={() => {
                  setFaqQuery('');
                  setBlockFilter('todos');
                }}
                className="mt-4 rounded-lg bg-[#0073b7] px-4 py-2 text-xs font-bold text-white hover:bg-[#005a8f]"
              >
                Ver las 44 preguntas
              </button>
            </div>
          ) : (
            groupedFaqs.map((group) => {
              const blockMeta = FAQ_BLOCKS.find((b) => b.id === group.blockId)!;
              const BlockIcon = BLOCK_ICON[group.blockId];
              return (
                <div
                  key={`${group.blockId}-${group.sectionCode}`}
                  className="overflow-hidden rounded-2xl border border-[#dce3ec] bg-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 sm:px-5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${blockMeta.accentBg} ${blockMeta.accentBorder} ${blockMeta.accentText}`}
                      >
                        <BlockIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-[11px] font-bold tracking-wide text-[#64748b] uppercase">
                          {blockMeta.label} · {blockMeta.legalBasis}
                        </p>
                        <h2 className="font-display text-sm font-extrabold text-[#06143d] sm:text-base">
                          {group.sectionCode}. {group.sectionTitle}
                        </h2>
                      </div>
                    </div>
                    <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#475569] tabular-nums border border-[#e2e8f0]">
                      {group.items.length}{' '}
                      {group.items.length === 1 ? 'pregunta' : 'preguntas'}
                    </span>
                  </div>

                  <div className="divide-y divide-[#eef2f6]">
                    {group.items.map((item) => {
                      const isExpanded =
                        expandedIds.has(item.id) || faqQuery.trim().length > 0;
                      const isCopied = copiedId === item.id;
                      return (
                        <article
                          key={item.id}
                          data-testid={`faq-item-${item.number}`}
                        >
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-controls={`answer-${item.id}`}
                            onClick={() => toggleItem(item.id)}
                            className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#f8fafc] sm:px-5"
                          >
                            <div className="flex items-start gap-3">
                              <span
                                className={`mt-0.5 inline-flex h-6 min-w-[28px] shrink-0 items-center justify-center rounded-md border px-1.5 font-mono text-[11px] font-extrabold tabular-nums ${blockMeta.accentBg} ${blockMeta.accentBorder} ${blockMeta.accentText}`}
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
                              id={`answer-${item.id}`}
                              className="border-t border-[#f1f5f9] bg-[#fcfdff] px-4 pt-3 pb-4 sm:pr-6 sm:pl-16"
                            >
                              <p className="text-sm leading-relaxed text-[#334155]">
                                {item.answer}
                              </p>

                              {item.bullets && item.bullets.length > 0 && (
                                <ul className="mt-2.5 space-y-1.5 pl-4 text-sm leading-relaxed text-[#334155] list-disc">
                                  {item.bullets.map((bullet, idx) => (
                                    <li key={idx}>{bullet}</li>
                                  ))}
                                </ul>
                              )}

                              {item.orderedSteps && item.orderedSteps.length > 0 && (
                                <ol className="mt-2.5 space-y-1.5 pl-5 text-sm leading-relaxed text-[#334155] list-decimal">
                                  {item.orderedSteps.map((step, idx) => (
                                    <li key={idx}>{step}</li>
                                  ))}
                                </ol>
                              )}

                              <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                                <button
                                  type="button"
                                  aria-label={`Copiar respuesta ${item.number}`}
                                  onClick={() => void handleCopyFaq(item)}
                                  className="inline-flex items-center gap-1.5 rounded-md border border-[#d6dee8] bg-white px-2.5 py-1 text-[11px] font-bold text-[#475569] transition-colors hover:border-[#0073b7] hover:text-[#0073b7]"
                                >
                                  {isCopied ? (
                                    <>
                                      <Check
                                        className="h-3.5 w-3.5 text-[#0b7a4b]"
                                        aria-hidden="true"
                                      />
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
        </div>
      )}

      {/* TAB 2: BLOGS INMOBILIARIOS */}
      {activeTab === 'blogs' && (
        <div
          id="panel-blogs"
          role="tabpanel"
          aria-labelledby="tab-blogs"
          className="space-y-4"
        >
          <div className="rounded-2xl border border-[#dce3ec] bg-white p-4 sm:p-5">
            <div className="relative">
              <label htmlFor="blog-search-input" className="sr-only">
                Buscar en blogs inmobiliarios
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748b]"
                aria-hidden="true"
              />
              <input
                id="blog-search-input"
                type="search"
                value={blogQuery}
                onChange={(e) => setBlogQuery(e.target.value)}
                placeholder="Filtrar blogs o compradores (Fotocasa, garajes, terrenos, hoteles, chalets, fianzas…)"
                className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] py-2.5 pr-9 pl-9 text-sm font-medium text-[#0f2342] placeholder-[#64748b] focus:border-[#0073b7] focus:bg-white focus:outline-none"
              />
              {blogQuery && (
                <button
                  type="button"
                  aria-label="Limpiar búsqueda de blogs"
                  onClick={() => setBlogQuery('')}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[#64748b] hover:bg-[#e2e8f0] hover:text-[#0f2342]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="mt-3.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setBlogBlockFilter('todos')}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                  blogBlockFilter === 'todos'
                    ? 'border-[#06143d] bg-[#06143d] text-white'
                    : 'border-[#d6dee8] bg-white text-[#334155] hover:bg-[#f1f5f9]'
                }`}
              >
                Todos los bloques ({REAL_ESTATE_BLOGS.length})
              </button>
              {BLOG_BLOCKS.map((block) => {
                const isActive = blogBlockFilter === block.id;
                return (
                  <button
                    key={block.id}
                    type="button"
                    data-testid={`blog-block-filter-${block.id}`}
                    onClick={() => setBlogBlockFilter(block.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                      isActive
                        ? block.activeBtn
                        : 'border-[#d6dee8] bg-white text-[#334155] hover:bg-[#f1f5f9]'
                    }`}
                  >
                    {block.shortLabel} ({blogBlockCounts[block.id]})
                  </button>
                );
              })}
            </div>

            <p className="mt-2.5 text-xs font-semibold text-[#64748b] tabular-nums">
              {filteredBlogs.length} de {REAL_ESTATE_BLOGS.length} blogs y guías recomendadas
            </p>
          </div>

          {filteredBlogs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#cbd5e1] bg-white p-10 text-center">
              <p className="font-display text-base font-extrabold text-[#06143d]">
                No hay blogs ni guías que coincidan con «{blogQuery}»
              </p>
              <button
                type="button"
                onClick={() => {
                  setBlogQuery('');
                  setBlogBlockFilter('todos');
                }}
                className="mt-3 rounded-lg bg-[#0073b7] px-4 py-2 text-xs font-bold text-white hover:bg-[#005a8f]"
              >
                Mostrar los {REAL_ESTATE_BLOGS.length} bloques
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredBlogs.map((blog) => {
                const hasChecklist = Boolean(blog.checklist && blog.checklist.length > 0);
                const checklistOpen = expandedBlogIds.has(blog.id);
                return (
                  <article
                    key={blog.id}
                    data-testid={`blog-card-${blog.id}`}
                    className={`flex flex-col justify-between rounded-2xl border ${blog.accentBorder} bg-white p-5 transition-shadow hover:shadow-sm`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-extrabold ${blog.accentBg} ${blog.accentBorder} ${blog.accentText}`}
                        >
                          {blog.badge}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-[#64748b]">
                          {blog.displayUrl}
                        </span>
                      </div>

                      <h2 className="mt-2.5 font-display text-lg font-extrabold text-[#06143d]">
                        {blog.name}
                      </h2>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#334155]">
                        {blog.summary}
                      </p>

                      <ul className="mt-3 space-y-1.5 border-t border-[#eef2f6] pt-3 text-xs leading-relaxed text-[#475569]">
                        {blog.highlights.map((h, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <Check
                              className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${blog.accentText}`}
                              aria-hidden="true"
                            />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>

                      {hasChecklist && checklistOpen && (
                        <div className="mt-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
                          <p className="text-[11px] font-extrabold tracking-wide text-[#06143d] uppercase">
                            Checklist clave antes de comprar
                          </p>
                          <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-[#334155]">
                            {blog.checklist!.map((step, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <span className="font-extrabold text-[#0b7a4b]">{i + 1}.</span>
                                <span>{step}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#eef2f6] pt-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        {blog.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-[#f1f5f9] px-2 py-0.5 text-[10px] font-bold text-[#475569]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      {blog.url ? (
                        <a
                          href={blog.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-extrabold text-white transition-colors ${blog.btnClass}`}
                        >
                          <span>Visitar blog</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        hasChecklist && (
                          <button
                            type="button"
                            onClick={() => toggleBlogChecklist(blog.id)}
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-extrabold text-white transition-colors ${blog.btnClass}`}
                          >
                            <span>{checklistOpen ? 'Ocultar checklist' : 'Ver checklist'}</span>
                            {checklistOpen ? (
                              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                        )
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Link back to FAQs */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dce3ec] bg-white px-5 py-4">
            <div>
              <p className="font-display text-sm font-extrabold text-[#06143d]">
                ¿Prefieres consultar las respuestas directamente aquí?
              </p>
              <p className="text-xs text-[#64748b]">
                Tienes las 44 preguntas frecuentes sobre alquiler de piso, habitación y compra ordenadas por tema.
              </p>
            </div>
            <button
              type="button"
              onClick={() => switchTab('faq')}
              className="rounded-lg bg-[#06143d] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0f2342]"
            >
              Ver las 44 preguntas frecuentes
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
