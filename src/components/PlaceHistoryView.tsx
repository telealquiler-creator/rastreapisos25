import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Compass,
  Landmark,
  MapPin,
  Search,
  Sparkles,
  Train,
  Users,
  X,
} from 'lucide-react';
import {
  PLACE_HISTORY_ENTRIES,
  PlaceHistoryEntry,
  PlaceLevel,
  UnifiedPlaceHistory,
  searchPlaceHistory,
} from '../lib/placeHistory';

const LEVEL_META: Record<
  PlaceLevel,
  { label: string; icon: typeof Landmark; badge: string }
> = {
  provincia: {
    label: 'Provincia',
    icon: Landmark,
    badge: 'bg-[#dbeafe] text-[#1e40af]',
  },
  localidad: {
    label: 'Localidad',
    icon: Building2,
    badge: 'bg-[#d1fae5] text-[#065f46]',
  },
  barrio: {
    label: 'Distrito / Barrio',
    icon: MapPin,
    badge: 'bg-[#fef3c7] text-[#92400e]',
  },
};

const VIBE_BADGE: Record<PlaceHistoryEntry['quietVsLively'], string> = {
  'Muy tranquilo': 'bg-[#ecfdf5] text-[#065f46] border-[#a7f3d0]',
  Tranquilo: 'bg-[#f0fdf4] text-[#166534] border-[#bbf7d0]',
  Equilibrado: 'bg-[#eff6ff] text-[#1e40af] border-[#bfdbfe]',
  Animado: 'bg-[#fffbeb] text-[#92400e] border-[#fde68a]',
  'Muy animado': 'bg-[#fff1f2] text-[#9f1239] border-[#fecdd3]',
};

