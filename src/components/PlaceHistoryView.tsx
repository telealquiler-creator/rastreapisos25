import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CalendarHeart,
  CheckCircle2,
  Compass,
  ExternalLink,
  Landmark,
  Loader2,
  Map as MapIcon,
  MapPin,
  Navigation,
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
import {
  VALENCIA_ACTIVITIES,
  ZONE_POI_CATEGORY_MAP,
  ZonePoiCategoryId,
  ZonePoiItem,
  buildGoogleMapsStreetUrl,
  buildStreetZoneInsight,
  fetchNearbyPois,
} from '../lib/zoneExplorer';
import { ZoneNearbyMap } from './ZoneNearbyMap';
import zoneValenciaHero from '../assets/images/zone_valencia_hero_1798589882110.jpg';
import zoneSenyeraFlag from '../assets/images/zone_senyera_flag_1798589881528.jpg';
import zoneLocalityTown from '../assets/images/zone_locality_town_1798589882389.jpg';
import zoneDistrictBarrio from '../assets/images/zone_district_barrio_1798589882731.jpg';
import barrioRussafa from '../assets/images/barrio_russafa_1798590109417.jpg';
import barrioBenimaclet from '../assets/images/barrio_benimaclet_1798590109974.jpg';
import barrioCabanyal from '../assets/images/barrio_cabanyal_1798590110630.jpg';
import barrioCarmen from '../assets/images/barrio_carmen_1798590110141.jpg';
import barrioEixample from '../assets/images/barrio_eixample_1798590110033.jpg';
import barrioCampanar from '../assets/images/barrio_campanar_1798590147270.jpg';
import barrioBenicalap from '../assets/images/barrio_benicalap_1798590147485.jpg';
import barrioPatraix from '../assets/images/barrio_patraix_1798590147697.jpg';
import barrioExtramurs from '../assets/images/barrio_extramurs_1798590148211.jpg';
import barrioCamins from '../assets/images/barrio_camins_1798590147486.jpg';
import barrioAlgiros from '../assets/images/barrio_algiros_1798590578969.jpg';
import barrioQuatreCarreres from '../assets/images/barrio_quatre_carreres_1798590578761.jpg';
import barrioJesus from '../assets/images/barrio_jesus_1798590580195.jpg';
import barrioSaidia from '../assets/images/barrio_saidia_1798590580862.jpg';
import barrioOrriols from '../assets/images/barrio_orriols_1798590580749.jpg';
import barrioMestalla from '../assets/images/barrio_mestalla_1798590581410.jpg';

const BARRIO_IMAGE_MAP: Record<string, { src: string; caption: string }> = {
  'barrio:russafa': {
    src: barrioRussafa,
    caption: 'Russafa · Vida creativa y terrazas',
  },
  'barrio:benimaclet': {
    src: barrioBenimaclet,
    caption: 'Benimaclet · Plaza y espíritu universitario',
  },
  'barrio:cabanyal': {
    src: barrioCabanyal,
    caption: 'El Cabanyal · Barrio marinero junto al mar',
  },
  'barrio:carmen': {
    src: barrioCarmen,
    caption: 'El Carmen · Casco histórico medieval',
  },
  'barrio:eixample': {
    src: barrioEixample,
    caption: 'Pla del Remei · Ensanche señorial',
  },
  'barrio:campanar': {
    src: barrioCampanar,
    caption: 'Campanar · Parque de Cabecera y zonas verdes',
  },
  'barrio:benicalap': {
    src: barrioBenicalap,
    caption: 'Benicalap · Parc de Benicalap y avenidas',
  },
  'barrio:patraix': {
    src: barrioPatraix,
    caption: 'Patraix · Plaza tradicional y naranjos',
  },
  'barrio:extramurs': {
    src: barrioExtramurs,
    caption: 'Extramurs · Botànic y fincas históricas',
  },
  'barrio:algirós': {
    src: barrioAlgiros,
    caption: 'Algirós · Jardín de Ayora y ambiente universitario',
  },
  'barrio:camins': {
    src: barrioCamins,
    caption: 'Camins al Grau · Avenida de Francia',
  },
  'barrio:quatre_carreres': {
    src: barrioQuatreCarreres,
    caption: 'Quatre Carreres · Parque de Malilla y bulevares',
  },
  'barrio:jesus': {
    src: barrioJesus,
    caption: 'Jesús · Plaza tradicional y vida de barrio',
  },
  'barrio:saidía': {
    src: barrioSaidia,
    caption: 'La Saïdia · Parque de Marxalenes y alquería',
  },
  'barrio:orriols_torrefiel': {
    src: barrioOrriols,
    caption: 'Torrefiel / Els Orriols · San Miguel de los Reyes',
  },
  'barrio:mestalla': {
    src: barrioMestalla,
    caption: 'Mestalla · Jardines de Viveros y Pla del Real',
  },
};

