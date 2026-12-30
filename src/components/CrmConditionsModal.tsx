import { FormEvent, useEffect, useState } from 'react';
import { Check, Copy, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import {
  CommissionConditions,
  CrmBillingMode,
  CrmUserRecord,
  USER_ROLE_LABELS,
} from '../types';
import {
  BILLING_MODE_LABELS,
  clampPct,
  formatEurCrm,
  getAdminPct,
  isValidConditionsSplit,
} from '../lib/crm';

interface CrmConditionsModalProps {
  open: boolean;
  mode: 'global' | 'user';
  targetUser?: CrmUserRecord | null;
  globalConditions: CommissionConditions;
  actorEmail: string;
  onClose: () => void;
  onSaveGlobal: (
    next: CommissionConditions,
    resetAllCustomOverrides: boolean
  ) => void;
  onSaveUser: (
    userId: string,
    next: CommissionConditions | null
  ) => void;
}

export function CrmConditionsModal({
  open,
  mode,
  targetUser,
  globalConditions,
  actorEmail,
  onClose,
  onSaveGlobal,
  onSaveUser,
}: CrmConditionsModalProps) {
  const isUserMode = mode === 'user' && Boolean(targetUser);
  const [useCustom, setUseCustom] = useState(true);
  const [servicePrice, setServicePrice] = useState('100');
  const [billingMode, setBillingMode] = useState<CrmBillingMode>('pago_unico');
  const [distributorPct, setDistributorPct] = useState('10');
  const [houseHunterPct, setHouseHunterPct] = useState('0');
  const [affiliatePct, setAffiliatePct] = useState('40');
  const [payoutDelayDays, setPayoutDelayDays] = useState('7');
  const [minPayoutEur, setMinPayoutEur] = useState('20');
  const [notes, setNotes] = useState('');
  const [resetAllOverrides, setResetAllOverrides] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setCopiedSummary(false);
    setResetAllOverrides(false);

    if (isUserMode && targetUser) {
      const hasCustom = Boolean(targetUser.customConditions);
      setUseCustom(hasCustom);
      const source = targetUser.customConditions || globalConditions;
      setServicePrice(String(source.servicePrice));
      setBillingMode(source.billingMode);
      setDistributorPct(String(source.distributorPct));
      setHouseHunterPct(String(source.houseHunterPct));
      setAffiliatePct(String(source.affiliatePct));
      setPayoutDelayDays(String(source.payoutDelayDays));
      setMinPayoutEur(String(source.minPayoutEur));
      setNotes(source.notes || '');
    } else {
      setUseCustom(true);
      setServicePrice(String(globalConditions.servicePrice));
      setBillingMode(globalConditions.billingMode);
      setDistributorPct(String(globalConditions.distributorPct));
      setHouseHunterPct(String(globalConditions.houseHunterPct));
      setAffiliatePct(String(globalConditions.affiliatePct));
      setPayoutDelayDays(String(globalConditions.payoutDelayDays));
      setMinPayoutEur(String(globalConditions.minPayoutEur));
      setNotes(globalConditions.notes || '');
    }
  }, [open, isUserMode, targetUser, globalConditions]);

  if (!open) return null;

  const numPrice = Math.max(0, Number(servicePrice.replace(',', '.')) || 0);
  const numDist = clampPct(Number(distributorPct.replace(',', '.')) || 0);
  const numHH = 0;
  const numAff = clampPct(Number(affiliatePct.replace(',', '.')) || 0);
  const sumPartners = Number((numDist + numAff).toFixed(2));
  const adminPct = getAdminPct({
    distributorPct: numDist,
    houseHunterPct: 0,
    affiliatePct: numAff,
  });
  const splitValid = isValidConditionsSplit({
    distributorPct: numDist,
    houseHunterPct: 0,
    affiliatePct: numAff,
  });

  const distEur = Number(((numPrice * numDist) / 100).toFixed(2));
  const hhEur = Number(((numPrice * numHH) / 100).toFixed(2));
  const affEur = Number(((numPrice * numAff) / 100).toFixed(2));
  const adminEur = Number(
    Math.max(0, numPrice - distEur - hhEur - affEur).toFixed(2)
  );

  const handleCopySummary = () => {
    const scopeLabel =
      isUserMode && targetUser
        ? `Acuerdo personalizado para ${targetUser.displayName} (${USER_ROLE_LABELS[targetUser.role]})`
        : 'Condiciones globales de la red RastreaPisos';
    const lines = [
      scopeLabel,
      `• Precio del servicio: ${formatEurCrm(numPrice)} (${BILLING_MODE_LABELS[billingMode]})`,
      `• Distribuidor: ${numDist}% (${formatEurCrm(distEur)})`,
      `• Afiliado: ${numAff}% (${formatEurCrm(affEur)})`,
      `• Central / Admin (resto): ${adminPct}% (${formatEurCrm(adminEur)})`,
      `• Liquidación: a los ${Math.max(0, Math.round(Number(payoutDelayDays) || 0))} días · mínimo ${formatEurCrm(Math.max(0, Number(minPayoutEur.replace(',', '.')) || 0))}`,
      ...(notes.trim() ? [`• Notas: ${notes.trim()}`] : []),
    ];
    void navigator.clipboard?.writeText(lines.join('\n')).then(() => {
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2000);
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (isUserMode && targetUser && !useCustom) {
      onSaveUser(targetUser.uid, null);
      onClose();
      return;
    }

    if (!splitValid) {
      setError(
        `La suma de comisiones (${sumPartners}%) supera el 100%. Reduce alguno de los porcentajes.`
      );
      return;
    }

    const next: CommissionConditions = {
      servicePrice: numPrice,
      billingMode,
      distributorPct: numDist,
      houseHunterPct: 0,
      affiliatePct: numAff,
      payoutDelayDays: Math.max(0, Math.min(365, Math.round(Number(payoutDelayDays) || 0))),
      minPayoutEur: Math.max(0, Math.min(10000, Number(minPayoutEur.replace(',', '.')) || 0)),
      notes: notes.trim().slice(0, 500),
      updatedAt: new Date().toISOString(),
      updatedBy: actorEmail,
    };

    if (isUserMode && targetUser) {
      onSaveUser(targetUser.uid, next);
    } else {
      onSaveGlobal(next, resetAllOverrides);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06143d]/55 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Configurar condiciones comerciales"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#d6dee8] bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#e2e8f0] px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[#06143d]">
              <SlidersHorizontal className="h-4 w-4 text-[#ff4d36]" />
              <h2 className="text-lg font-extrabold tracking-tight">
                {isUserMode && targetUser
                  ? `Condiciones de ${targetUser.displayName}`
                  : 'Condiciones globales de la red'}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#64748b]">
              {isUserMode && targetUser
                ? `${USER_ROLE_LABELS[targetUser.role]} · ${targetUser.email} · Solo afecta a este usuario`
                : 'Se aplican por defecto a todos los usuarios sin excepción personalizada.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="rounded-lg p-1.5 text-[#64748b] transition-colors hover:bg-[#f4f6f9] hover:text-[#06143d]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5">
          {isUserMode && targetUser && (
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setUseCustom(false)}
                className={`rounded-lg border px-4 py-3 text-left transition-colors ${
                  !useCustom
                    ? 'border-[#06143d] bg-[#f4f6f9] text-[#06143d]'
                    : 'border-[#e2e8f0] bg-white text-[#64748b] hover:border-[#cbd5e1]'
                }`}
              >
                <p className="text-xs font-extrabold">Usar condiciones globales</p>
                <p className="mt-0.5 text-[11px] tabular-nums">
                  {formatEurCrm(globalConditions.servicePrice)} · Dist.{' '}
                  {globalConditions.distributorPct}% · Afil.{' '}
                  {globalConditions.affiliatePct}%
                </p>
              </button>
              <button
                type="button"
                onClick={() => setUseCustom(true)}
                className={`rounded-lg border px-4 py-3 text-left transition-colors ${
                  useCustom
                    ? 'border-[#ff4d36] bg-[#fff5f3] text-[#06143d]'
                    : 'border-[#e2e8f0] bg-white text-[#64748b] hover:border-[#cbd5e1]'
                }`}
              >
                <p className="text-xs font-extrabold">
                  Personalizar solo para este usuario
                </p>
                <p className="mt-0.5 text-[11px]">
                  Tiene prioridad sobre el acuerdo global.
                </p>
              </button>
            </div>
          )}

          {(!isUserMode || useCustom) && (
            <>
              {/* Precio y modalidad */}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-bold text-[#06143d]">
                    Precio del servicio (€)
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="100000"
                    step="0.01"
                    value={servicePrice}
                    onChange={(e) => setServicePrice(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#d6dee8] px-3 py-2 text-sm font-semibold text-[#06143d] tabular-nums focus:border-[#06143d] focus:outline-none"
                    required
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-bold text-[#06143d]">
                    Modalidad de cobro
                  </span>
                  <select
                    value={billingMode}
                    onChange={(e) =>
                      setBillingMode(e.target.value as CrmBillingMode)
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#d6dee8] bg-white px-3 py-2 text-sm font-semibold text-[#06143d] focus:border-[#06143d] focus:outline-none"
                  >
                    <option value="pago_unico">Pago único</option>
                    <option value="mensual">Mensual</option>
                    <option value="anual">Anual</option>
                  </select>
                </label>
              </div>

              {/* Porcentajes */}
              <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold text-[#06143d]">
                    Reparto de comisiones sobre cada venta
                  </h3>
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      splitValid ? 'text-[#0b7a4b]' : 'text-[#dc2626]'
                    }`}
                  >
                    Total socios: {sumPartners}% · Resto Admin: {adminPct}%
                  </span>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <label className="block">
                    <span className="text-[11px] font-bold text-[#334155]">
                      Distribuidor (%)
                    </span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={distributorPct}
                      onChange={(e) => setDistributorPct(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-2 text-sm font-bold text-[#06143d] tabular-nums focus:border-[#06143d] focus:outline-none"
                    />
                    <span className="mt-1 block text-[11px] font-semibold text-[#1d4ed8] tabular-nums">
                      {formatEurCrm(distEur)}
                    </span>
                  </label>

                  <label className="block">
                    <span className="text-[11px] font-bold text-[#334155]">
                      Afiliado (%)
                    </span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={affiliatePct}
                      onChange={(e) => setAffiliatePct(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-2 text-sm font-bold text-[#06143d] tabular-nums focus:border-[#06143d] focus:outline-none"
                    />
                    <span className="mt-1 block text-[11px] font-semibold text-[#0b7a4b] tabular-nums">
                      {formatEurCrm(affEur)}
                    </span>
                  </label>

                  <div className="rounded-lg border border-[#cbd5e1] bg-[#06143d] px-2.5 py-2 text-white">
                    <span className="block text-[11px] font-semibold text-white/75">
                      Central / Admin
                    </span>
                    <span className="mt-1 block text-base font-extrabold tabular-nums">
                      {adminPct}%
                    </span>
                    <span className="block text-[11px] font-semibold text-[#ffd1ca] tabular-nums">
                      {formatEurCrm(adminEur)}
                    </span>
                  </div>
                </div>

                {/* Live visual proportional bar */}
                <div className="mt-3.5">
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#e2e8f0]">
                    {numDist > 0 && (
                      <div
                        className="bg-[#1d4ed8] transition-all duration-150"
                        style={{ width: `${Math.min(100, numDist)}%` }}
                        title={`Distribuidor: ${numDist}%`}
                      />
                    )}
                    {numAff > 0 && (
                      <div
                        className="bg-[#0b7a4b] transition-all duration-150"
                        style={{ width: `${Math.min(100, numAff)}%` }}
                        title={`Afiliado: ${numAff}%`}
                      />
                    )}
                    {adminPct > 0 && (
                      <div
                        className="bg-[#06143d] transition-all duration-150"
                        style={{ width: `${Math.min(100, adminPct)}%` }}
                        title={`Central / Admin: ${adminPct}%`}
                      />
                    )}
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-[#475569]">
                    Ejemplo real: si un cliente paga{' '}
                    <strong className="text-[#06143d] tabular-nums">
                      {formatEurCrm(numPrice)}
                    </strong>{' '}
                    ({BILLING_MODE_LABELS[billingMode].toLowerCase()}), su{' '}
                    <strong>Afiliado</strong> se lleva{' '}
                    <strong className="text-[#0b7a4b] tabular-nums">
                      {formatEurCrm(affEur)}
                    </strong>
                    , su <strong>Distribuidor</strong>{' '}
                    <strong className="text-[#1d4ed8] tabular-nums">
                      {formatEurCrm(distEur)}
                    </strong>{' '}
                    y tú (<strong>Admin</strong>) el resto:{' '}
                    <strong className="text-[#06143d] tabular-nums">
                      {formatEurCrm(adminEur)}
                    </strong>
                    .
                  </p>
                </div>
              </div>

              {/* Liquidación y notas */}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-bold text-[#06143d]">
                    Plazo de liquidación (días)
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="365"
                    value={payoutDelayDays}
                    onChange={(e) => setPayoutDelayDays(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#d6dee8] px-3 py-2 text-sm text-[#06143d] tabular-nums focus:border-[#06143d] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-bold text-[#06143d]">
                    Importe mínimo de pago (€)
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="10000"
                    step="0.01"
                    value={minPayoutEur}
                    onChange={(e) => setMinPayoutEur(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#d6dee8] px-3 py-2 text-sm text-[#06143d] tabular-nums focus:border-[#06143d] focus:outline-none"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-bold text-[#06143d]">
                  Notas o cláusulas del acuerdo
                </span>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej.: Comisión especial de lanzamiento durante los 3 primeros meses..."
                  className="mt-1.5 w-full rounded-lg border border-[#d6dee8] px-3 py-2 text-sm text-[#06143d] focus:border-[#06143d] focus:outline-none"
                />
              </label>

              {!isUserMode && (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#e2e8f0] bg-[#fffbeb] px-3.5 py-2.5 text-xs text-[#78350f]">
                  <input
                    type="checkbox"
                    checked={resetAllOverrides}
                    onChange={(e) => setResetAllOverrides(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#ff4d36]"
                  />
                  <span>
                    <strong>Restablecer también excepciones individuales</strong>{' '}
                    y aplicar exactamente estas condiciones a todos los usuarios
                    (si lo dejas sin marcar, se conservan los acuerdos
                    personalizados ya guardados).
                  </span>
                </label>
              )}
            </>
          )}

          {error && (
            <p className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs font-semibold text-[#b91c1c]">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#d6dee8] bg-white px-3 text-xs font-bold text-[#06143d] transition-colors hover:bg-[#f4f6f9]"
              >
                {copiedSummary ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#0b7a4b]" />
                    <span>Resumen copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copiar acuerdo</span>
                  </>
                )}
              </button>

              {isUserMode && targetUser?.customConditions && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveUser(targetUser.uid, null);
                    onClose();
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e2e8f0] bg-white px-3 text-xs font-semibold text-[#64748b] transition-colors hover:border-[#cbd5e1] hover:text-[#06143d]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Volver a global</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-lg border border-[#d6dee8] bg-white px-4 text-xs font-bold text-[#475569] transition-colors hover:bg-[#f4f6f9]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="h-9 rounded-lg bg-[#ff4d36] px-5 text-xs font-extrabold text-white transition-colors hover:bg-[#e63e28]"
              >
                {isUserMode
                  ? useCustom
                    ? 'Guardar solo para este usuario'
                    : 'Aplicar condiciones globales'
                  : 'Aplicar a todos'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
