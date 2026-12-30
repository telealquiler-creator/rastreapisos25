import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  Lock,
  Printer,
  Smartphone,
  Building2,
  X,
} from 'lucide-react';
import { BillingInvoice, UserProfile } from '../types';
import {
  PAYMENT_METHODS,
  PaymentMethod,
  RASTREAPISOS_LOGO_PATH,
  computeTaxBreakdown,
  downloadInvoiceHtml,
} from '../lib/billing';
import { COMPANY_LEGAL_INFO, LegalDocumentId } from '../lib/legal';
import { LegalConsentCheckbox, LegalDialog } from './LegalDialog';
import { StripeCardElements } from './StripeCardElements';

export interface BillingCheckoutDetails {
  displayName: string;
  phone: string;
  taxId: string;
  billingAddress: string;
}

interface InvoiceModalProps {
  invoice: BillingInvoice | null;
  mode: 'view' | 'pay';
  profile: UserProfile;
  autoPrint?: boolean;
  onAutoPrintHandled?: () => void;
  onClose: () => void;
  onSwitchToPay: () => void;
  onConfirmPay: (
    invoiceId: string,
    method: PaymentMethod,
    billingDetails: BillingCheckoutDetails
  ) => void;
}

const METHOD_ICONS: Record<PaymentMethod, typeof CreditCard> = {
  Tarjeta: CreditCard,
  Bizum: Smartphone,
  Transferencia: Building2,
};

