import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  Coins,
  CreditCard,
  FileCheck2,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingCart,
  Store,
  Unlock,
  X,
} from 'lucide-react';
import { RENTAL_GUIDES } from '../lib/rentalGuides';
import {
  BillingInvoice,
  ListingVerificationRecord,
  PropertyListing,
  VerifiedPack,
} from '../types';
import { formatRastreaReference } from '../lib/listingFilters';
import {
  CartItem,
  STORE_CATALOG_LIST,
  STORE_PRODUCTS,
  StoreProductId,
  buildSingleListingCartKey,
  buildVerifiedPackCartKey,
  formatEur,
} from '../lib/store';
import { resolvePackListingIds } from '../lib/verifiedPacks';
import { getDeferredListingStatus } from '../lib/deferredPayment';
import { SectionHelpButton } from './SectionHelpButton';

interface StoreViewProps {
  listings: PropertyListing[];
  cart: CartItem[];
  unlockedListingIds: string[];
  unlockCredits: number;
  creditsEnabled?: boolean;
  isPremium: boolean;
  promoPrice: number;
  onAddProduct: (
    productId: Exclude<StoreProductId, 'single_listing' | 'deferred_rent'>,
    overridePrice?: number,
    quantity?: number
  ) => void;
  onAddListing: (listing: PropertyListing) => void;
  onUseCredit: (listingId: string) => void;
  onOpenCart: () => void;
  onBackToSearch: () => void;
  verifiedPacks?: VerifiedPack[];
  verifications?: Record<string, ListingVerificationRecord>;
  onAddVerifiedPack?: (pack: VerifiedPack, resolvedListingIds: string[]) => void;
  invoices?: BillingInvoice[];
  onDeferredPayment?: (listing: PropertyListing) => void;
  onCancelDeferredPayment?: (listing: PropertyListing) => void;
  onOpenSolvencyCertificate?: () => void;
  onOpenHelp?: () => void;
}

