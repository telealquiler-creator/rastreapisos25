import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PaymentMethod, computeTaxBreakdown } from '../lib/billing';
import {
  CartItem,
  formatCardNumberInput,
  formatEur,
  formatExpiryInput,
  getCartTotal,
  isValidCardExpiry,
  isValidCardNumberFormat,
  summarizeCartPurchase,
} from '../lib/store';
import { UserProfile } from '../types';
import { StripeCardElements } from './StripeCardElements';
import { SectionHelpButton } from './SectionHelpButton';

export interface CartCheckoutPayload {
  paymentMethodLabel: PaymentMethod;
  methodDetail: string;
  billingDetails: {
    displayName: string;
    phone: string;
    taxId: string;
    billingAddress: string;
  };
  stripeSessionId?: string;
}

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  profile: UserProfile | null;
  onClose: () => void;
  onCompleteSimulatedCheckout: (payload: CartCheckoutPayload) => void;
  creditsEnabled?: boolean;
  onOpenHelp?: () => void;
}

export function CheckoutModal({
  open,
  items,
  profile,
  onClose,
  onCompleteSimulatedCheckout,
  creditsEnabled = false,
  onOpenHelp,
}: CheckoutModalProps) {
  const [method, setMethod] = useState<'card' | 'paypal' | 'bizum'>('card');
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [stripeMode, setStripeMode] = useState<'live' | 'test' | 'unconfigured'>('unconfigured');
  const [stripePublishableKey, setStripePublishableKey] = useState('');
  const [stripeElementsReady, setStripeElementsReady] = useState(false);
  const [cardMode, setCardMode] = useState<'elements' | 'checkout'>('elements');
  const [paymentIntentSecret, setPaymentIntentSecret] = useState<string | null>(null);
  const [preparingElements, setPreparingElements] = useState(false);
  const [checkingGateway, setCheckingGateway] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [stripeRedirectUrl, setStripeRedirectUrl] = useState<string | null>(null);
  const modalScrollRef = useRef<HTMLDivElement | null>(null);

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [taxId, setTaxId] = useState('');
  const [billingAddress, setBillingAddress] = useState('');

  // Simulated card fields — kept strictly in component memory and never sent/stored raw.
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setStripeRedirectUrl(null);
    setPaymentIntentSecret(null);
    setCardMode('elements');
    setDisplayName(profile?.displayName || '');
    setPhone(profile?.phone || '');
    setTaxId(profile?.taxId || '');
    setBillingAddress(profile?.billingAddress || '');
    setCardHolder(profile?.displayName || '');
    setCardNumber('');
    setCardExpiry('');
    setCardCvc('');

    let cancelled = false;
    setCheckingGateway(true);
    fetch('/api/payments/status', { cache: 'no-store' })
      .then((res) =>
        res.ok
          ? res.json()
          : {
              stripeConfigured: false,
              stripeMode: 'unconfigured',
              stripePublishableKey: '',
              stripeElementsReady: false,
            }
      )
      .then(
        (data: {
          stripeConfigured?: boolean;
          stripeMode?: 'live' | 'test' | 'unconfigured';
          stripePublishableKey?: string;
          stripeElementsReady?: boolean;
        }) => {
          if (!cancelled) {
            setStripeConfigured(Boolean(data.stripeConfigured));
            setStripeMode(
              data.stripeMode || (data.stripeConfigured ? 'live' : 'unconfigured')
            );
            setStripePublishableKey(data.stripePublishableKey || '');
            const ready = Boolean(data.stripeElementsReady && data.stripePublishableKey);
            setStripeElementsReady(ready);
            setCardMode(ready ? 'elements' : 'checkout');
          }
        }
      )
      .catch(() => {
        if (!cancelled) {
          setStripeConfigured(false);
          setStripeMode('unconfigured');
          setStripePublishableKey('');
          setStripeElementsReady(false);
          setCardMode('checkout');
        }
      })
      .finally(() => {
        if (!cancelled) setCheckingGateway(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, profile]);

  useEffect(() => {
    if (stripeRedirectUrl && modalScrollRef.current) {
      modalScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [stripeRedirectUrl]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isSubmitting, onClose]);

  if (!open) return null;

  const total = getCartTotal(items);
  const tax = computeTaxBreakdown(total);
  const summary = summarizeCartPurchase(items);

  const handleStripeCheckout = async () => {
    setError('');
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/payments/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerEmail: profile?.email || undefined,
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            listingId: item.listingId,
            listingRef: item.listingRef,
            packListingIds: item.packListingIds,
            unitPrice: item.unitPrice,
            title: item.title,
          })),
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        url?: string;
        error?: string;
      };
      if (!response.ok || !data.ok || !data.url) {
        setError(
          data.error || 'No se pudo iniciar la pasarela de pago con Stripe.'
        );
        return;
      }
      let safeStripeUrl: string | null = null;
      try {
        const parsed = new URL(data.url);
        if (
          parsed.protocol === 'https:' &&
          parsed.hostname === 'checkout.stripe.com'
        ) {
          safeStripeUrl = parsed.toString();
        }
      } catch {
        safeStripeUrl = null;
      }
      if (!safeStripeUrl) {
        setError('La URL de pago devuelta por Stripe no es válida.');
        return;
      }
      // Safe anchor link shown for iframe compatibility (avoids window.open)
      setStripeRedirectUrl(safeStripeUrl);
    } catch {
      setError('Error de conexión al iniciar el pago con Stripe.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrepareStripeElements = async () => {
    if (!stripeElementsReady || items.length === 0) return;
    setError('');
    setPreparingElements(true);
    try {
      const response = await fetch('/api/payments/create-payment-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerEmail: profile?.email || undefined,
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            listingId: item.listingId,
            listingRef: item.listingRef,
            packListingIds: item.packListingIds,
            unitPrice: item.unitPrice,
            title: item.title,
          })),
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        clientSecret?: string;
        error?: string;
      };
      if (!response.ok || !data.ok || !data.clientSecret) {
        setError(
          data.error ||
            'No se pudo preparar el formulario incrustado de tarjeta.'
        );
        return;
      }
      setPaymentIntentSecret(data.clientSecret);
    } catch {
      setError('Error de conexión al preparar Stripe Elements.');
    } finally {
      setPreparingElements(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (items.length === 0) {
      setError('Tu carrito está vacío.');
      return;
    }

    if (!displayName.trim()) {
      setError('Introduce tu nombre completo para generar la factura.');
      return;
    }

    // Use embedded Stripe Elements or hosted Stripe Checkout when server secret is configured
    if (method === 'card' && stripeConfigured) {
      if (stripeElementsReady && cardMode === 'elements') {
        void handlePrepareStripeElements();
        return;
      }
      void handleStripeCheckout();
      return;
    }

    if (method === 'card') {
      if (!cardHolder.trim()) {
        setError('Introduce el titular de la tarjeta.');
        return;
      }
      if (!isValidCardNumberFormat(cardNumber)) {
        setError(
          'Número de tarjeta no válido. Para probar gratis puedes usar 4242 4242 4242 4242.'
        );
        return;
      }
      if (!isValidCardExpiry(cardExpiry)) {
        setError('Introduce una fecha de caducidad válida (MM/AA).');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvc.trim())) {
        setError('Introduce un código CVC válido (3 o 4 dígitos).');
        return;
      }
    }

    const digits = cardNumber.replace(/\D/g, '');
    const last4 = digits.slice(-4);
    // Clear sensitive card inputs immediately before invoking callback
    setCardNumber('');
    setCardCvc('');

    const paymentMethodLabel: PaymentMethod =
      method === 'bizum' ? 'Bizum' : 'Tarjeta';
    const methodDetail =
      method === 'card'
        ? `Tarjeta •••• ${last4} (modo prueba)`
        : method === 'paypal'
        ? 'PayPal (modo prueba)'
        : 'Bizum (modo prueba)';

    onCompleteSimulatedCheckout({
      paymentMethodLabel,
      methodDetail,
      billingDetails: {
        displayName: displayName.trim(),
        phone: phone.trim(),
        taxId: taxId.trim(),
        billingAddress: billingAddress.trim(),
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06143d]/55 p-3 backdrop-blur-[1px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        ref={modalScrollRef}
        className="max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#dce3ec] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#e6ecf2] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#06143d] text-white">
              <Lock className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="checkout-modal-title"
                className="font-display text-lg font-extrabold text-[#06143d]"
              >
                Pasarela de pago segura
              </h2>
              <p className="text-xs text-[#5c6f84]">
                {checkingGateway
                  ? 'Comprobando pasarela...'
                  : stripeConfigured
                  ? stripeMode === 'test'
                    ? 'Conectado con Stripe Checkout (clave de prueba sk_test_)'
                    : 'Conectado con Stripe Checkout en modo real'
                  : 'Modo prueba gratuito listo para probar pagos sin cobros reales'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {onOpenHelp && (
              <SectionHelpButton
                tourId="pago"
                onClick={onOpenHelp}
                label="Ver recorrido de ayuda para Pago"
                compact
              />
            )}
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="Cerrar pasarela de pago"
              className="rounded-lg p-1.5 text-[#5c6f84] hover:bg-[#f4f6f9] hover:text-[#0f2342]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
          {/* Order summary */}
          <div className="rounded-xl border border-[#dce3ec] bg-[#f8fafc] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-[#06143d]">
                {summary.concept}
              </p>
              <span className="font-display text-lg font-extrabold text-[#06143d] tabular-nums">
                {formatEur(total)}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#5c6f84] tabular-nums">
              Base imponible {formatEur(tax.baseAmount)} · IVA {tax.taxRate}% (
              {formatEur(tax.taxAmount)})
            </p>
            {(summary.listingIds.length > 0 ||
              (creditsEnabled && summary.creditsToAdd > 0) ||
              summary.grantsPremium) && (
              <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 border-t border-[#e2e8f0] pt-2 text-xs font-semibold text-[#0b7a4b]">
                {summary.listingIds.length > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Desbloquea {summary.listingIds.length}{' '}
                    {summary.listingIds.length === 1 ? 'anuncio' : 'anuncios'}
                  </span>
                )}
                {creditsEnabled && summary.creditsToAdd > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />+
                    {summary.creditsToAdd} créditos en tu cuenta
                  </span>
                )}
                {summary.grantsPremium && (
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Activa Plan Premium 30 días
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Payment method selector */}
          <div data-tour="checkout-methods">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold tracking-wide text-[#0f2342] uppercase">
                Método de pago
              </p>
              {method === 'card' && stripeRedirectUrl && (
                <a
                  href={stripeRedirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="stripe-top-link"
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#635bff] px-3 text-xs font-bold whitespace-nowrap text-white shadow-sm transition-colors hover:bg-[#4f46e5]"
                >
                  <span>Abrir pasarela segura de Stripe</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMethod('card');
                  setStripeRedirectUrl(null);
                  setError('');
                }}
                className={`flex h-11 items-center justify-center gap-1.5 rounded-lg border text-xs font-bold transition-colors ${
                  method === 'card'
                    ? 'border-[#06143d] bg-[#06143d] text-white'
                    : 'border-[#cfd6df] bg-white text-[#0f2342] hover:bg-[#f8fafc]'
                }`}
              >
                <CreditCard className="h-4 w-4 shrink-0" />
                <span>Tarjeta</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMethod('paypal');
                  setStripeRedirectUrl(null);
                  setPaymentIntentSecret(null);
                  setError('');
                }}
                className={`flex h-11 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${
                  method === 'paypal'
                    ? 'border-[#0070ba] bg-[#0070ba] text-white'
                    : 'border-[#cfd6df] bg-white text-[#0f2342] hover:bg-[#f8fafc]'
                }`}
              >
                PayPal
              </button>

              <button
                type="button"
                onClick={() => {
                  setMethod('bizum');
                  setStripeRedirectUrl(null);
                  setPaymentIntentSecret(null);
                  setError('');
                }}
                className={`flex h-11 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${
                  method === 'bizum'
                    ? 'border-[#0b7a4b] bg-[#0b7a4b] text-white'
                    : 'border-[#cfd6df] bg-white text-[#0f2342] hover:bg-[#f8fafc]'
                }`}
              >
                Bizum
              </button>
            </div>
          </div>

          {/* Card section */}
          {method === 'card' && stripeConfigured && (
            <div data-tour="checkout-card-section" className="space-y-3 rounded-xl border border-[#bfdbfe] bg-[#eff6ff] p-4 text-xs text-[#1e3a8a]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold">
                  {stripeMode === 'test'
                    ? 'Pago con tarjeta procesado por Stripe (modo pruebas)'
                    : 'Pago real con tarjeta procesado por Stripe'}
                </p>
                {stripeElementsReady && (
                  <div className="inline-flex rounded-lg border border-[#bfdbfe] bg-white p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setCardMode('elements');
                        setStripeRedirectUrl(null);
                        setError('');
                      }}
                      className={`rounded-md px-2.5 py-1 whitespace-nowrap transition-colors ${
                        cardMode === 'elements'
                          ? 'bg-[#635bff] text-white'
                          : 'text-[#1e3a8a] hover:bg-[#eff6ff]'
                      }`}
                    >
                      En esta ventana
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCardMode('checkout');
                        setPaymentIntentSecret(null);
                        setError('');
                      }}
                      className={`rounded-md px-2.5 py-1 whitespace-nowrap transition-colors ${
                        cardMode === 'checkout'
                          ? 'bg-[#635bff] text-white'
                          : 'text-[#1e3a8a] hover:bg-[#eff6ff]'
                      }`}
                    >
                      Web de Stripe
                    </button>
                  </div>
                )}
              </div>

              {stripeElementsReady && cardMode === 'elements' ? (
                <div className="space-y-2.5">
                  <p className="leading-relaxed">
                    Introduce tu tarjeta aquí mismo sin salir de RastreaPisos.
                    Los datos se cifran directamente con Stripe Elements.
                  </p>
                  {paymentIntentSecret ? (
                    <StripeCardElements
                      publishableKey={stripePublishableKey}
                      clientSecret={paymentIntentSecret}
                      amountEur={total}
                      billingName={displayName.trim()}
                      billingEmail={profile?.email || undefined}
                      onError={(msg) => setError(msg)}
                      onSuccess={(paymentIntentId) => {
                        onCompleteSimulatedCheckout({
                          paymentMethodLabel: 'Tarjeta',
                          methodDetail: `Tarjeta Stripe (${stripeMode === 'test' ? 'pruebas' : 'real'})`,
                          stripeSessionId: paymentIntentId,
                          billingDetails: {
                            displayName: displayName.trim(),
                            phone: phone.trim(),
                            taxId: taxId.trim(),
                            billingAddress: billingAddress.trim(),
                          },
                        });
                      }}
                    />
                  ) : (
                    <button
                      type="button"
                      disabled={preparingElements || !displayName.trim()}
                      onClick={() => void handlePrepareStripeElements()}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#635bff] px-4 text-xs font-bold text-white transition-colors hover:bg-[#4f46e5] disabled:opacity-60"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>
                        {preparingElements
                          ? 'Cargando formulario de tarjeta...'
                          : 'Mostrar formulario de tarjeta aquí'}
                      </span>
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <p className="leading-relaxed">
                    Tus datos de tarjeta nunca pasan por nuestro servidor: se
                    introducen directamente en la pantalla segura de Stripe (Visa,
                    Mastercard, Apple Pay y Google Pay).
                    {!stripeElementsReady && (
                      <span className="mt-1 block text-[11px] text-[#334155]">
                        Para activar el formulario incrustado en esta ventana, añade{' '}
                        <span className="font-mono">STRIPE_PUBLISHABLE_KEY</span> (
                        <span className="font-mono">pk_live_...</span> o{' '}
                        <span className="font-mono">pk_test_...</span>) en
                        Settings → Secrets.
                      </span>
                    )}
                  </p>
                  {stripeRedirectUrl && (
                    <a
                      href={stripeRedirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#635bff] px-4 text-xs font-bold text-white transition-colors hover:bg-[#4f46e5]"
                    >
                      <span>Abrir pasarela segura de Stripe</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </>
              )}
            </div>
          )}

          {method === 'card' && !stripeConfigured && (
            <div data-tour="checkout-card-section" className="space-y-3 rounded-xl border border-[#fde68a] bg-[#fffbeb] p-4">
              <div className="text-xs leading-relaxed text-[#92400e]">
                <p className="font-bold">
                  Modo prueba gratuito (sin cobros reales)
                </p>
                <p className="mt-0.5">
                  Usa la tarjeta de prueba{' '}
                  <span className="font-mono font-bold">
                    4242 4242 4242 4242
                  </span>{' '}
                  con cualquier fecha futura y CVC. No guardamos números de
                  tarjeta.
                </p>
              </div>

              <div className="space-y-2.5">
                <div>
                  <label
                    htmlFor="checkout-card-holder"
                    className="mb-1 block text-xs font-semibold text-[#0f2342]"
                  >
                    Titular de la tarjeta
                  </label>
                  <input
                    id="checkout-card-holder"
                    type="text"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    placeholder="Nombre tal como aparece en la tarjeta"
                    autoComplete="off"
                    className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-card-number"
                    className="mb-1 block text-xs font-semibold text-[#0f2342]"
                  >
                    Número de tarjeta
                  </label>
                  <input
                    id="checkout-card-number"
                    type="text"
                    inputMode="numeric"
                    value={cardNumber}
                    onChange={(e) =>
                      setCardNumber(formatCardNumberInput(e.target.value))
                    }
                    placeholder="4242 4242 4242 4242"
                    autoComplete="off"
                    className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 font-mono text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="checkout-card-expiry"
                      className="mb-1 block text-xs font-semibold text-[#0f2342]"
                    >
                      Caducidad (MM/AA)
                    </label>
                    <input
                      id="checkout-card-expiry"
                      type="text"
                      inputMode="numeric"
                      value={cardExpiry}
                      onChange={(e) =>
                        setCardExpiry(formatExpiryInput(e.target.value))
                      }
                      placeholder="12/28"
                      autoComplete="off"
                      className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 font-mono text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-card-cvc"
                      className="mb-1 block text-xs font-semibold text-[#0f2342]"
                    >
                      CVC
                    </label>
                    <input
                      id="checkout-card-cvc"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={cardCvc}
                      onChange={(e) =>
                        setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))
                      }
                      placeholder="123"
                      autoComplete="off"
                      className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 font-mono text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {method === 'paypal' && (
            <div className="rounded-xl border border-[#bfdbfe] bg-[#eff6ff] p-4 text-xs leading-relaxed text-[#1e3a8a]">
              <p className="font-bold">Pago con PayPal</p>
              <p className="mt-1">
                En modo prueba confirmaremos tu pedido al instante para que veas
                cómo se desbloquean los anuncios y se genera la factura. PayPal
                no tiene cuota fija mensual (solo comisión por cobro real).
              </p>
            </div>
          )}

          {method === 'bizum' && (
            <div className="rounded-xl border border-[#a7f3d0] bg-[#ecfdf5] p-4 text-xs leading-relaxed text-[#065f46]">
              <p className="font-bold">Pago con Bizum</p>
              <p className="mt-1">
                En modo prueba confirmaremos el pago al instante y emitiremos la
                factura en tu cuenta. Stripe también permite activar cobros
                instantáneos en España sin cuota mensual.
              </p>
            </div>
          )}

          {/* Billing details */}
          <div data-tour="checkout-billing" className="space-y-2.5 border-t border-[#e6ecf2] pt-3">
            <p className="text-xs font-bold tracking-wide text-[#0f2342] uppercase">
              Datos para la factura
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="checkout-name"
                  className="mb-1 block text-xs font-semibold text-[#4f6278]"
                >
                  Nombre completo *
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="checkout-taxid"
                  className="mb-1 block text-xs font-semibold text-[#4f6278]"
                >
                  DNI / NIF / CIF
                </label>
                <input
                  id="checkout-taxid"
                  type="text"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="checkout-phone"
                  className="mb-1 block text-xs font-semibold text-[#4f6278]"
                >
                  Teléfono
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="checkout-address"
                  className="mb-1 block text-xs font-semibold text-[#4f6278]"
                >
                  Dirección
                </label>
                <input
                  id="checkout-address"
                  type="text"
                  value={billingAddress}
                  onChange={(e) => setBillingAddress(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs font-semibold text-[#b91c1c]">
              {error}
            </p>
          )}

          {/* Footer actions */}
          <div className="flex flex-col-reverse gap-2 border-t border-[#e6ecf2] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="inline-flex items-center gap-1.5 text-[11px] text-[#5c6f84]">
              <ShieldCheck className="h-4 w-4 text-[#0b7a4b]" />
              <span>Factura automática con IVA incluido</span>
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="h-11 rounded-lg border border-[#cfd6df] bg-white px-4 text-sm font-semibold text-[#0f2342] hover:bg-[#f8fafc]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                data-tour="checkout-submit"
                disabled={isSubmitting || preparingElements}
                className="h-11 rounded-lg bg-[#ff4d36] px-5 text-sm font-bold text-white transition-colors hover:bg-[#e63e28] disabled:opacity-60"
              >
                {isSubmitting || preparingElements
                  ? 'Procesando...'
                  : method === 'card' && stripeConfigured
                  ? stripeElementsReady && cardMode === 'elements'
                    ? paymentIntentSecret
                      ? 'Recargar pago incrustado'
                      : `Preparar tarjeta (${formatEur(total)})`
                    : `Continuar con Stripe (${formatEur(total)})`
                  : `Pagar ahora ${formatEur(total)}`}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