export function InvoiceModal({
  invoice,
  mode,
  profile,
  autoPrint = false,
  onAutoPrintHandled,
  onClose,
  onSwitchToPay,
  onConfirmPay,
}: InvoiceModalProps) {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('Tarjeta');
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [phone, setPhone] = useState(profile.phone);
  const [taxId, setTaxId] = useState(profile.taxId);
  const [billingAddress, setBillingAddress] = useState(profile.billingAddress);
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [legalDialogId, setLegalDialogId] = useState<LegalDocumentId | null>(
    null
  );
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [stripeMode, setStripeMode] = useState<'live' | 'test' | 'unconfigured'>(
    'unconfigured'
  );
  const [stripePublishableKey, setStripePublishableKey] = useState('');
  const [stripeElementsReady, setStripeElementsReady] = useState(false);
  const [cardMode, setCardMode] = useState<'elements' | 'checkout'>('elements');
  const [paymentIntentSecret, setPaymentIntentSecret] = useState<string | null>(null);
  const [preparingElements, setPreparingElements] = useState(false);
  const [isCreatingStripe, setIsCreatingStripe] = useState(false);
  const [stripeRedirectUrl, setStripeRedirectUrl] = useState<string | null>(
    null
  );
  const modalScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSelectedMethod('Tarjeta');
    setDisplayName(profile.displayName);
    setPhone(profile.phone);
    setTaxId(profile.taxId);
    setBillingAddress(profile.billingAddress);
    setAcceptedLegal(false);
    setFormError(null);
    setStripeRedirectUrl(null);
    setPaymentIntentSecret(null);
    setCardMode('elements');
    setIsCreatingStripe(false);

    if (!invoice || mode !== 'pay') return;
    let cancelled = false;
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
      });
    return () => {
      cancelled = true;
    };
  }, [
    invoice,
    invoice?.id,
    mode,
    profile.displayName,
    profile.phone,
    profile.taxId,
    profile.billingAddress,
  ]);

  useEffect(() => {
    if (stripeRedirectUrl && modalScrollRef.current) {
      modalScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [stripeRedirectUrl]);

  useEffect(() => {
    if (!invoice) {
      document.body.classList.remove('printing-invoice');
      return;
    }
    document.body.classList.add('printing-invoice');
    return () => {
      document.body.classList.remove('printing-invoice');
    };
  }, [invoice]);

  useEffect(() => {
    if (!invoice || mode !== 'view' || !autoPrint) return;
    const timer = window.setTimeout(() => {
      window.print();
      onAutoPrintHandled?.();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [autoPrint, invoice, mode, onAutoPrintHandled]);

  if (!invoice) return null;

  const breakdown =
    typeof invoice.baseAmount === 'number' &&
    typeof invoice.taxAmount === 'number'
      ? {
          baseAmount: invoice.baseAmount,
          taxRate: invoice.taxRate ?? 21,
          taxAmount: invoice.taxAmount,
        }
      : computeTaxBreakdown(invoice.amount);

  const isPaid = invoice.status === 'Pagada';

  const handlePrint = () => {
    window.print();
  };

  const handleSubmitPayment = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim();
    const cleanPhone = phone.trim();
    const cleanTaxId = taxId.trim().toUpperCase();
    const cleanAddress = billingAddress.trim();

    if (!cleanName) {
      setFormError('Indica tu nombre y apellidos para emitir la factura.');
      return;
    }
    if (!cleanPhone) {
      setFormError('Indica un teléfono de contacto.');
      return;
    }
    if (cleanTaxId.length < 5) {
      setFormError(
        'Introduce tu DNI, NIF o número de pasaporte para emitir la factura.'
      );
      return;
    }
    if (cleanAddress.length < 8) {
      setFormError(
        'Introduce tu dirección completa a efectos de notificaciones.'
      );
      return;
    }
    if (!acceptedLegal) {
      setFormError(
        'Debes aceptar las condiciones legales, política de privacidad, política de cookies y política de devoluciones.'
      );
      return;
    }

    setFormError(null);

    if (selectedMethod === 'Tarjeta' && stripeConfigured) {
      if (stripeElementsReady && cardMode === 'elements') {
        setPreparingElements(true);
        setStripeRedirectUrl(null);
        void fetch('/api/payments/create-payment-intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            invoiceId: invoice.id,
            concept: invoice.concept,
            amountEur: invoice.amount,
            customerEmail: profile.email || undefined,
          }),
        })
          .then((res) => res.json().then((body) => ({ ok: res.ok, body })))
          .then(
            ({
              ok,
              body,
            }: {
              ok: boolean;
              body: { ok?: boolean; clientSecret?: string; error?: string };
            }) => {
              if (!ok || !body.ok || !body.clientSecret) {
                setFormError(
                  body.error ||
                    'No se pudo preparar el pago incrustado con Stripe Elements.'
                );
                return;
              }
              setPaymentIntentSecret(body.clientSecret);
            }
          )
          .catch(() => {
            setFormError('Error de conexión al preparar Stripe Elements.');
          })
          .finally(() => {
            setPreparingElements(false);
          });
        return;
      }
      setIsCreatingStripe(true);
      setStripeRedirectUrl(null);
      void fetch('/api/payments/create-invoice-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: invoice.id,
          invoiceNumber: invoice.number,
          concept: invoice.concept,
          amountEur: invoice.amount,
          customerEmail: profile.email || undefined,
        }),
      })
        .then((res) => res.json().then((body) => ({ ok: res.ok, body })))
        .then(
          ({
            ok,
            body,
          }: {
            ok: boolean;
            body: { ok?: boolean; url?: string; error?: string };
          }) => {
            if (!ok || !body.ok || !body.url) {
              setFormError(
                body.error || 'No se pudo iniciar la pasarela de pago con Stripe.'
              );
              return;
            }
            try {
              const parsed = new URL(body.url);
              if (
                parsed.protocol === 'https:' &&
                parsed.hostname === 'checkout.stripe.com'
              ) {
                setStripeRedirectUrl(parsed.toString());
              } else {
                setFormError('La URL de pago devuelta por Stripe no es válida.');
              }
            } catch {
              setFormError('La URL de pago devuelta por Stripe no es válida.');
            }
          }
        )
        .catch(() => {
          setFormError('Error de conexión al iniciar el pago con Stripe.');
        })
        .finally(() => {
          setIsCreatingStripe(false);
        });
      return;
    }

    onConfirmPay(invoice.id, selectedMethod, {
      displayName: cleanName,
      phone: cleanPhone,
      taxId: cleanTaxId,
      billingAddress: cleanAddress,
    });
  };

  return (
    <>
      <div
        data-invoice-print-portal
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#06143d]/45 p-4 backdrop-blur-[1px] print:static print:bg-white print:p-0"
        role="dialog"
        aria-modal="true"
        aria-labelledby="invoice-modal-title"
        onClick={onClose}
      >
        <div
          ref={modalScrollRef}
          className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#dce3ec] bg-white p-6 shadow-xl print:max-h-none print:max-w-none print:overflow-visible print:border-0 print:shadow-none"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#e6ecf2] pb-4">
            <div>
              <img
                src={RASTREAPISOS_LOGO_PATH}
                alt="RastreaPisos"
                className="mb-2 h-8 w-auto object-contain sm:h-9"
              />
              <p className="font-mono text-xs font-bold text-[#ff4d36]">
                FACTURA {invoice.number}
              </p>
              <h2
                id="invoice-modal-title"
                className="mt-1 font-display text-xl font-extrabold text-[#06143d]"
              >
                {mode === 'pay' ? 'Abonar factura' : 'Detalle de factura'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0f2342] print:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {mode === 'view' ? (
            <div className="mt-5 space-y-5">
              {/* Status & dates */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e6ecf2] bg-[#f8fafc] px-4 py-3 text-xs">
                <div className="space-y-0.5 text-[#4f6278]">
                  <p>
                    Fecha de emisión:{' '}
                    <strong className="font-semibold text-[#06143d] tabular-nums">
                      {invoice.date}
                    </strong>
                  </p>
                  {!isPaid && invoice.dueDate && (
                    <p>
                      Vencimiento:{' '}
                      <strong className="font-semibold text-[#06143d] tabular-nums">
                        {invoice.dueDate}
                      </strong>
                    </p>
                  )}
                  {isPaid && invoice.paidAt && (
                    <p>
                      Abonada el:{' '}
                      <strong className="font-semibold text-[#0b7a4b] tabular-nums">
                        {new Date(invoice.paidAt).toLocaleString('es-ES')}
                      </strong>
                      {invoice.paymentMethod
                        ? ` · ${invoice.paymentMethod}`
                        : ''}
                    </p>
                  )}
                </div>
                <span
                  className={`rounded px-2.5 py-1 text-xs font-bold ${
                    isPaid
                      ? 'bg-[#e6f7ef] text-[#0b7a4b]'
                      : 'bg-[#fef3c7] text-[#92400e]'
                  }`}
                >
                  {isPaid ? 'Abonada' : 'Pendiente de pago'}
                </span>
              </div>

              {/* Issuer & Client */}
              <div className="grid gap-4 text-xs sm:grid-cols-2">
                <div className="rounded-lg border border-[#e6ecf2] p-3.5">
                  <p className="font-bold tracking-wide text-[#64748b] uppercase">
                    Emisor
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#06143d]">
                    {COMPANY_LEGAL_INFO.legalName} ({COMPANY_LEGAL_INFO.brand})
                  </p>
                  <p className="mt-0.5 text-[#5c6f84]">
                    CIF: {COMPANY_LEGAL_INFO.cif}
                  </p>
                  <p className="mt-0.5 text-[#5c6f84]">
                    {COMPANY_LEGAL_INFO.address}
                  </p>
                  <p className="mt-0.5 text-[#5c6f84]">
                    {COMPANY_LEGAL_INFO.contactEmail} · {COMPANY_LEGAL_INFO.phone}
                  </p>
                </div>
                <div className="rounded-lg border border-[#e6ecf2] p-3.5">
                  <p className="font-bold tracking-wide text-[#64748b] uppercase">
                    Cliente
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#06143d]">
                    {profile.displayName}
                  </p>
                  <p className="mt-0.5 break-all text-[#5c6f84]">
                    {profile.email}
                  </p>
                  {profile.phone && (
                    <p className="mt-0.5 text-[#5c6f84]">
                      Tel.: {profile.phone}
                    </p>
                  )}
                  {profile.taxId && (
                    <p className="mt-0.5 text-[#5c6f84]">
                      DNI / NIF / Pasaporte: {profile.taxId}
                    </p>
                  )}
                  {profile.billingAddress && (
                    <p className="mt-0.5 text-[#5c6f84]">
                      Dirección: {profile.billingAddress}
                    </p>
                  )}
                </div>
              </div>

              {/* Concept & VAT breakdown */}
              <div className="overflow-hidden rounded-lg border border-[#dce3ec]">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#f8fafc] text-xs font-bold text-[#5c6f84]">
                    <tr>
                      <th className="px-4 py-2.5">Concepto</th>
                      <th className="px-4 py-2.5 text-right">Importe</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef2f6]">
                    <tr>
                      <td className="px-4 py-3 text-[#0f2342]">
                        {invoice.concept}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[#06143d] tabular-nums">
                        {breakdown.baseAmount.toFixed(2)} €
                      </td>
                    </tr>
                  </tbody>
                </table>
                <div className="space-y-1.5 border-t border-[#e6ecf2] bg-[#f8fafc] px-4 py-3 text-xs text-[#4f6278]">
                  <div className="flex justify-between">
                    <span>Base imponible</span>
                    <span className="font-semibold tabular-nums">
                      {breakdown.baseAmount.toFixed(2)} €
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>IVA ({breakdown.taxRate}%)</span>
                    <span className="font-semibold tabular-nums">
                      {breakdown.taxAmount.toFixed(2)} €
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#dce3ec] pt-2 text-sm font-extrabold text-[#06143d]">
                    <span>Total</span>
                    <span className="tabular-nums">
                      {invoice.amount.toFixed(2)} €
                    </span>
                  </div>
                </div>
              </div>

              {!isPaid && !stripeConfigured && (
                <p className="text-[11px] leading-relaxed text-[#64748b]">
                  Nota: En este entorno el pago funciona en modo simulación (sin
                  cargo real) hasta que se conecte una pasarela bancaria como
                  Stripe o Redsys.
                </p>
              )}

              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end print:hidden">
                <button
                  type="button"
                  onClick={() => void downloadInvoiceHtml(invoice, profile)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#cfd6df] bg-white px-4 text-sm font-semibold text-[#0f2342] hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" />
                  <span>Descargar</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#cfd6df] bg-white px-4 text-sm font-semibold text-[#0f2342] hover:bg-slate-50"
                >
                  <Printer className="h-4 w-4" />
                  <span>Imprimir / PDF</span>
                </button>
                {!isPaid && (
                  <button
                    type="button"
                    onClick={onSwitchToPay}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#ff4d36] px-5 text-sm font-bold text-white hover:bg-[#e63e28]"
                  >
                    <CreditCard className="h-4 w-4" />
                    <span>Pagar ahora ({invoice.amount.toFixed(2)} €)</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitPayment} className="mt-5 space-y-4">
              <div className="rounded-lg border border-[#e6ecf2] bg-[#f8fafc] p-4">
                <p className="text-xs text-[#5c6f84]">{invoice.concept}</p>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-[#0f2342]">
                    Total a abonar (IVA incl.)
                  </span>
                  <span className="font-display text-2xl font-extrabold text-[#06143d] tabular-nums">
                    {invoice.amount.toFixed(2)} €
                  </span>
                </div>
              </div>

              {/* Billing details: pre-filled from freemium registration + required fiscal fields */}
              <div className="space-y-3 rounded-lg border border-[#dce3ec] bg-white p-4">
                <div>
                  <p className="text-xs font-bold text-[#0f2342]">
                    Datos para la factura automática
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#64748b]">
                    Recuperamos los datos de tu registro Freemium. Completa lo
                    que falte para emitir tu factura legal.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="checkout-display-name"
                      className="mb-1 block text-xs font-semibold text-[#0f2342]"
                    >
                      Nombre y apellidos *
                    </label>
                    <input
                      id="checkout-display-name"
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Nombre y apellidos"
                      className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] placeholder:text-[#9aa7b6] focus:border-[#0f2342] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="mb-1 block text-xs font-semibold text-[#0f2342]"
                    >
                      Teléfono *
                    </label>
                    <input
                      id="checkout-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+34 600 000 000"
                      className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] placeholder:text-[#9aa7b6] focus:border-[#0f2342] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="checkout-email"
                      className="mb-1 block text-xs font-semibold text-[#0f2342]"
                    >
                      Correo electrónico
                    </label>
                    <input
                      id="checkout-email"
                      type="email"
                      value={profile.email}
                      readOnly
                      className="h-10 w-full rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 text-sm text-[#5c6f84]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-tax-id"
                      className="mb-1 block text-xs font-semibold text-[#0f2342]"
                    >
                      DNI / NIF / Nº de pasaporte *
                    </label>
                    <input
                      id="checkout-tax-id"
                      type="text"
                      required
                      value={taxId}
                      onChange={(e) => setTaxId(e.target.value)}
                      placeholder="Ej.: 12345678A"
                      className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] uppercase placeholder:normal-case placeholder:text-[#9aa7b6] focus:border-[#0f2342] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-billing-address"
                    className="mb-1 block text-xs font-semibold text-[#0f2342]"
                  >
                    Dirección a efectos de notificaciones *
                  </label>
                  <input
                    id="checkout-billing-address"
                    type="text"
                    required
                    value={billingAddress}
                    onChange={(e) => setBillingAddress(e.target.value)}
                    placeholder="Calle, número, piso, código postal y localidad"
                    className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] placeholder:text-[#9aa7b6] focus:border-[#0f2342] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#0f2342]">
                    Elige un método de pago
                  </p>
                  {selectedMethod === 'Tarjeta' && stripeRedirectUrl && (
                    <a
                      href={stripeRedirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="invoice-stripe-top-link"
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#635bff] px-3 text-xs font-bold whitespace-nowrap text-white shadow-sm transition-colors hover:bg-[#4f46e5]"
                    >
                      <span>Abrir pasarela segura de Stripe</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  )}
                </div>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {PAYMENT_METHODS.map((method) => {
                    const Icon = METHOD_ICONS[method];
                    const active = selectedMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => {
                          setSelectedMethod(method);
                          if (method !== 'Tarjeta') {
                            setStripeRedirectUrl(null);
                            setPaymentIntentSecret(null);
                          }
                        }}
                        className={`flex flex-col items-center gap-1.5 rounded-lg border px-3 py-3 text-xs font-bold transition-colors ${
                          active
                            ? 'border-[#ff4d36] bg-[#fff4f2] text-[#06143d]'
                            : 'border-[#d6dee8] bg-white text-[#5c6f84] hover:border-[#b5c2d1] hover:text-[#0f2342]'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 ${
                            active ? 'text-[#ff4d36]' : 'text-[#7d8da0]'
                          }`}
                        />
                        <span>{method}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mandatory legal consent checkbox */}
              <div className="rounded-lg border border-[#e6ecf2] bg-[#f8fafc] p-3">
                <LegalConsentCheckbox
                  checked={acceptedLegal}
                  onChange={(checked) => {
                    setAcceptedLegal(checked);
                    if (checked) setFormError(null);
                  }}
                  onOpenDocument={setLegalDialogId}
                  prefix="He leído y acepto las"
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {formError}
                </div>
              )}

              {selectedMethod === 'Tarjeta' && stripeConfigured ? (
                <div className="space-y-3 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3.5 py-3 text-xs leading-relaxed text-[#1e3a8a]">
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
                            setFormError(null);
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
                            setFormError(null);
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
                      <p>
                        Introduce tu tarjeta aquí mismo sin salir de RastreaPisos
                        mediante <strong>Stripe Elements</strong>.
                      </p>
                      {paymentIntentSecret ? (
                        <StripeCardElements
                          publishableKey={stripePublishableKey}
                          clientSecret={paymentIntentSecret}
                          amountEur={invoice.amount}
                          billingName={displayName.trim()}
                          billingEmail={profile.email || undefined}
                          onError={(msg) => setFormError(msg || null)}
                          onSuccess={() => {
                            onConfirmPay(invoice.id, 'Tarjeta', {
                              displayName: displayName.trim(),
                              phone: phone.trim(),
                              taxId: taxId.trim().toUpperCase(),
                              billingAddress: billingAddress.trim(),
                            });
                          }}
                        />
                      ) : (
                        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1e3a8a]">
                          <Lock className="h-3.5 w-3.5" />
                          <span>
                            Pulsa el botón inferior para cargar el formulario de
                            tarjeta en esta misma ventana.
                          </span>
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      <p>
                        Al pulsar el botón, se generará un enlace seguro hacia
                        Stripe Checkout para abonar la factura. El botón
                        aparecerá también arriba junto a «Elige un método de
                        pago».
                        {!stripeElementsReady && (
                          <span className="mt-1 block text-[11px] text-[#334155]">
                            Para activar el formulario incrustado, añade{' '}
                            <span className="font-mono">
                              STRIPE_PUBLISHABLE_KEY
                            </span>{' '}
                            (<span className="font-mono">pk_live_...</span>) en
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
              ) : (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
                  Pago simulado en entorno de pruebas: no se realizará ningún
                  cargo bancario real. Al confirmar, la factura se marcará como
                  abonada y quedará guardada en tu historial con el logo de
                  RastreaPisos.
                </div>
              )}

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isCreatingStripe || preparingElements}
                  className="h-10 rounded-lg border border-[#cfd6df] bg-white px-4 text-sm font-semibold text-[#0f2342] hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isCreatingStripe || preparingElements}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0b7a4b] px-5 text-sm font-bold text-white hover:bg-[#09643d] disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {isCreatingStripe || preparingElements
                      ? 'Conectando con Stripe...'
                      : selectedMethod === 'Tarjeta' && stripeConfigured
                      ? stripeElementsReady && cardMode === 'elements'
                        ? paymentIntentSecret
                          ? 'Recargar tarjeta'
                          : `Preparar tarjeta (${invoice.amount.toFixed(2)} €)`
                        : `Continuar con Stripe (${invoice.amount.toFixed(2)} €)`
                      : `Confirmar pago (${invoice.amount.toFixed(2)} €)`}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <LegalDialog
        documentId={legalDialogId}
        onClose={() => setLegalDialogId(null)}
      />
    </>
  );
}
