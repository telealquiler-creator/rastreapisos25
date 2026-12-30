import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Info,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  GapCheckStatus,
  SolvencyDeclarationInput,
  SolvencyEvaluation,
  buildTenantGapComparison,
  formatSeniorityLabel,
} from '../lib/solvencyCertificate';

interface TenantGapComparatorProps {
  input: SolvencyDeclarationInput;
  evaluation: SolvencyEvaluation;
  onLoadSample?: () => void;
}

const STATUS_BADGE: Record<
  GapCheckStatus,
  { label: string; className: string; barColor: string }
> = {
  cumple: {
    label: 'Cumple referencia',
    className: 'bg-[#ecfdf5] text-[#065f46] border-[#a7f3d0]',
    barColor: 'bg-[#0b7a4b]',
  },
  ajustado: {
    label: 'En el límite',
    className: 'bg-[#fffbeb] text-[#92400e] border-[#fde68a]',
    barColor: 'bg-[#d97706]',
  },
  pendiente: {
    label: 'Por debajo',
    className: 'bg-[#fff1f2] text-[#9f1239] border-[#fecdd3]',
    barColor: 'bg-[#e11d48]',
  },
};

export function TenantGapComparator({
  input,
  evaluation,
  onLoadSample,
}: TenantGapComparatorProps) {
  const [easyGuideOpen, setEasyGuideOpen] = useState(false);

  const comparison = useMemo(
    () => buildTenantGapComparison(input, evaluation),
    [input, evaluation]
  );

  const incomeMeta = STATUS_BADGE[comparison.incomeStatus];
  const contractMeta = STATUS_BADGE[comparison.contractStatus];
  const seniorityMeta = STATUS_BADGE[comparison.seniorityStatus];
  const seniorityPct = Math.min(
    100,
    Math.round(
      (comparison.seniorityMonths / comparison.targetSeniorityMonths) * 100
    )
  );

  return (
    <section
      data-testid="tenant-gap-comparator"
      className="space-y-4 rounded-2xl border border-[#dce3ec] bg-white p-5 print:hidden sm:p-6"
    >
      {/* Header row + plain-language toggle button */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-[#0073b7] uppercase">
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            Comparador educativo · Sin formato de nómina ni contrato
          </p>
          <h2 className="mt-1 font-display text-lg font-extrabold text-[#06143d]">
            Tu situación vs. requisitos típicos del propietario
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#475569]">
            Calculado para una renta{' '}
            {comparison.hasCustomRent ? 'objetivo' : 'de ejemplo'} de{' '}
            <strong className="font-mono tabular-nums">
              {comparison.referenceRent.toLocaleString('es-ES')} €/mes
            </strong>
            . Te muestra de forma transparente cuánto suele exigirse y qué{' '}
            <strong>alternativas legales</strong> existen si aún no llegas.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="easy-guide-toggle-btn"
            aria-expanded={easyGuideOpen}
            aria-controls="easy-guide-content"
            onClick={() => setEasyGuideOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3 py-2 text-xs font-extrabold text-[#1e40af] transition-colors hover:bg-[#dbeafe]"
          >
            <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Explicación fácil para inquilinos</span>
            {easyGuideOpen ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          {comparison.currentIncome === 0 && onLoadSample && (
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-3 py-2 text-xs font-bold text-[#92400e] transition-colors hover:bg-[#fef3c7]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Probar con ejemplo</span>
            </button>
          )}
        </div>
      </div>

      {/* Collapsible 4-line easy explanation */}
      {easyGuideOpen && (
        <div
          id="easy-guide-content"
          data-testid="easy-guide-content"
          className="rounded-xl border border-[#bfdbfe] bg-[#f8fbff] p-4"
        >
          <p className="text-xs font-extrabold text-[#06143d]">
            En 4 puntos sencillos, ¿qué mira un propietario o una aseguradora?
          </p>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#334155]">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0073b7]" aria-hidden="true" />
              <span>
                <strong>Regla del 30–35 % (o ×3):</strong> el alquiler no debería superar
                un tercio de tus ingresos netos mensuales (si el piso cuesta 1.000 €, suelen buscar ~2.860–3.000 €/mes entre los titulares).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0073b7]" aria-hidden="true" />
              <span>
                <strong>Contrato y antigüedad:</strong> prefieren contrato indefinido, funcionario o autónomo consolidado con al menos <strong>12 meses</strong> de antigüedad o vida laboral estable.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0073b7]" aria-hidden="true" />
              <span>
                <strong>Si no llegas tú solo:</strong> la vía legal es sumar un <strong>co-titular</strong>, un <strong>avalista con nómina o propiedad</strong>, o pactar garantía adicional legal (máx. 2 meses en LAU).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b45309]" aria-hidden="true" />
              <span>
                <strong>Importante:</strong> este comparador es solo orientativo. Usa siempre tus documentos reales; nunca modifiques una nómina ni un contrato.
              </span>
            </li>
          </ul>
        </div>
      )}

      {/* 3 side-by-side comparison cards */}
      <div className="grid gap-3 md:grid-cols-3">
        {/* Income ×3 */}
        <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold text-[#06143d]">
              Ingresos mensuales (×3)
            </h3>
            <span
              className={`rounded border px-1.5 py-0.5 text-[10px] font-extrabold ${incomeMeta.className}`}
            >
              {incomeMeta.label}
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between font-mono text-sm tabular-nums">
            <span className="font-extrabold text-[#06143d]">
              {comparison.currentIncome.toLocaleString('es-ES')} €
            </span>
            <span className="text-[11px] font-semibold text-[#64748b]">
              objetivo: {comparison.targetIncome3x.toLocaleString('es-ES')} €
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#e2e8f0]">
            <div
              className={`h-full rounded-full transition-all ${incomeMeta.barColor}`}
              style={{ width: `${comparison.incomeCoveragePct}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] leading-snug text-[#475569]">
            {comparison.incomeGap3x > 0 ? (
              <>
                Te faltan{' '}
                <strong className="font-mono text-[#9f1239] tabular-nums">
                  {comparison.incomeGap3x.toLocaleString('es-ES')} €/mes
                </strong>{' '}
                para llegar a ×3 (límite 35 %:{' '}
                <span className="font-mono tabular-nums">
                  {comparison.targetIncome35Pct.toLocaleString('es-ES')} €
                </span>
                ).
              </>
            ) : (
              'Tus ingresos netos medios alcanzan la referencia habitual de 3 veces la renta.'
            )}
          </p>
        </div>

        {/* Contract type */}
        <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold text-[#06143d]">
              Tipo de contrato
            </h3>
            <span
              className={`rounded border px-1.5 py-0.5 text-[10px] font-extrabold ${contractMeta.className}`}
            >
              {contractMeta.label}
            </span>
          </div>
          <p className="mt-2.5 text-sm font-extrabold text-[#06143d]">
            {evaluation.employmentLabel}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-[#64748b]">
            Referencia típica: indefinido, funcionario o pensionista.
          </p>
          <p className="mt-2 text-[11px] leading-snug text-[#475569]">
            {comparison.contractMessage}
          </p>
        </div>

        {/* Seniority */}
        <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold text-[#06143d]">
              Antigüedad laboral
            </h3>
            <span
              className={`rounded border px-1.5 py-0.5 text-[10px] font-extrabold ${seniorityMeta.className}`}
            >
              {seniorityMeta.label}
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between text-sm">
            <span className="font-extrabold text-[#06143d]">
              {input.employmentType === 'sin_trabajo'
                ? '0 meses'
                : formatSeniorityLabel(comparison.seniorityMonths)}
            </span>
            <span className="text-[11px] font-semibold text-[#64748b]">
              habitual: ≥ 12 meses
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#e2e8f0]">
            <div
              className={`h-full rounded-full transition-all ${seniorityMeta.barColor}`}
              style={{
                width: `${input.employmentType === 'sin_trabajo' ? 0 : seniorityPct}%`,
              }}
            />
          </div>
          <p className="mt-2 text-[11px] leading-snug text-[#475569]">
            {comparison.seniorityStatus === 'cumple'
              ? 'Superas la antigüedad mínima habitual para seguros de impago.'
              : 'Si llevas menos de 1 año, la vida laboral acumulada y un avalista ayudan mucho.'}
          </p>
        </div>
      </div>

      {/* Legal alternatives footer */}
      <div className="flex flex-col gap-2 rounded-xl border border-[#d6e0ec] bg-[#fcfdff] p-3.5 sm:flex-row sm:items-start sm:gap-3">
        {comparison.incomeStatus === 'cumple' &&
        comparison.contractStatus === 'cumple' ? (
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-[#0b7a4b]"
            aria-hidden="true"
          />
        ) : (
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#0073b7]"
            aria-hidden="true"
          />
        )}
        <div className="space-y-1">
          <p className="text-xs font-extrabold text-[#06143d]">
            Vías legales recomendadas según tu perfil
            {comparison.guarantorCount > 0 && (
              <span className="ml-1.5 font-semibold text-[#0b7a4b]">
                · Ya indicaste {comparison.guarantorCount}{' '}
                {comparison.guarantorCount === 1 ? 'avalista' : 'avalistas'}
              </span>
            )}
          </p>
          <ul className="list-disc space-y-0.5 pl-4 text-xs leading-relaxed text-[#334155]">
            {comparison.legalAlternatives.map((alt, idx) => (
              <li key={idx}>{alt}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