const QUICK_SUMMARY_CATEGORIES: ReadonlyArray<ZonePoiCategoryId> = [
  'bus',
  'tram',
  'metro',
  'park',
  'health',
  'mall',
];

function getPlaceCardVisual(entry: PlaceHistoryEntry): {
  src: string;
  alt: string;
  caption: string;
} {
  if (entry.level === 'provincia') {
    return {
      src: zoneSenyeraFlag,
      alt: `Bandera representativa de ${entry.name}`,
      caption: entry.id === 'prov:valencia' ? 'Senyera · Comunitat Valenciana' : 'Imagen territorial',
    };
  }
  if (entry.level === 'localidad') {
    return {
      src: zoneLocalityTown,
      alt: `Vista ilustrativa de localidad en ${entry.parentLabel || entry.name}`,
      caption: 'Ambiente local ilustrativo',
    };
  }
  const barrioVisual = BARRIO_IMAGE_MAP[entry.id];
  if (barrioVisual) {
    return {
      src: barrioVisual.src,
      alt: `Vista característica de ${entry.name}`,
      caption: barrioVisual.caption,
    };
  }
  return {
    src: zoneDistrictBarrio,
    alt: `Vista ilustrativa de barrio en ${entry.parentLabel || entry.name}`,
    caption: 'Vida de barrio ilustrativa',
  };
}

function isValencianEntry(entry: PlaceHistoryEntry): boolean {
  const text = `${entry.id} ${entry.name} ${entry.parentLabel || ''}`.toLowerCase();
  return (
    text.includes('valenc') ||
    text.includes('alicant') ||
    text.includes('castell') ||
    text.includes('safor') ||
    text.includes('horta') ||
    text.includes('ribera') ||
    text.includes('costera') ||
    text.includes('camp de morvedre')
  );
}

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
  const visual = getPlaceCardVisual(entry);
  const showSenyeraBadge = isValencianEntry(entry);

  return (
    <article
      data-testid={`place-history-card-${entry.id}`}
      className="overflow-hidden rounded-2xl border border-[#dce3ec] bg-white p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#eef2f6] pb-3.5">
        <div className="flex items-start gap-3">
          <div className="relative hidden h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-[#dce3ec] bg-[#f8fafc] sm:block">
            <img
              src={visual.src}
              alt={visual.alt}
              className={`h-full w-full object-cover ${
                entry.level === 'provincia' ? 'scale-[1.42]' : ''
              }`}
            />
            {showSenyeraBadge && entry.level !== 'provincia' && (
              <span className="absolute right-1 bottom-1 h-3.5 w-5 overflow-hidden rounded-[2px] border border-white shadow-sm">
                <img
                  src={zoneSenyeraFlag}
                  alt="Bandera Comunitat Valenciana"
                  className="h-full w-full scale-[1.45] object-cover"
                />
              </span>
            )}
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1f5f9] text-[#06143d] sm:hidden">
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
              <span className="hidden text-[10px] font-medium text-[#94a3b8] sm:inline">
                · {visual.caption}
              </span>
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

      <ValenciaActivitiesSection />
    </div>
  );
}

