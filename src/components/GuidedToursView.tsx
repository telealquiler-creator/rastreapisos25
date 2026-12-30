import {
  ArrowLeft,
  CalendarPlus,
  Compass,
  CreditCard,
  HelpCircle,
  Home,
  LayoutGrid,
  Play,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  UserCircle,
  Users,
} from 'lucide-react';
import type { TourSectionId } from '../lib/tourGuides';

interface GuidedToursViewProps {
  canAccessVerifier?: boolean;
  canAccessCrm?: boolean;
  onBackToSearch: () => void;
  onLaunchTour: (section: TourSectionId, fullMode?: boolean) => void;
  onOpenAppFaq: () => void;
}

interface TourCardDef {
  id: string;
  section: TourSectionId;
  fullMode?: boolean;
  title: string;
  badge: string;
  description: string;
  accentClass: string;
  iconBgClass: string;
  Icon: typeof Compass;
}

export function GuidedToursView({
  canAccessVerifier = false,
  canAccessCrm = false,
  onBackToSearch,
  onLaunchTour,
  onOpenAppFaq,
}: GuidedToursViewProps) {
  const tours: TourCardDef[] = [
    {
      id: 'completo',
      section: 'filtros',
      fullMode: true,
      title: 'Recorrido completo por RastreaPisos',
      badge: 'Recomendado',
      description:
        'Un paseo guiado paso a paso por toda la interfaz: filtros, vistas Lista/Mosaico/Mapa, fichas de anuncios, Tienda, Agenda y Mi cuenta.',
      accentClass: 'border-[#0b7a4b]/30 bg-[#ecfdf5]/60',
      iconBgClass: 'bg-[#0b7a4b] text-white',
      Icon: Play,
    },
    {
      id: 'filtros',
      section: 'filtros',
      title: 'Filtros y búsqueda',
      badge: 'Buscador',
      description:
        'Aprende a usar Viviendas (todas), zonas, precio, fechas, verificación, teléfonos repetidos y búsqueda directa por referencia.',
      accentClass: 'border-[#dce3ec] bg-white',
      iconBgClass: 'bg-[#0f2342] text-white',
      Icon: SlidersHorizontal,
    },
    {
      id: 'anuncio',
      section: 'anuncio',
      title: 'Ficha de anuncio y contacto',
      badge: 'Anuncios',
      description:
        'Descubre cómo leer los colores de precio, % frente a la media, portal, mapa, descripción, visitas, zona y WhatsApp directo.',
      accentClass: 'border-[#dce3ec] bg-white',
      iconBgClass: 'bg-[#ff4d36] text-white',
      Icon: Home,
    },
    {
      id: 'cuenta',
      section: 'cuenta',
      title: 'Mi cuenta y tus listas',
      badge: 'Organización',
      description:
        'Gestiona Favoritos, Contactados, No contesta, Descartados, No disponibles, Me rechaza, Alquilados, Perfil y Facturas.',
      accentClass: 'border-[#dce3ec] bg-white',
      iconBgClass: 'bg-[#0073b7] text-white',
      Icon: UserCircle,
    },
    {
      id: 'agenda',
      section: 'agenda',
      title: 'Agenda de visitas',
      badge: 'Calendario',
      description:
        'Programa visitas desde cada anuncio, controla horarios y estados, y añádelas a tu calendario con un clic.',
      accentClass: 'border-[#dce3ec] bg-white',
      iconBgClass: 'bg-[#0f766e] text-white',
      Icon: CalendarPlus,
    },
    {
      id: 'tienda',
      section: 'tienda',
      title: 'Tienda a la carta',
      badge: 'Planes',
      description:
        'Revisa pases por días, desbloqueos sueltos (0,99 €), guías y servicios opcionales sin renovaciones automáticas.',
      accentClass: 'border-[#dce3ec] bg-white',
      iconBgClass: 'bg-[#b45309] text-white',
      Icon: ShoppingBag,
    },
    {
      id: 'carrito',
      section: 'carrito',
      title: 'Carrito de compra',
      badge: 'Pedido',
      description:
        'Consulta cómo añadir, revisar o eliminar artículos antes de confirmar tu compra única.',
      accentClass: 'border-[#dce3ec] bg-white',
      iconBgClass: 'bg-[#4f46e5] text-white',
      Icon: ShoppingCart,
    },
    {
      id: 'pago',
      section: 'pago',
      title: 'Proceso de pago y facturas',
      badge: 'Facturación',
      description:
        'Conoce el resumen del pedido, el pago seguro y cómo descargar tus facturas desde Mi cuenta.',
      accentClass: 'border-[#dce3ec] bg-white',
      iconBgClass: 'bg-[#334155] text-white',
      Icon: CreditCard,
    },
    ...(canAccessVerifier
      ? [
          {
            id: 'verificador',
            section: 'verificador' as TourSectionId,
            title: 'Panel de verificación',
            badge: 'Equipo',
            description:
              'Guía del flujo de verificación con capturas, fecha/hora y comprobación de teléfono.',
            accentClass: 'border-[#dce3ec] bg-white',
            iconBgClass: 'bg-[#0b7a4b] text-white',
            Icon: ShieldCheck,
          },
        ]
      : []),
    ...(canAccessCrm
      ? [
          {
            id: 'crm',
            section: 'crm' as TourSectionId,
            title: 'Panel CRM y equipo',
            badge: 'Equipo',
            description:
              'Recorrido por clientes, actividad, comisiones y seguimiento comercial.',
            accentClass: 'border-[#dce3ec] bg-white',
            iconBgClass: 'bg-[#7c3aed] text-white',
            Icon: Users,
          },
        ]
      : []),
  ];

  return (
    <section
      aria-label="Recorridos y guías de ayuda en la interfaz"
      className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToSearch}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#cfd6df] bg-white px-4 text-sm font-bold text-[#0f2342] transition-colors hover:bg-[#f4f7fb]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Volver a buscar</span>
        </button>

        <button
          type="button"
          onClick={onOpenAppFaq}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#0073b7]/30 bg-[#f0f9ff] px-4 text-sm font-bold text-[#0073b7] transition-colors hover:bg-[#e0f2fe]"
        >
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
          <span>Preguntas frecuentes de RastreaPisos</span>
        </button>
      </div>

      <div className="rounded-2xl border border-[#dce3ec] bg-gradient-to-br from-[#06143d] via-[#0c2156] to-[#133273] p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1 text-xs font-bold tracking-wide text-[#ffd2cc]">
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Ayuda interactiva de la interfaz</span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              Recorridos y guías de ayuda
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#d7e2f4] sm:text-base">
              Pulsa en cualquiera de los recorridos para que RastreaPisos te
              muestre paso a paso cómo funciona cada botón, filtro y sección sin
              perderte.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onLaunchTour('filtros', true)}
            className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-[#ff4d36] px-5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#e63e28]"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>Empezar recorrido completo</span>
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tours.map((tour) => {
          const Icon = tour.Icon;
          return (
            <div
              key={tour.id}
              className={`flex flex-col rounded-xl border p-5 shadow-xs transition-shadow hover:shadow-md ${tour.accentClass}`}
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tour.iconBgClass}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="rounded-md border border-[#dce3ec] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#4f6278]">
                  {tour.badge}
                </span>
              </div>
              <h2 className="mt-3 font-display text-base font-extrabold text-[#06143d]">
                {tour.title}
              </h2>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[#4f6278]">
                {tour.description}
              </p>
              <button
                type="button"
                onClick={() => onLaunchTour(tour.section, tour.fullMode)}
                className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#0f2342] px-4 text-xs font-extrabold tracking-wide text-white transition-colors hover:bg-[#19386b]"
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Iniciar recorrido</span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
