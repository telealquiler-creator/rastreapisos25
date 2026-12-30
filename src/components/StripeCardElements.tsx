import { useMemo, useState } from 'react';
import {
  CardElement,
  Elements,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { Loader2, Lock } from 'lucide-react';
import { formatEur } from '../lib/store';

const stripeInstanceCache = new Map<string, Promise<Stripe | null>>();

function getCachedStripePromise(publishableKey: string): Promise<Stripe | null> {
  const existing = stripeInstanceCache.get(publishableKey);
  if (existing) return existing;
  const promise = loadStripe(publishableKey);
  stripeInstanceCache.set(publishableKey, promise);
  return promise;
}

interface InnerStripeCardFormProps {
  clientSecret: string;
  amountEur: number;
  billingName: string;
  billingEmail?: string;
  submitLabel?: string;
  onSuccess: (paymentIntentId: string) => void;
  onError: (message: string) => void;
  disabled?: boolean;
}

function InnerStripeCardForm({
  clientSecret,
  amountEur,
  billingName,
  billingEmail,
  submitLabel,
  onSuccess,
  onError,
  disabled = false,
}: InnerStripeCardFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [cardComplete, setCardComplete] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (!stripe || !elements) {
      onError('La pasarela de tarjeta aún se está cargando. Espera un segundo.');
      return;
    }
    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      onError('No se encontró el campo seguro de tarjeta.');
      return;
    }
    setCardError(null);
    onError('');
    setProcessing(true);
    try {
      const result = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
          billing_details: {
            name: billingName || undefined,
            email: billingEmail || undefined,
          },
        },
      });
      if (result.error) {
        const msg =
          result.error.message ||
          'Stripe no pudo confirmar el pago con esta tarjeta.';
        setCardError(msg);
        onError(msg);
        return;
      }
      if (result.paymentIntent?.status === 'succeeded') {
        onSuccess(result.paymentIntent.id);
      } else {
        const msg = `El pago quedó en estado "${result.paymentIntent?.status || 'desconocido'}".`;
        setCardError(msg);
        onError(msg);
      }
    } catch {
      const msg = 'No se pudo completar el pago con tarjeta. Inténtalo de nuevo.';
      setCardError(msg);
      onError(msg);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-[#cbd5e1] bg-white px-3.5 py-3 shadow-xs focus-within:border-[#635bff] focus-within:ring-2 focus-within:ring-[#635bff]/20">
        <CardElement
          options={{
            hidePostalCode: true,
            style: {
              base: {
                fontSize: '15px',
                color: '#0f2342',
                fontFamily: 'system-ui, -apple-system, sans-serif',
                '::placeholder': {
                  color: '#94a3b8',
                },
              },
              invalid: {
                color: '#b91c1c',
              },
            },
          }}
          onChange={(event) => {
            setCardComplete(event.complete);
            setCardError(event.error ? event.error.message : null);
          }}
        />
      </div>

      {cardError && (
        <p className="text-xs font-semibold text-[#b91c1c]">{cardError}</p>
      )}

      <button
        type="button"
        disabled={disabled || processing || !stripe || !cardComplete}
        onClick={() => void handleConfirm()}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#635bff] px-4 text-sm font-bold text-white transition-colors hover:bg-[#4f46e5] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {processing ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Confirmando pago seguro...</span>
          </>
        ) : (
          <>
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>{submitLabel || `Pagar ${formatEur(amountEur)} aquí mismo`}</span>
          </>
        )}
      </button>
    </div>
  );
}

interface StripeCardElementsProps {
  publishableKey: string;
  clientSecret: string;
  amountEur: number;
  billingName: string;
  billingEmail?: string;
  submitLabel?: string;
  onSuccess: (paymentIntentId: string) => void;
  onError: (message: string) => void;
  disabled?: boolean;
}

export function StripeCardElements({
  publishableKey,
  clientSecret,
  amountEur,
  billingName,
  billingEmail,
  submitLabel,
  onSuccess,
  onError,
  disabled = false,
}: StripeCardElementsProps) {
  const stripePromise = useMemo(
    () => (publishableKey ? getCachedStripePromise(publishableKey) : null),
    [publishableKey]
  );

  if (!stripePromise || !clientSecret) return null;

  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret,
        locale: 'es',
      }}
    >
      <InnerStripeCardForm
        clientSecret={clientSecret}
        amountEur={amountEur}
        billingName={billingName}
        billingEmail={billingEmail}
        submitLabel={submitLabel}
        onSuccess={onSuccess}
        onError={onError}
        disabled={disabled}
      />
    </Elements>
  );
}