export function StoreView({
  listings,
  cart,
  unlockedListingIds,
  unlockCredits,
  creditsEnabled = false,
  isPremium,
  promoPrice,
  onAddProduct,
  onAddListing,
  onUseCredit,
  onOpenCart,
  onBackToSearch,
  verifiedPacks = [],
  verifications = {},
  onAddVerifiedPack,
  invoices = [],
  onDeferredPayment,
  onCancelDeferredPayment,
  onOpenSolvencyCertificate,
  onOpenHelp,
}: StoreViewProps) {
  const [query, setQuery] = useState('');
  const [appointmentQty, setAppointmentQty] = useState(1);
  const [stripeStatus, setStripeStatus] = useState<{
    configured: boolean;
    mode: 'live' | 'test' | 'unconfigured';
  }>({ configured: false, mode: 'unconfigured' });

  useEffect(() => {
    let cancelled = false;
    fetch('/api/payments/status', { cache: 'no-store' })
      .then((res) =>
        res.ok
          ? res.json()
          : { stripeConfigured: false, stripeMode: 'unconfigured' }
      )
      .then(
        (data: {
          stripeConfigured?: boolean;
          stripeMode?: 'live' | 'test' | 'unconfigured';
        }) => {
          if (!cancelled) {
            setStripeStatus({
              configured: Boolean(data.stripeConfigured),
              mode:
                data.stripeMode ||
                (data.stripeConfigured ? 'live' : 'unconfigured'),
            });
          }
        }
      )
      .catch(() => {
        if (!cancelled) {
          setStripeStatus({ configured: false, mode: 'unconfigured' });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredListings = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? listings.filter((item) => {
          const ref = formatRastreaReference(item).toLowerCase();
          return (
            ref.includes(q) ||
            item.city.toLowerCase().includes(q) ||
            item.neighborhood.toLowerCase().includes(q) ||
            item.province.toLowerCase().includes(q) ||
            item.type.toLowerCase().includes(q)
          );
        })
      : listings;
    return list.slice(0, 12);
  }, [listings, query]);

  const cartKeySet = useMemo(() => new Set(cart.map((c) => c.key)), [cart]);

  return (
    <div className="space-y-6">
      {/* Header banner */}
      <section
        data-tour="store-credits-banner"
        className="rounded-2xl border border-[#dce3ec] bg-white p-5 sm:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#fff0ee] text-[#ff4d36]">
              <Store className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-xl font-extrabold tracking-tight text-[#06143d] sm:text-2xl">
                Tienda virtual · Compra a la carta
              </h1>
              <p className="mt-1 text-sm text-[#5c6f84]">
                {creditsEnabled
                  ? `Paga solo por el anuncio que te interesa (${formatEur(STORE_PRODUCTS.single_listing.price)}), elige un bono con descuento o activa acceso ilimitado. Todos los precios incluyen IVA.`
                  : `Paga solo por el anuncio que te interesa (${formatEur(STORE_PRODUCTS.single_listing.price)}) o activa un pase de acceso ilimitado. Todos los precios incluyen IVA.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            {creditsEnabled && (
              <div className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-3 text-xs font-bold text-[#92400e] tabular-nums">
                <Coins className="h-4 w-4 text-[#d97706]" aria-hidden="true" />
                <span>
                  {unlockCredits} {unlockCredits === 1 ? 'crédito' : 'créditos'}
                </span>
              </div>
            )}
            {onOpenHelp && (
              <SectionHelpButton
                tourId="tienda"
                onClick={onOpenHelp}
                label="Ver recorrido de ayuda para Tienda"
                className="h-10"
              />
            )}
            <button
              type="button"
              data-tour="store-open-cart"
              onClick={onOpenCart}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#06143d] px-4 text-xs font-bold text-white transition-colors hover:bg-[#102766]"
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              <span>Ver carrito</span>
            </button>
          </div>
        </div>
      </section>

      {/* Active packs of listings verified today */}
      {(() => {
        const activePacks = verifiedPacks
          .filter((p) => p.active)
          .map((pack) => ({
            pack,
            resolvedIds: resolvePackListingIds(pack, listings, verifications),
          }))
          .filter((entry) => entry.resolvedIds.length > 0);
        if (activePacks.length === 0 || !onAddVerifiedPack) return null;

        const listingById = new Map(listings.map((l) => [l.id, l]));
        return (
          <section data-tour="store-verified-packs" className="rounded-2xl border border-[#9ae0be] bg-[#ecfdf5] p-5 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#0b7a4b]" />
                <h2 className="font-display text-lg font-extrabold text-[#065f46]">
                  Packs de anuncios verificados hoy
                </h2>
              </div>
              <span className="text-xs font-semibold text-[#065f46]">
                Acceso de pago único · Sin renovaciones
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {activePacks.map(({ pack, resolvedIds }) => {
                const count = resolvedIds.length;
                const pricePerAd = pack.price / count;
                const inCart = cartKeySet.has(buildVerifiedPackCartKey(pack.id));
                const allUnlocked = resolvedIds.every((id) =>
                  unlockedListingIds.includes(id)
                );
                const sampleRefs = resolvedIds
                  .slice(0, 4)
                  .map((id) => {
                    const l = listingById.get(id);
                    return l ? formatRastreaReference(l) : id;
                  })
                  .join(', ');

                return (
                  <article
                    key={pack.id}
                    className="flex flex-col justify-between rounded-xl border border-[#9ae0be] bg-white p-4 shadow-sm"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-base font-extrabold text-[#06143d]">
                          {pack.name}
                        </h3>
                        <span className="shrink-0 rounded-md bg-[#ecfdf5] px-2 py-0.5 text-[11px] font-bold text-[#0b7a4b]">
                          {count} {count === 1 ? 'anuncio' : 'anuncios'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#4f6278]">
                        {pack.description}
                      </p>
                      <p className="mt-2 text-[11px] font-mono text-[#64748b]">
                        Incluye: {sampleRefs}
                        {count > 4 ? ` y ${count - 4} más` : ''}
                      </p>
                      <ul className="mt-2.5 space-y-1 text-xs text-[#0f2342]">
                        <li className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0b7a4b]" />
                          <span>Teléfonos completos, WhatsApp y capturas de prueba</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0b7a4b]" />
                          <span>Acceso de pago único ({formatEur(pricePerAd)} / anuncio)</span>
                        </li>
                      </ul>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#e6ecf2] pt-3">
                      <div className="tabular-nums">
                        <span className="font-display text-2xl font-extrabold text-[#06143d]">
                          {formatEur(pack.price)}
                        </span>
                        <p className="text-[11px] text-[#64748b]">Pago único · IVA incl.</p>
                      </div>

                      {allUnlocked && !isPremium ? (
                        <span className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#ecfdf5] px-4 text-xs font-bold text-[#0b7a4b]">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Desbloqueado</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onAddVerifiedPack(pack, resolvedIds)}
                          className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-extrabold text-white transition-colors ${
                            inCart
                              ? 'bg-[#0b7a4b] hover:bg-[#09623d]'
                              : 'bg-[#06143d] hover:bg-[#102766]'
                          }`}
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                          <span>{inCart ? 'En el carrito' : 'Añadir pack'}</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })()}

      {/* Featured Solvency Certificate callout */}
      {onOpenSolvencyCertificate && (
        <section
          data-testid="store-solvency-callout"
          className="rounded-2xl border border-[#86efac] bg-[#ecfdf5] p-5 sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#007a3d] text-white">
                <FileCheck2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-extrabold tracking-wide text-[#065f46]">
                  Nuevo producto · Etiqueta energética A+ a G
                </p>
                <h2 className="font-display text-lg font-extrabold text-[#06143d]">
                  Certificado de Inquilino Solvente (Declaración jurada)
                </h2>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#0f2342]">
                  Rellena tus 3 últimas mensualidades, situación laboral opcional y
                  si pagas meses por adelantado. Obtienes tu letra orientativa (de{' '}
                  <strong>A+</strong> a <strong>G</strong>) y documento PDF listo
                  para compartir con propietarios, sin consultar bases de datos externas.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenSolvencyCertificate}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#007a3d] px-4 text-xs font-extrabold text-white transition-colors hover:bg-[#006130]"
              >
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                <span>Cumplimentar certificado</span>
              </button>
              <button
                type="button"
                data-testid="store-solvency-bundle-btn"
                onClick={() => onAddProduct('pack_certificado_10_habs')}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#ff4d36] px-4 text-xs font-extrabold text-white transition-colors hover:bg-[#e63e28]"
              >
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                <span>
                  Pack + 10 habs ({formatEur(STORE_PRODUCTS.pack_certificado_10_habs.price)})
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Store packs & services grid */}
      <section data-tour="store-plans-grid">
        <div
          data-testid="store-guides-callout"
          className="mb-4 flex flex-col gap-3 rounded-2xl border border-[#fcd34d] bg-[#fffbeb] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
          <div className="flex items-start gap-3">
            <img
              src="/assets/aistudio/image_99db041c.png"
              alt="RastreaPisos"
              className="hidden h-7 w-auto shrink-0 rounded-md bg-white px-1.5 py-0.5 object-contain shadow-xs sm:block"
            />
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#92400e] uppercase">
                <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Bonus incluido en todos los pases Premium</span>
              </p>
              <h3 className="mt-0.5 font-display text-base font-extrabold text-[#06143d]">
                Incluye las {RENTAL_GUIDES.length} guías descargables Premium de RastreaPisos
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#78350f]">
                {RENTAL_GUIDES.map((g) => g.shortTitle).join(' · ')} — con calculadora de solvencia, mensajes listos para copiar, listas y descarga en HTML o PDF.
              </p>
            </div>
          </div>
          <span className="shrink-0 self-start rounded-lg border border-[#fcd34d] bg-white px-3 py-1.5 text-xs font-extrabold text-[#92400e] sm:self-center">
            {RENTAL_GUIDES.length} guías incluidas
          </span>
        </div>

        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold text-[#06143d]">
            {creditsEnabled ? 'Bonos y planes disponibles' : 'Planes y pases disponibles'}
          </h2>
          {isPremium && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0b7a4b]">
              <CheckCircle2 className="h-4 w-4" />
              Tu plan actual es Premium
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {STORE_CATALOG_LIST.filter(
            (product) =>
              creditsEnabled ||
              (product.id !== 'pack_5' && product.id !== 'pack_15')
          ).map((product) => {
            const effectivePrice =
              product.id === 'premium_30d' && promoPrice > 0 && promoPrice < product.price
                ? promoPrice
                : product.price;
            const hasStrikePrice =
              typeof product.originalPrice === 'number' &&
              product.originalPrice > effectivePrice;
            const inCart = cartKeySet.has(product.id);
            const showOfferStrike =
              product.id === 'premium_30d' && effectivePrice < product.price;

            return (
              <article
                key={product.id}
                data-tour={`store-product-${product.id}`}
                className="flex flex-col justify-between rounded-2xl border border-[#dce3ec] bg-white p-5 transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-extrabold text-[#06143d]">
                      {product.name}
                    </h3>
                    {product.badge && (
                      <span className="shrink-0 rounded-md bg-[#fff0ee] px-2 py-0.5 text-[11px] font-bold text-[#ff4d36]">
                        {product.badge}
                      </span>
                    )}
                  </div>

                  <p className="mt-1.5 text-sm leading-relaxed text-[#5c6f84]">
                    {product.description}
                  </p>

                  <ul className="mt-3.5 space-y-1.5 text-xs text-[#0f2342]">
                    {product.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2">
                        <Check
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0b7a4b]"
                          aria-hidden="true"
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                    {(product.id.startsWith('access_') ||
                      product.id === 'premium_30d') && (
                      <li className="flex items-start gap-2 font-bold text-[#92400e]">
                        <BookOpen
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b45309]"
                          aria-hidden="true"
                        />
                        <span>
                          Incluye las {RENTAL_GUIDES.length} guías descargables Premium (HTML y PDF)
                        </span>
                      </li>
                    )}
                  </ul>
                </div>

                <div className="mt-5 border-t border-[#e6ecf2] pt-4">
                  {product.id === 'visit_per_appointment' && (
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce3ec] bg-[#f8fafc] px-3 py-2">
                      <span className="text-xs font-bold text-[#0f2342]">
                        Número de citas
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label="Restar una cita"
                          disabled={appointmentQty <= 1}
                          onClick={() =>
                            setAppointmentQty((q) => Math.max(1, q - 1))
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#cfd6df] bg-white text-[#0f2342] hover:bg-slate-100 disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span
                          data-testid="appointment-qty-value"
                          className="min-w-[1.5rem] text-center text-sm font-extrabold text-[#06143d] tabular-nums"
                        >
                          {appointmentQty}
                        </span>
                        <button
                          type="button"
                          aria-label="Sumar una cita"
                          disabled={appointmentQty >= 20}
                          onClick={() =>
                            setAppointmentQty((q) => Math.min(20, q + 1))
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#cfd6df] bg-white text-[#0f2342] hover:bg-slate-100 disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3">
                    <div className="tabular-nums">
                      <div className="flex items-baseline gap-2">
                        <span className="font-display text-2xl font-extrabold text-[#06143d]">
                          {formatEur(
                            product.id === 'visit_per_appointment'
                              ? effectivePrice * appointmentQty
                              : effectivePrice
                          )}
                        </span>
                        {(hasStrikePrice || showOfferStrike) && (
                          <span className="text-xs font-medium text-[#94a3b8] line-through">
                            {formatEur(
                              showOfferStrike
                                ? product.price
                                : product.originalPrice || product.price
                            )}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#64748b]">
                        {product.id === 'visit_per_appointment' && appointmentQty > 1
                          ? `${appointmentQty} × ${formatEur(effectivePrice)} · IVA incluido`
                          : 'IVA incluido'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(product.id === 'certificado_solvente' ||
                        product.id === 'pack_certificado_10_habs') &&
                        onOpenSolvencyCertificate && (
                          <button
                            type="button"
                            onClick={onOpenSolvencyCertificate}
                            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#007a3d] bg-white px-3 text-xs font-bold text-[#007a3d] transition-colors hover:bg-[#ecfdf5]"
                          >
                            <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Rellenar formulario</span>
                          </button>
                        )}
                      <button
                        type="button"
                        onClick={() =>
                          onAddProduct(
                            product.id as Exclude<StoreProductId, 'single_listing' | 'deferred_rent'>,
                            effectivePrice,
                            product.id === 'visit_per_appointment'
                              ? appointmentQty
                              : 1
                          )
                        }
                        className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-bold transition-colors ${
                          inCart && !product.stackable
                            ? 'bg-[#0b7a4b] text-white hover:bg-[#09643d]'
                            : 'bg-[#ff4d36] text-white hover:bg-[#e63e28]'
                        }`}
                      >
                        <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {inCart && !product.stackable
                            ? 'En el carrito'
                            : product.id === 'visit_per_appointment' &&
                              appointmentQty > 1
                            ? `Añadir ${appointmentQty} citas`
                            : 'Añadir al carrito'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Buy individual listings directly from the store */}
      <section data-tour="store-individual-section" className="rounded-2xl border border-[#dce3ec] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#06143d]">
              Anuncios individuales a la carta ({formatEur(STORE_PRODUCTS.single_listing.price)} c/u)
            </h2>
            <p className="mt-0.5 text-xs text-[#5c6f84]">
              Busca por referencia (ej. RP-0001), ciudad o barrio y añádelo al carrito o regístralo en diferido (1 mensualidad al reservar).
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar RP, ciudad o barrio..."
              aria-label="Buscar anuncio para añadir al carrito"
              className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white pr-3 pl-9 text-sm text-[#0f2342] placeholder:text-[#94a3b8] focus:border-[#0f2342] focus:outline-none"
            />
          </div>
        </div>

        <div
          data-tour="store-deferred-info"
          data-testid="store-deferred-info-box"
          className="mt-4 rounded-xl border border-[#bae6fd] bg-[#f0f9ff] p-4 text-xs leading-relaxed text-[#0c4a6e]"
        >
          <p className="flex items-center gap-1.5 font-extrabold text-[#06143d]">
            <CalendarClock className="h-4 w-4 shrink-0 text-[#0073b7]" aria-hidden="true" />
            <span>Servicio de asesoramiento en diferido («personal shopper» · 1 mensualidad)</span>
          </p>
          <p className="mt-1">
            Para cumplir la actual ley de vivienda, si contratas los servicios de una
            inmobiliaria abonarías el servicio de asesoramiento a modo &ldquo;personal
            shopper&rdquo; equivalente a una mensualidad. Lo pagarías en diferido, es
            decir, cuando reserves el inmueble que te han presentado tras visitarlo
            siempre que te acepte el propietario arrendador.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredListings.map((listing) => {
            const ref = formatRastreaReference(listing);
            const isUnlocked = unlockedListingIds.includes(listing.id);
            const inCart = cartKeySet.has(buildSingleListingCartKey(listing.id));

            return (
              <div
                key={listing.id}
                className="flex flex-col justify-between rounded-xl border border-[#dce3ec] bg-[#f8fafc] p-3.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#ff4d36]">
                      {ref}
                    </span>
                    <span className="font-display text-sm font-extrabold text-[#06143d] tabular-nums">
                      {listing.price} €/mes
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-[#0f2342]">
                    {listing.type} · {listing.neighborhood || listing.city}
                  </p>
                  <p className="text-xs text-[#5c6f84]">
                    {listing.city}, {listing.province}
                  </p>
                </div>

                <div className="mt-3 flex flex-col gap-1.5">
                  {isUnlocked ? (
                    <span className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#e6f7ef] px-3 text-xs font-bold text-[#0b7a4b]">
                      <Unlock className="h-3.5 w-3.5" />
                      Desbloqueado
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onAddListing(listing)}
                        className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                          inCart
                            ? 'bg-[#0b7a4b] text-white'
                            : 'bg-[#ff4d36] text-white hover:bg-[#e63e28]'
                        }`}
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        <span>
                          {inCart
                            ? 'Añadido al carrito'
                            : `${formatEur(STORE_PRODUCTS.single_listing.price)} · Añadir al carrito`}
                        </span>
                      </button>

                      {creditsEnabled && unlockCredits > 0 && (
                        <button
                          type="button"
                          onClick={() => onUseCredit(listing.id)}
                          className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[#d97706] bg-white px-2 text-[11px] font-bold text-[#b45309] hover:bg-[#fffbeb]"
                        >
                          <Coins className="h-3 w-3" />
                          Usar 1 crédito
                        </button>
                      )}
                    </>
                  )}

                  {onDeferredPayment && Number.isFinite(listing.price) && listing.price > 0 && (() => {
                    const deferred = getDeferredListingStatus(invoices, ref);
                    if (deferred.state === 'paid') {
                      return (
                        <span className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-emerald-300 bg-[#e6f7ef] px-2 text-[11px] font-bold text-[#065f46]">
                          <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>Diferido abonado ({formatEur(listing.price)})</span>
                        </span>
                      );
                    }
                    return (
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => onDeferredPayment(listing)}
                          className={`inline-flex h-8 items-center justify-center gap-1 rounded-lg border px-2 text-[11px] font-bold transition-colors ${
                            deferred.state === 'pending'
                              ? 'border-[#0b7a4b] bg-[#0b7a4b] text-white hover:bg-[#09623d]'
                              : 'border-[#0073b7]/40 bg-white text-[#005a91] hover:border-[#0073b7] hover:bg-[#f0f9ff]'
                          }`}
                        >
                          <CalendarClock className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {deferred.state === 'pending'
                              ? `Abonar diferido · ${formatEur(listing.price)}`
                              : `Diferido al reservar · ${formatEur(listing.price)}`}
                          </span>
                        </button>
                        {deferred.state === 'pending' && onCancelDeferredPayment && (
                          <button
                            type="button"
                            onClick={() => onCancelDeferredPayment(listing)}
                            className="inline-flex h-7 items-center justify-center gap-1 rounded-lg border border-[#fca5a5] bg-white px-2 text-[11px] font-bold text-[#b91c1c] hover:bg-[#fef2f2]"
                          >
                            <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>Quitar diferido</span>
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={onBackToSearch}
            className="h-9 rounded-lg border border-[#cfd6df] bg-white px-4 text-xs font-bold text-[#0f2342] hover:bg-[#f8fafc]"
          >
            Volver al listado de anuncios
          </button>
        </div>
      </section>

      {/* Free gateway info note */}
      <section data-tour="store-gateway-info" className="rounded-xl border border-[#dce3ec] bg-[#f8fafc] p-4 text-xs leading-relaxed text-[#4f6278]">
        <div className="flex items-start gap-2.5">
          <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-[#06143d]" />
          <div>
            <p className="font-bold text-[#06143d]">
              {stripeStatus.configured
                ? stripeStatus.mode === 'test'
                  ? 'Stripe conectado en modo pruebas (sin cuota mensual)'
                  : 'Stripe conectado en modo real (sin cuota mensual)'
                : 'Pasarela sin cuota mensual (0 €/mes de mantenimiento)'}
            </p>
            <p className="mt-0.5">
              {stripeStatus.configured ? (
                stripeStatus.mode === 'test' ? (
                  <>
                    Los pagos con tarjeta se procesan mediante{' '}
                    <strong>Stripe Checkout</strong> con una clave de prueba (
                    <span className="font-mono">sk_test_</span>). Cuando quieras
                    cobrar dinero real, sustitúyela por tu clave{' '}
                    <span className="font-mono">sk_live_</span> en Secrets.
                  </>
                ) : (
                  <>
                    Los pagos con tarjeta se procesan de forma segura en modo
                    real mediante <strong>Stripe Checkout</strong> (Visa,
                    Mastercard, Apple Pay y Google Pay).
                  </>
                )
              ) : (
                <>
                  RastreaPisos está preparado para cobrar con tarjeta mediante{' '}
                  <strong>Stripe</strong> (sin cuota fija mensual; solo comisión
                  por cada venta real) y también ofrece <strong>PayPal</strong>{' '}
                  y <strong>Bizum</strong>. Mientras no se añada la clave{' '}
                  <span className="font-mono">STRIPE_SECRET_KEY</span> en
                  Secrets, funciona en modo prueba gratuito para que puedas
                  validar todo el flujo sin coste.
                </>
              )}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