function PlaceHistoryCard({ entry }: { entry: PlaceHistoryEntry }) {
  const meta = LEVEL_META[entry.level];
  const Icon = meta.icon;

  return (
    <article
      data-testid={`place-history-card-${entry.id}`}
      className="rounded-2xl border border-[#dce3ec] bg-white p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#eef2f6] pb-3.5">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1f5f9] text-[#06143d]">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${meta.badge}`}>
                {meta.label}
              </span>
              {entry.parentLabel && (
                <span className="text-[11px] font-semibold text-[#64748b]">
                  {entry.parentLabel}
                </span>
              )}
            </div>
            <h2 className="mt-1 font-display text-lg font-extrabold text-[#06143d]">
              {entry.name}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] px-2.5 py-1 text-[11px] font-bold text-[#334155] tabular-nums">
            <Users className="h-3.5 w-3.5 text-[#64748b]" aria-hidden="true" />
            <span>{entry.populationApprox}</span>
          </span>
          <span
            className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-[11px] font-extrabold ${
              VIBE_BADGE[entry.quietVsLively]
            }`}
          >
            {entry.quietVsLively}
          </span>
        </div>
      </div>

      <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#334155] sm:text-[13px]">
        <div className="rounded-xl bg-[#f8fafc] p-3.5">
          <p className="text-[11px] font-extrabold tracking-wide text-[#06143d] uppercase">
            Origen del nombre
          </p>
          <p className="mt-1">{entry.nameOrigin}</p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-[#e2e8f0] p-3.5">
            <p className="text-[11px] font-extrabold tracking-wide text-[#06143d] uppercase">
              Historia breve
            </p>
            <p className="mt-1">{entry.historySummary}</p>
          </div>
          <div className="rounded-xl border border-[#e2e8f0] p-3.5">
            <p className="text-[11px] font-extrabold tracking-wide text-[#06143d] uppercase">
              Ambiente y día a día
            </p>
            <p className="mt-1">{entry.atmosphere}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-[#e2e8f0] bg-white p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-[#06143d] uppercase">
              <Compass className="h-3.5 w-3.5 text-[#0b7a4b]" aria-hidden="true" />
              <span>Ocio y servicios</span>
            </p>
            <ul className="mt-2 space-y-1 text-xs">
              {entry.leisureAndServices.map((item) => (
                <li key={item} className="flex items-start gap-1.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0b7a4b]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-[#e2e8f0] bg-white p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-[#06143d] uppercase">
              <Train className="h-3.5 w-3.5 text-[#0073b7]" aria-hidden="true" />
              <span>Transporte y conexión</span>
            </p>
            <ul className="mt-2 space-y-1 text-xs">
              {entry.transportAndConnections.map((item) => (
                <li key={item} className="flex items-start gap-1.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0073b7]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-[#06143d] uppercase">
              <Sparkles className="h-3.5 w-3.5 text-[#b45309]" aria-hidden="true" />
              <span>Ideal para</span>
            </p>
            <ul className="mt-2 space-y-1 text-xs">
              {entry.bestFor.map((item) => (
                <li key={item} className="flex items-start gap-1.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#b45309]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </article>
  );
}

interface PlaceHistoryViewProps {
  onBackToSearch: () => void;
}

const QUICK_PLACES = [
  'València',
  'Russafa',
  'Benimaclet',
  'Cabanyal',
  'Campanar',
  'Patraix',
  'El Carmen',
  'Gandia',
  'Torrent',
  'Alboraia',
  'Turís',
];

export function PlaceHistoryView({ onBackToSearch }: PlaceHistoryViewProps) {
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<PlaceLevel | 'todas'>('todas');

  const results = useMemo(
    () => searchPlaceHistory(query, levelFilter),
    [query, levelFilter]
  );

  return (
    <div className="space-y-6" data-testid="place-history-view">
      <section className="rounded-2xl border border-[#dce3ec] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#0073b7]">
              <Landmark className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-extrabold tracking-wide text-[#0073b7] uppercase">
                Guía cultural y de ambiente · {PLACE_HISTORY_ENTRIES.length} fichas
              </p>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#06143d]">
                Historia de… (Provincia, localidad, distrito y barrio)
              </h1>
              <p className="mt-1 max-w-3xl text-sm text-[#5c6f84]">
                Descubre de dónde viene el nombre de cada zona, cuántos habitantes tiene, si es
                tranquila o animada, qué ocio y transporte ofrece y para qué perfil encaja mejor.
                Pensado especialmente para orientarte rápido aunque vengas de fuera de España.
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

        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748b]"
              aria-hidden="true"
            />
            <input
              type="search"
              data-testid="place-history-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Busca provincia, localidad, distrito o barrio (ej.: Russafa, Benimaclet, Cabanyal, Gandia, Torrent...)"
              className="h-11 w-full rounded-xl border border-[#cfd6df] bg-[#f8fafc] pr-10 pl-10 text-sm font-medium text-[#0f2342] focus:border-[#0073b7] focus:bg-white focus:outline-none"
            />
            {query && (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => setQuery('')}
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
                ['provincia', 'Provincia'],
                ['localidad', 'Localidad'],
                ['barrio', 'Distrito / Barrio'],
              ] as ReadonlyArray<[PlaceLevel | 'todas', string]>
            ).map(([level, label]) => (
              <button
                key={level}
                type="button"
                onClick={() => setLevelFilter(level)}
                className={`h-10 rounded-lg px-3.5 text-xs font-extrabold transition-colors ${
                  levelFilter === level
                    ? 'bg-[#06143d] text-white'
                    : 'border border-[#cfd6df] bg-white text-[#4f6278] hover:border-[#06143d] hover:text-[#06143d]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-[#64748b]">Explorar rápido:</span>
          {QUICK_PLACES.map((place) => (
            <button
              key={place}
              type="button"
              onClick={() => {
                setQuery(place);
                setLevelFilter('todas');
              }}
              className="rounded-md border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1 text-[11px] font-semibold text-[#334155] transition-colors hover:border-[#0073b7] hover:bg-[#eff6ff] hover:text-[#0073b7]"
            >
              {place}
            </button>
          ))}
        </div>
      </section>

      <div className="px-1 text-sm font-bold text-[#06143d] tabular-nums">
        {results.length} {results.length === 1 ? 'ficha encontrada' : 'fichas encontradas'}
        {query.trim() ? ` para «${query.trim()}»` : ''}
      </div>

      {results.length === 0 ? (
        <div className="rounded-2xl border border-[#dce3ec] bg-white p-10 text-center">
          <p className="text-base font-extrabold text-[#06143d]">
            No encontramos fichas para «{query}»
          </p>
          <p className="mt-1 text-sm text-[#5c6f84]">
            Prueba con <strong>València</strong>, <strong>Russafa</strong>, <strong>Benimaclet</strong>,{' '}
            <strong>Patraix</strong>, <strong>Campanar</strong>, <strong>Gandia</strong> o{' '}
            <strong>Torrent</strong>.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {results.map((entry) => (
            <PlaceHistoryCard key={entry.id} entry={entry} />
          ))}
        </div>
      )}
    </div>
  );
}

interface PlaceHistoryModalProps {
  history: UnifiedPlaceHistory | null;
  onClose: () => void;
  onExploreAll?: () => void;
}

export function PlaceHistoryModal({
  history,
  onClose,
  onExploreAll,
}: PlaceHistoryModalProps) {
  useEffect(() => {
    if (!history) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [history, onClose]);

  if (!history) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06143d]/60 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      data-testid="place-history-modal"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-[#f1f5f9] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 bg-[#06143d] px-5 py-4 text-white sm:px-6">
          <div>
            <p className="text-[11px] font-bold tracking-wide text-[#93c5fd] uppercase">
              Ficha unificada · Provincia, Localidad y Distrito/Barrio
            </p>
            <h2 className="mt-0.5 font-display text-lg font-extrabold sm:text-xl">
              Historia de {history.districtEntry ? `${history.districtEntry.name}, ` : ''}
              {history.cityEntry.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Cerrar historia"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {history.districtEntry && <PlaceHistoryCard entry={history.districtEntry} />}
          <PlaceHistoryCard entry={history.cityEntry} />
          <PlaceHistoryCard entry={history.provinceEntry} />
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#cbd5e1] bg-white px-5 py-3">
          {onExploreAll ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onExploreAll();
              }}
              className="text-xs font-bold text-[#0073b7] hover:underline"
            >
              Abrir buscador completo «Historia de…»
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-lg bg-[#06143d] px-4 text-xs font-bold text-white hover:bg-[#102766]"
          >
            Cerrar
          </button>
        </footer>
      </div>
    </div>
  );
}