function ValenciaActivitiesSection({
  headline = '¿Qué se puede hacer en Valencia?',
  subtitle = 'Fallas, fiestas de barrio, conciertos internacionales, 9 km de Jardín del Turia, playas y gastronomía mediterránea para disfrutar todo el año.',
  isSale = false,
  placeLabel,
}: {
  headline?: string;
  subtitle?: string;
  isSale?: boolean;
  placeLabel?: string;
}) {
  return (
    <section
      data-testid="valencia-activities-section"
      className="overflow-hidden rounded-2xl border border-[#dce3ec] bg-white"
    >
      {/* Hero banner with golden-hour Valencia skyline + Senyera flag */}
      <div className="relative h-44 w-full overflow-hidden sm:h-52">
        <img
          src={zoneValenciaHero}
          alt="Panorámica de Valencia al atardecer con la Ciudad de las Artes y las Ciencias"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06143d]/85 via-[#06143d]/35 to-transparent" />
        <div className="absolute top-3 right-3 flex items-center gap-1.5 rounded-lg border border-white/25 bg-[#06143d]/60 px-2 py-1 backdrop-blur-sm">
          <span className="h-4 w-6 overflow-hidden rounded-[2px] border border-white/60">
            <img
              src={zoneSenyeraFlag}
              alt="Bandera de la Comunitat Valenciana"
              className="h-full w-full scale-[1.45] object-cover"
            />
          </span>
          <span className="text-[10px] font-extrabold tracking-wide text-white uppercase">
            Comunitat Valenciana
          </span>
        </div>
        <div className="absolute right-4 bottom-4 left-4 text-white sm:right-6 sm:bottom-5 sm:left-6">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-[#ffd2cc] uppercase">
            <CalendarHeart className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Vida en Valencia · {isSale ? 'Ideal para comprar y disfrutar' : 'Ideal para vivir de alquiler'}
            </span>
          </p>
          <h2 className="mt-0.5 font-display text-xl font-extrabold sm:text-2xl">
            {headline}
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-white/90 sm:text-[13px]">
            {subtitle}
          </p>
        </div>
      </div>

      <div className="p-5 sm:p-6">

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {VALENCIA_ACTIVITIES.map((act) => (
          <article
            key={act.id}
            className="flex h-full flex-col rounded-xl border border-[#e2e8f0] bg-[#fcfdff] p-4"
          >
            <span
              className={`inline-flex w-fit rounded-md px-2 py-0.5 text-[10px] font-extrabold ${act.accentBg} ${act.accentText}`}
            >
              {act.seasonTag}
            </span>
            <h3 className="mt-2 font-display text-base font-extrabold text-[#06143d]">
              {act.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#475569]">
              {act.subtitle}
            </p>
            <ul className="mt-3 space-y-1.5 text-xs text-[#334155]">
              {act.highlights.map((item) => (
                <li key={item} className="flex items-start gap-1.5">
                  <CheckCircle2
                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${act.accentText}`}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      {placeLabel && (
        <div className="mt-4 rounded-xl border border-[#bfdbfe] bg-[#eff6ff] px-4 py-3 text-xs leading-relaxed text-[#1e3a8a] sm:text-[13px]">
          <strong className="font-extrabold">Por qué engancha {placeLabel}:</strong>{' '}
          {isSale
            ? 'Combinar calidad de vida mediterránea, más de 300 días de sol y una agenda cultural todo el año convierte esta zona en una apuesta sólida tanto para vivir como para invertir.'
            : 'Tienes ocio, parques, transporte, mar y tradición a un paso desde el primer día: una ciudad cómoda, luminosa y perfecta para sentirte en casa desde la primera semana.'}
        </div>
      )}
      </div>
    </section>
  );
}

export interface PlaceHistoryZoneContext {
  street?: string;
  streetNumber?: string;
  neighborhood?: string;
  city?: string;
  province?: string;
  lat: number;
  lng: number;
  isSale?: boolean;
}

type PlaceHistoryModalTab = 'history' | 'map' | 'activities';

interface PlaceHistoryModalProps {
  history: UnifiedPlaceHistory | null;
  zoneContext?: PlaceHistoryZoneContext;
  onClose: () => void;
  onExploreAll?: () => void;
}

export function PlaceHistoryModal({
  history,
  zoneContext,
  onClose,
  onExploreAll,
}: PlaceHistoryModalProps) {
  const [activeTab, setActiveTab] = useState<PlaceHistoryModalTab>('history');
  const [quickSummary, setQuickSummary] = useState<{
    loading: boolean;
    error: boolean;
    buckets: Record<ZonePoiCategoryId, ZonePoiItem[]> | null;
  }>({ loading: false, error: false, buckets: null });

  useEffect(() => {
    if (history) {
      setActiveTab('history');
    }
  }, [history]);

  useEffect(() => {
    if (!history || !zoneContext) {
      setQuickSummary({ loading: false, error: false, buckets: null });
      return;
    }

    let active = true;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 11000);
    setQuickSummary({ loading: true, error: false, buckets: null });

    fetchNearbyPois(zoneContext.lat, zoneContext.lng, 1000, {
      signal: controller.signal,
    })
      .then((buckets) => {
        if (!active) return;
        setQuickSummary({ loading: false, error: false, buckets });
      })
      .catch(() => {
        if (!active) return;
        setQuickSummary({ loading: false, error: true, buckets: null });
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
      });

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [history, zoneContext]);

  useEffect(() => {
    if (!history) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [history, onClose]);

  const streetInsight = useMemo(() => {
    if (!history) return null;
    return buildStreetZoneInsight({
      street: zoneContext?.street,
      neighborhood: zoneContext?.neighborhood || history.districtEntry?.name,
      city: zoneContext?.city || history.cityEntry.name,
      province: zoneContext?.province || history.provinceEntry.name,
      isSale: zoneContext?.isSale,
    });
  }, [history, zoneContext]);

  if (!history) return null;

  const streetLabel = zoneContext?.street
    ? zoneContext.streetNumber
      ? `${zoneContext.street}, ${zoneContext.streetNumber}`
      : zoneContext.street
    : '';
  const placeSummaryLabel = history.districtEntry
    ? `${history.districtEntry.name}, ${history.cityEntry.name}`
    : history.cityEntry.name;

  const streetGoogleMapsUrl = zoneContext
    ? buildGoogleMapsStreetUrl({
        street: zoneContext.street,
        streetNumber: zoneContext.streetNumber,
        neighborhood: zoneContext.neighborhood,
        city: zoneContext.city,
        province: zoneContext.province,
        lat: zoneContext.lat,
        lng: zoneContext.lng,
      })
    : null;

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-[#06143d]/60 p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      data-testid="place-history-modal"
      onClick={onClose}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-[#f1f5f9] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="bg-[#06143d] px-4 py-3.5 text-white sm:px-6 sm:py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              {isValencianEntry(history.provinceEntry) && (
                <span className="hidden h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-white/25 shadow-sm sm:block">
                  <img
                    src={zoneSenyeraFlag}
                    alt="Bandera de la Comunitat Valenciana"
                    className="h-full w-full scale-[1.45] object-cover"
                  />
                </span>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-bold tracking-wide text-[#93c5fd] uppercase">
                  ¿Cómo es la zona? · Calle, Barrio, Localidad y Provincia
                </p>
                <h2 className="mt-0.5 truncate font-display text-lg font-extrabold sm:text-xl">
                  {placeSummaryLabel}
                </h2>
                {streetLabel && (
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-white/80">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#ff8f80]" aria-hidden="true" />
                    <span className="truncate">{streetLabel}</span>
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              aria-label="Cerrar ficha de zona"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Symmetrical 3-tab selector */}
          <div
            role="tablist"
            aria-label="Secciones de la zona"
            className="mt-3.5 grid grid-cols-3 gap-1.5 rounded-xl bg-white/10 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'history'}
              data-testid="zone-tab-history"
              onClick={() => setActiveTab('history')}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-[11px] font-extrabold transition-colors sm:text-xs ${
                activeTab === 'history'
                  ? 'bg-white text-[#06143d] shadow-sm'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Landmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Calle e historia</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'map'}
              data-testid="zone-tab-map"
              onClick={() => setActiveTab('map')}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-[11px] font-extrabold transition-colors sm:text-xs ${
                activeTab === 'map'
                  ? 'bg-white text-[#06143d] shadow-sm'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Mapa y cerca</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'activities'}
              data-testid="zone-tab-activities"
              onClick={() => setActiveTab('activities')}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-[11px] font-extrabold transition-colors sm:text-xs ${
                activeTab === 'activities'
                  ? 'bg-white text-[#06143d] shadow-sm'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <CalendarHeart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Qué hacer en Valencia</span>
            </button>
          </div>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {activeTab === 'history' && (
            <>
              {/* Street-specific card */}
              {streetInsight && (
                <section
                  data-testid="street-zone-insight"
                  className="rounded-2xl border border-[#bfdbfe] bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#eef2f6] pb-3">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff5f3] text-[#c8321e]">
                        <MapPin className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <span className="rounded-md bg-[#eff6ff] px-2 py-0.5 text-[10px] font-extrabold text-[#1e40af]">
                          Acerca de esta calle · {streetInsight.roadKindLabel}
                        </span>
                        <h3 className="mt-1 font-display text-lg font-extrabold text-[#06143d]">
                          {streetLabel || streetInsight.displayTitle}
                        </h3>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {zoneContext && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('map')}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#06143d] px-3 text-[11.5px] font-extrabold text-white hover:bg-[#102766]"
                        >
                          <MapIcon className="h-3.5 w-3.5 text-[#93c5fd]" aria-hidden="true" />
                          <span>Ver qué hay cerca</span>
                        </button>
                      )}
                      {streetGoogleMapsUrl && (
                        <a
                          href={streetGoogleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#cfd6df] bg-white px-3 text-[11.5px] font-bold text-[#0f2342] hover:border-[#0073b7] hover:text-[#0073b7]"
                        >
                          <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Google Maps</span>
                          <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-[#334155] sm:text-[13px]">
                    {streetInsight.characterSummary}
                  </p>

                  {zoneContext && (
                    <div
                      data-testid="street-quick-summary"
                      className="mt-3 rounded-xl border border-[#dce3ec] bg-[#f8fafc] p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] font-extrabold tracking-wide text-[#06143d] uppercase">
                          Resumen rápido cerca de esta calle (1 km)
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab('map')}
                          className="text-[11px] font-extrabold text-[#0073b7] hover:underline"
                        >
                          Pulsa para ver en el mapa →
                        </button>
                      </div>

                      {quickSummary.loading ? (
                        <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin text-[#0073b7]"
                            aria-hidden="true"
                          />
                          <span>Calculando paradas de transporte, parques y salud cercanos...</span>
                        </div>
                      ) : quickSummary.buckets ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {QUICK_SUMMARY_CATEGORIES.map((catId) => {
                            const cat = ZONE_POI_CATEGORY_MAP[catId];
                            const count = quickSummary.buckets![catId].length;
                            return (
                              <button
                                key={catId}
                                type="button"
                                onClick={() => setActiveTab('map')}
                                className={`inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold transition-colors hover:brightness-95 ${
                                  count > 0
                                    ? `${cat.bgClass} ${cat.textClass} ${cat.borderClass}`
                                    : 'border-[#e2e8f0] bg-white text-[#64748b]'
                                }`}
                              >
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full"
                                  style={{
                                    backgroundColor: count > 0 ? cat.color : '#cbd5e1',
                                  }}
                                  aria-hidden="true"
                                />
                                <span>{cat.shortLabel}</span>
                                <span className="font-extrabold tabular-nums">({count})</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="mt-1.5 text-xs text-[#64748b]">
                          Abre la pestaña «Mapa y cerca» para consultar paradas, parques y enlaces directos de Google Maps.
                        </p>
                      )}
                    </div>
                  )}

                  <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="rounded-xl bg-[#f8fafc] p-3.5">
                      <p className="text-[11px] font-extrabold tracking-wide text-[#06143d] uppercase">
                        Qué revisar en esta calle
                      </p>
                      <ul className="mt-2 space-y-1 text-xs text-[#334155]">
                        {streetInsight.streetChecklist.map((tip) => (
                          <li key={tip} className="flex items-start gap-1.5">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0073b7]" />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl bg-[#f8fafc] p-3.5">
                      <p className="text-[11px] font-extrabold tracking-wide text-[#06143d] uppercase">
                        Salidas y conexiones clave
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-[#334155]">
                        {streetInsight.exitConnectionsTip}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] px-3.5 py-2.5 text-xs text-[#166534]">
                    <span>{streetInsight.ctaCopy}</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('activities')}
                      className="shrink-0 font-extrabold text-[#166534] underline hover:text-[#14532d]"
                    >
                      Ver qué hacer en Valencia →
                    </button>
                  </div>
                </section>
              )}

              {history.districtEntry && <PlaceHistoryCard entry={history.districtEntry} />}
              <PlaceHistoryCard entry={history.cityEntry} />
              <PlaceHistoryCard entry={history.provinceEntry} />
            </>
          )}

          {activeTab === 'map' && zoneContext && (
            <ZoneNearbyMap
              lat={zoneContext.lat}
              lng={zoneContext.lng}
              street={zoneContext.street}
              streetNumber={zoneContext.streetNumber}
              neighborhood={zoneContext.neighborhood}
              city={zoneContext.city}
              province={zoneContext.province}
            />
          )}

          {activeTab === 'map' && !zoneContext && (
            <div className="rounded-2xl border border-[#dce3ec] bg-white p-8 text-center text-sm text-[#5c6f84]">
              Abre esta ficha desde un anuncio concreto para ver en el mapa sus paradas de bus,
              tranvía, metro, ambulatorios, parques, comercios y salidas cercanas.
            </div>
          )}

          {activeTab === 'activities' && (
            <ValenciaActivitiesSection
              isSale={zoneContext?.isSale}
              placeLabel={placeSummaryLabel}
            />
          )}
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
            <span className="text-[11px] font-medium text-[#64748b]">
              Datos de mapa en directo: OpenStreetMap + enlaces directos a Google Maps
            </span>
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
