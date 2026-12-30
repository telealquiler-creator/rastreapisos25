import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  Printer,
  RotateCcw,
  ShieldAlert,
  ShoppingCart,
  Sparkles,
} from 'lucide-react';
import {
  SOLVENCY_EMPLOYMENT_OPTIONS,
  SOLVENCY_GRADE_SCALE,
  SolvencyDeclarationInput,
  SolvencyEmploymentType,
  buildSolvencyWhatsAppSummary,
  createEmptySolvencyInput,
  createSampleSolvencyInput,
  evaluateSolvencyDeclaration,
  formatSeniorityLabel,
} from '../lib/solvencyCertificate';
import { STORE_PRODUCTS, formatEur } from '../lib/store';
import {
  SolvencyProfileData,
  loadSolvencyProfileFromStorage,
  saveSolvencyProfileToStorage,
} from '../lib/solvencyProfile';
import { SolvencyProfilePanel } from './SolvencyProfilePanel';
import { TenantGapComparator } from './TenantGapComparator';

interface SolvencyCertificateViewProps {
  initialName?: string;
  initialEmail?: string;
  initialPhone?: string;
  onBackToStore: () => void;
  onAddProductToCart?: () => void;
  inCart?: boolean;
}

function formatDateEs(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate || '');
  if (!m) return isoDate || '—';
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function SolvencyCertificateView({
  initialName = '',
  initialEmail = '',
  initialPhone = '',
  onBackToStore,
  onAddProductToCart,
  inCart = false,
}: SolvencyCertificateViewProps) {
  const [profileState, setProfileState] = useState<SolvencyProfileData>(() =>
    loadSolvencyProfileFromStorage()
  );
  const [form, setForm] = useState<SolvencyDeclarationInput>(() => ({
    ...createEmptySolvencyInput(),
    fullName: initialName,
    email: initialEmail,
    phone: initialPhone,
  }));
  const [copied, setCopied] = useState(false);
  const [insurerConsent, setInsurerConsent] = useState(false);
  const [insurerStatus, setInsurerStatus] = useState<
    'sin_solicitar' | 'en_estudio' | 'aprobado' | 'requiere_aval'
  >('sin_solicitar');
  const [insurerApprovedRent, setInsurerApprovedRent] = useState<number>(0);
  const [insurerName, setInsurerName] = useState('');
  const [insurerCopied, setInsurerCopied] = useState(false);

  const evaluation = useMemo(() => evaluateSolvencyDeclaration(form), [form]);

  const syncedProfile = useMemo<SolvencyProfileData>(
    () => ({
      ...profileState,
      monthlyIncomeEur:
        evaluation.averageMonthlyIncome > 0
          ? evaluation.averageMonthlyIncome
          : profileState.monthlyIncomeEur,
      employmentType:
        evaluation.averageMonthlyIncome > 0 || form.advanceMonths > 0
          ? form.employmentType
          : profileState.employmentType,
      seniorityMonths:
        evaluation.averageMonthlyIncome > 0 || form.advanceMonths > 0
          ? form.seniorityMonths
          : profileState.seniorityMonths,
      certificateGrade:
        evaluation.averageMonthlyIncome > 0 || form.advanceMonths > 0
          ? evaluation.grade.grade
          : profileState.certificateGrade,
      certificateScore:
        evaluation.averageMonthlyIncome > 0 || form.advanceMonths > 0
          ? evaluation.score
          : profileState.certificateScore,
      certificateRefCode: evaluation.referenceCode,
    }),
    [profileState, evaluation, form.employmentType, form.seniorityMonths, form.advanceMonths]
  );

  const handleProfileChange = (next: SolvencyProfileData) => {
    setProfileState(next);
    saveSolvencyProfileToStorage(next);
    setForm((prev) => ({
      ...prev,
      employmentType: next.employmentType,
      seniorityMonths: next.seniorityMonths,
      incomeMonth1:
        next.monthlyIncomeEur > 0 && prev.incomeMonth1 === 0
          ? next.monthlyIncomeEur
          : prev.incomeMonth1,
      incomeMonth2:
        next.monthlyIncomeEur > 0 && prev.incomeMonth2 === 0
          ? next.monthlyIncomeEur
          : prev.incomeMonth2,
      incomeMonth3:
        next.monthlyIncomeEur > 0 && prev.incomeMonth3 === 0
          ? next.monthlyIncomeEur
          : prev.incomeMonth3,
    }));
  };

  const syncProfileFromForm = (nextForm: SolvencyDeclarationInput) => {
    const nextEval = evaluateSolvencyDeclaration(nextForm);
    setProfileState((prev) => {
      const updated: SolvencyProfileData = {
        ...prev,
        monthlyIncomeEur:
          nextEval.averageMonthlyIncome > 0
            ? nextEval.averageMonthlyIncome
            : prev.monthlyIncomeEur,
        employmentType: nextForm.employmentType,
        seniorityMonths: nextForm.seniorityMonths,
        certificateGrade:
          nextEval.averageMonthlyIncome > 0 || nextForm.advanceMonths > 0
            ? nextEval.grade.grade
            : undefined,
        certificateScore:
          nextEval.averageMonthlyIncome > 0 || nextForm.advanceMonths > 0
            ? nextEval.score
            : undefined,
        certificateRefCode: nextEval.referenceCode,
        updatedAt: new Date().toISOString(),
      };
      saveSolvencyProfileToStorage(updated);
      return updated;
    });
  };

  const updateField = <K extends keyof SolvencyDeclarationInput>(
    key: K,
    value: SolvencyDeclarationInput[K]
  ) => {
    const next = { ...form, [key]: value };
    setForm(next);
    syncProfileFromForm(next);
  };

  const handleCopyWhatsApp = async () => {
    const summary = buildSolvencyWhatsAppSummary(form, evaluation);
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleLoadSample = () => {
    const sample = createSampleSolvencyInput();
    setForm(sample);
    syncProfileFromForm(sample);
  };

  const handleReset = () => {
    const empty = createEmptySolvencyInput();
    setForm(empty);
    syncProfileFromForm(empty);
  };

  const rentScaleSteps = useMemo(() => {
    const base = Math.max(400, Math.round(evaluation.recommendedMaxRent35 / 100) * 100 || 800);
    return [
      Math.max(250, base - 300),
      Math.max(350, base - 150),
      base,
      base + 200,
      base + 400,
      base + 650,
    ];
  }, [evaluation.recommendedMaxRent35]);

  return (
    <div className="space-y-6">
      {/* Top Action Bar (hidden when printing) */}
      <section className="rounded-2xl border border-[#dce3ec] bg-white p-5 print:hidden sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ecfdf5] text-[#0b7a4b]">
              <FileCheck2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold tracking-wide text-[#0b7a4b]">
                Producto RastreaPisos · Declaración jurada del inquilino
              </p>
              <h1 className="font-display text-xl font-extrabold tracking-tight text-[#06143d] sm:text-2xl">
                Certificado de Inquilino Solvente (escala A+ a G)
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-[#5c6f84]">
                Cumplimenta tus 3 últimas mensualidades, situación laboral opcional y
                posible pago adelantado. El documento se genera como declaración
                responsable con tus propios datos, sin consultar ficheros externos.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#cfd6df] bg-white px-3.5 text-xs font-bold text-[#0f2342] transition-colors hover:bg-[#f8fafc]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Volver a Tienda</span>
            </button>
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#bae6fd] bg-[#f0f9ff] px-3.5 text-xs font-bold text-[#0c4a6e] transition-colors hover:bg-[#e0f2fe]"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Cargar ejemplo</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#cfd6df] bg-white px-3.5 text-xs font-bold text-[#4f6278] transition-colors hover:bg-[#f8fafc]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Limpiar</span>
            </button>
          </div>
        </div>
      </section>

      {/* Solvency Profile traffic light + private certificate upload */}
      <SolvencyProfilePanel
        profile={syncedProfile}
        onProfileChange={handleProfileChange}
        compact
      />

      {/* Pre-estudio con aseguradora de impago */}
      <section
        data-testid="insurer-prestudy-panel"
        className="rounded-2xl border border-[#bae6fd] bg-[#f0f9ff] p-5 print:hidden sm:p-6"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-extrabold tracking-wide text-[#0369a1] uppercase">
              Nivel 2 · Pre-estudio con aseguradora de impago ({formatEur(STORE_PRODUCTS.preestudio_aseguradora.price)})
            </p>
            <h2 className="mt-1 font-display text-lg font-extrabold text-[#06143d]">
              ¿Quieres pasar el filtro de una aseguradora antes de visitar?
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#334155]">
              Con tu consentimiento expreso, nuestro equipo tramita por canal privado tu{' '}
              <strong>DNI/NIE, contrato y 3 últimas nóminas</strong> con aseguradora o correduría
              colaboradora. Nunca guardamos estos documentos en el navegador ni los mostramos a terceros;
              el sello <strong>«Aprobado hasta X €/mes»</strong> solo refleja la respuesta real de la aseguradora.
            </p>
          </div>
          <span
            className={`inline-flex shrink-0 items-center rounded-lg px-3 py-1.5 text-xs font-extrabold ${
              insurerStatus === 'aprobado'
                ? 'bg-[#0b7a4b] text-white'
                : insurerStatus === 'en_estudio'
                ? 'bg-[#0073b7] text-white'
                : insurerStatus === 'requiere_aval'
                ? 'bg-[#b45309] text-white'
                : 'bg-white text-[#334155] border border-[#cbd5e1]'
            }`}
          >
            {insurerStatus === 'aprobado'
              ? `Aprobado hasta ${insurerApprovedRent || 0} €/mes`
              : insurerStatus === 'en_estudio'
              ? 'En estudio'
              : insurerStatus === 'requiere_aval'
              ? 'Requiere aval o adelanto'
              : 'Sin solicitar'}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <label
              htmlFor="insurer-status-select"
              className="mb-1 block text-xs font-semibold text-[#334155]"
            >
              Estado del pre-estudio
            </label>
            <select
              id="insurer-status-select"
              value={insurerStatus}
              onChange={(e) =>
                setInsurerStatus(
                  e.target.value as 'sin_solicitar' | 'en_estudio' | 'aprobado' | 'requiere_aval'
                )
              }
              className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs font-bold text-[#0f2342] focus:border-[#0073b7] focus:outline-none"
            >
              <option value="sin_solicitar">Sin solicitar</option>
              <option value="en_estudio">En estudio con aseguradora</option>
              <option value="aprobado">Aprobado hasta X €/mes</option>
              <option value="requiere_aval">Requiere aval o adelanto</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="insurer-approved-rent"
              className="mb-1 block text-xs font-semibold text-[#334155]"
            >
              Renta máx. aprobada (€/mes)
            </label>
            <input
              id="insurer-approved-rent"
              type="number"
              min={0}
              step={25}
              value={insurerApprovedRent || ''}
              onChange={(e) =>
                setInsurerApprovedRent(Math.max(0, Number(e.target.value) || 0))
              }
              placeholder="Ej.: 850"
              className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs font-bold text-[#0f2342] tabular-nums focus:border-[#0073b7] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="insurer-name"
              className="mb-1 block text-xs font-semibold text-[#334155]"
            >
              Aseguradora / correduría (opcional)
            </label>
            <input
              id="insurer-name"
              type="text"
              value={insurerName}
              onChange={(e) => setInsurerName(e.target.value)}
              placeholder="Ej.: Aseguradora confirmada"
              className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs text-[#0f2342] focus:border-[#0073b7] focus:outline-none"
            />
          </div>
        </div>

        <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#bae6fd] bg-white p-3 text-xs text-[#0f2342]">
          <input
            type="checkbox"
            checked={insurerConsent}
            onChange={(e) => setInsurerConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[#0073b7]"
          />
          <span>
            <strong>Doy mi consentimiento expreso</strong> para que RastreaPisos gestione mi
            pre-estudio de solvencia ante la aseguradora o correduría colaboradora tras recibir
            mi documentación por canal privado.
          </span>
        </label>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-medium text-[#475569]">
            {insurerConsent
              ? 'Consentimiento marcado. Puedes solicitar la tramitación o copiar tu estado para WhatsApp.'
              : 'Marca el consentimiento expreso para solicitar el pre-estudio.'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {insurerStatus === 'aprobado' && insurerApprovedRent > 0 && (
              <button
                type="button"
                onClick={async () => {
                  const text = `Hola, he superado el pre-estudio de solvencia${
                    insurerName.trim() ? ` con ${insurerName.trim()}` : ' con aseguradora de impago'
                  } hasta *${insurerApprovedRent.toLocaleString('es-ES')} €/mes*, dentro del importe que pides. Si te parece bien, te paso los detalles en la visita.`;
                  try {
                    await navigator.clipboard.writeText(text);
                    setInsurerCopied(true);
                    window.setTimeout(() => setInsurerCopied(false), 2500);
                  } catch {
                    setInsurerCopied(false);
                  }
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0b7a4b] px-3.5 text-xs font-bold text-white hover:bg-[#09623d]"
              >
                {insurerCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mensaje copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copiar aprobación WhatsApp</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              disabled={!insurerConsent}
              onClick={() => setInsurerStatus('en_estudio')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0073b7] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#005a8f] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>Solicitar pre-estudio</span>
            </button>
          </div>
        </div>
      </section>

      {/* Educational gap comparator + plain-language guide (no payslip/contract lookalikes) */}
      <TenantGapComparator
        input={form}
        evaluation={evaluation}
        onLoadSample={handleLoadSample}
      />

      {/* Main 2-column grid: Form (left) + Live Energy-Label Certificate Preview (right) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
        {/* Form column */}
        <form
          onSubmit={(e) => e.preventDefault()}
          className="space-y-5 rounded-2xl border border-[#dce3ec] bg-white p-5 print:hidden sm:p-6 xl:col-span-5"
        >
          {/* 1. Datos personales */}
          <fieldset className="space-y-3">
            <legend className="text-sm font-extrabold text-[#06143d]">
              1. Datos del solicitante
            </legend>
            <div>
              <label
                htmlFor="solv-name"
                className="mb-1 block text-xs font-semibold text-[#4f6278]"
              >
                Nombre y apellidos *
              </label>
              <input
                id="solv-name"
                type="text"
                value={form.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                placeholder="Tu nombre completo"
                className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="solv-dni"
                  className="mb-1 block text-xs font-semibold text-[#4f6278]"
                >
                  DNI / NIE (opcional)
                </label>
                <input
                  id="solv-dni"
                  type="text"
                  value={form.documentId}
                  onChange={(e) => updateField('documentId', e.target.value)}
                  placeholder="Ej.: 12345678Z"
                  className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="solv-date"
                  className="mb-1 block text-xs font-semibold text-[#4f6278]"
                >
                  Fecha de solicitud
                </label>
                <input
                  id="solv-date"
                  type="date"
                  value={form.requestDate}
                  onChange={(e) => updateField('requestDate', e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] tabular-nums focus:border-[#0f2342] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="solv-phone"
                  className="mb-1 block text-xs font-semibold text-[#4f6278]"
                >
                  Teléfono
                </label>
                <input
                  id="solv-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="+34 600 000 000"
                  className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="solv-city"
                  className="mb-1 block text-xs font-semibold text-[#4f6278]"
                >
                  Ciudad
                </label>
                <input
                  id="solv-city"
                  type="text"
                  value={form.city}
                  onChange={(e) => updateField('city', e.target.value)}
                  placeholder="València"
                  className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="solv-address"
                className="mb-1 block text-xs font-semibold text-[#4f6278]"
              >
                Domicilio actual (opcional)
              </label>
              <input
                id="solv-address"
                type="text"
                value={form.currentAddress}
                onChange={(e) => updateField('currentAddress', e.target.value)}
                placeholder="Calle, número y código postal"
                className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
              />
            </div>
          </fieldset>

          {/* 2. Nóminas últimos 3 meses */}
          <fieldset className="space-y-3 border-t border-[#e6ecf2] pt-4">
            <legend className="text-sm font-extrabold text-[#06143d]">
              2. Ingresos netos de los 3 últimos meses (€)
            </legend>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label
                  htmlFor="solv-m1"
                  className="mb-1 block text-xs font-semibold text-[#4f6278]"
                >
                  Este mes
                </label>
                <input
                  id="solv-m1"
                  type="number"
                  min={0}
                  step={50}
                  value={form.incomeMonth1 || ''}
                  onChange={(e) =>
                    updateField('incomeMonth1', Math.max(0, Number(e.target.value) || 0))
                  }
                  placeholder="0"
                  className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-2.5 text-sm font-semibold text-[#0f2342] tabular-nums focus:border-[#0f2342] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="solv-m2"
                  className="mb-1 block text-xs font-semibold text-[#4f6278]"
                >
                  Mes anterior
                </label>
                <input
                  id="solv-m2"
                  type="number"
                  min={0}
                  step={50}
                  value={form.incomeMonth2 || ''}
                  onChange={(e) =>
                    updateField('incomeMonth2', Math.max(0, Number(e.target.value) || 0))
                  }
                  placeholder="0"
                  className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-2.5 text-sm font-semibold text-[#0f2342] tabular-nums focus:border-[#0f2342] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="solv-m3"
                  className="mb-1 block text-xs font-semibold text-[#4f6278]"
                >
                  Anterior al ant.
                </label>
                <input
                  id="solv-m3"
                  type="number"
                  min={0}
                  step={50}
                  value={form.incomeMonth3 || ''}
                  onChange={(e) =>
                    updateField('incomeMonth3', Math.max(0, Number(e.target.value) || 0))
                  }
                  placeholder="0"
                  className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-2.5 text-sm font-semibold text-[#0f2342] tabular-nums focus:border-[#0f2342] focus:outline-none"
                />
              </div>
            </div>
            <p className="text-xs text-[#5c6f84] tabular-nums">
              Media mensual calculada:{' '}
              <strong className="text-[#06143d]">
                {evaluation.averageMonthlyIncome.toLocaleString('es-ES')} €/mes
              </strong>{' '}
              · Estabilidad: <strong>{evaluation.incomeStabilityLabel}</strong>
            </p>
          </fieldset>

          {/* 3. Situación laboral y antigüedad (opcional en certificado) */}
          <fieldset className="space-y-3 border-t border-[#e6ecf2] pt-4">
            <legend className="text-sm font-extrabold text-[#06143d]">
              3. Situación laboral y antigüedad
            </legend>
            <div>
              <label
                htmlFor="solv-emp"
                className="mb-1 block text-xs font-semibold text-[#4f6278]"
              >
                Tipo de situación laboral / contrato
              </label>
              <select
                id="solv-emp"
                value={form.employmentType}
                onChange={(e) =>
                  updateField('employmentType', e.target.value as SolvencyEmploymentType)
                }
                className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm font-semibold text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
              >
                {SOLVENCY_EMPLOYMENT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {form.employmentType !== 'sin_trabajo' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="solv-seniority"
                    className="mb-1 block text-xs font-semibold text-[#4f6278]"
                  >
                    Antigüedad (meses)
                  </label>
                  <input
                    id="solv-seniority"
                    type="number"
                    min={0}
                    max={600}
                    value={form.seniorityMonths}
                    onChange={(e) =>
                      updateField(
                        'seniorityMonths',
                        Math.max(0, Math.min(600, Number(e.target.value) || 0))
                      )
                    }
                    className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm font-semibold text-[#0f2342] tabular-nums focus:border-[#0f2342] focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-[#64748b]">
                    {formatSeniorityLabel(form.seniorityMonths)}
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="solv-company"
                    className="mb-1 block text-xs font-semibold text-[#4f6278]"
                  >
                    Empresa o sector (opcional)
                  </label>
                  <input
                    id="solv-company"
                    type="text"
                    value={form.companyOrSector}
                    onChange={(e) => updateField('companyOrSector', e.target.value)}
                    placeholder="Ej.: Hostelería, logística..."
                    className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="solv-profession"
                  className="mb-1 block text-xs font-semibold text-[#4f6278]"
                >
                  En qué trabajas (profesión / puesto)
                </label>
                <input
                  id="solv-profession"
                  type="text"
                  value={form.profession || ''}
                  onChange={(e) => updateField('profession', e.target.value)}
                  placeholder="Ej.: Enfermera, administrativo, mecánico..."
                  className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#0f2342] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="solv-working-life"
                  className="mb-1 block text-xs font-semibold text-[#4f6278]"
                >
                  Años totales de vida laboral
                </label>
                <input
                  id="solv-working-life"
                  type="number"
                  min={0}
                  max={55}
                  value={form.workingLifeYears || ''}
                  onChange={(e) =>
                    updateField(
                      'workingLifeYears',
                      Math.max(0, Math.min(55, Number(e.target.value) || 0))
                    )
                  }
                  placeholder="Ej.: 8"
                  className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm font-semibold text-[#0f2342] tabular-nums focus:border-[#0f2342] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-3">
              <p className="text-xs font-extrabold text-[#06143d]">
                Avalistas disponibles (suman puntos al certificado)
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-2 rounded-md border border-[#cbd5e1] bg-white px-3 py-2 text-xs font-semibold text-[#0f2342]">
                  <input
                    type="checkbox"
                    checked={Boolean(form.hasGuarantorPayroll)}
                    onChange={(e) =>
                      updateField('hasGuarantorPayroll', e.target.checked)
                    }
                    className="h-4 w-4 shrink-0 accent-[#0b7a4b]"
                  />
                  <span>Avalista con nómina</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded-md border border-[#cbd5e1] bg-white px-3 py-2 text-xs font-semibold text-[#0f2342]">
                  <input
                    type="checkbox"
                    checked={Boolean(form.hasGuarantorProperty)}
                    onChange={(e) =>
                      updateField('hasGuarantorProperty', e.target.checked)
                    }
                    className="h-4 w-4 shrink-0 accent-[#0b7a4b]"
                  />
                  <span>Avalista con propiedad</span>
                </label>
              </div>
              <label className="flex cursor-pointer items-center gap-2 pt-1 text-[11px] font-medium text-[#475569]">
                <input
                  type="checkbox"
                  checked={form.showGuarantorsOnCertificate !== false}
                  onChange={(e) =>
                    updateField('showGuarantorsOnCertificate', e.target.checked)
                  }
                  className="h-3.5 w-3.5 shrink-0 accent-[#0b7a4b]"
                />
                <span>Mostrar avalistas en el documento final</span>
              </label>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-3 text-xs text-[#0f2342]">
              <input
                type="checkbox"
                checked={form.showEmploymentOnCertificate}
                onChange={(e) =>
                  updateField('showEmploymentOnCertificate', e.target.checked)
                }
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#0b7a4b]"
              />
              <span>
                <strong>Mostrar datos laborales y antigüedad en el certificado.</strong>{' '}
                Si desmarcas esta opción, el bloque laboral no aparecerá impreso en el documento final.
              </span>
            </label>
          </fieldset>

          {/* 4. Plazo y pago por adelantado */}
          <fieldset className="space-y-3 border-t border-[#e6ecf2] pt-4">
            <legend className="text-sm font-extrabold text-[#06143d]">
              4. Renta buscada y pago por adelantado
            </legend>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label
                  htmlFor="solv-rent"
                  className="mb-1 block text-xs font-semibold text-[#4f6278]"
                >
                  Renta objetivo (€)
                </label>
                <input
                  id="solv-rent"
                  type="number"
                  min={0}
                  step={25}
                  value={form.targetRent || ''}
                  onChange={(e) =>
                    updateField('targetRent', Math.max(0, Number(e.target.value) || 0))
                  }
                  placeholder="Ej.: 500"
                  className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-2.5 text-sm font-semibold text-[#0f2342] tabular-nums focus:border-[#0f2342] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="solv-duration"
                  className="mb-1 block text-xs font-semibold text-[#4f6278]"
                >
                  Duración (meses)
                </label>
                <input
                  id="solv-duration"
                  type="number"
                  min={1}
                  max={60}
                  value={form.leaseDurationMonths}
                  onChange={(e) =>
                    updateField(
                      'leaseDurationMonths',
                      Math.max(1, Math.min(60, Number(e.target.value) || 1))
                    )
                  }
                  className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-2.5 text-sm font-semibold text-[#0f2342] tabular-nums focus:border-[#0f2342] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="solv-advance"
                  className="mb-1 block text-xs font-semibold text-[#4f6278]"
                >
                  Adelanto (meses)
                </label>
                <input
                  id="solv-advance"
                  type="number"
                  min={0}
                  max={60}
                  value={form.advanceMonths}
                  onChange={(e) =>
                    updateField(
                      'advanceMonths',
                      Math.max(0, Math.min(60, Number(e.target.value) || 0))
                    )
                  }
                  className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-2.5 text-sm font-semibold text-[#0f2342] tabular-nums focus:border-[#0f2342] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[0, 1, 2, 3].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updateField('advanceMonths', m)}
                  className={`h-8 rounded-md px-2.5 text-xs font-bold transition-colors ${
                    form.advanceMonths === m
                      ? 'bg-[#06143d] text-white'
                      : 'border border-[#cfd6df] bg-white text-[#0f2342] hover:bg-[#f8fafc]'
                  }`}
                >
                  {m === 0 ? 'Sin adelanto' : `${m} ${m === 1 ? 'mes' : 'meses'}`}
                </button>
              ))}
              <button
                type="button"
                onClick={() => updateField('advanceMonths', form.leaseDurationMonths)}
                className={`h-8 rounded-md px-2.5 text-xs font-bold transition-colors ${
                  evaluation.isFullPeriodPrepaid
                    ? 'bg-[#007a3d] text-white'
                    : 'border border-[#86efac] bg-[#ecfdf5] text-[#065f46] hover:bg-[#dcfce7]'
                }`}
              >
                Todo el plazo ({form.leaseDurationMonths} m · 100 %)
              </button>
            </div>
          </fieldset>

          {/* 5. Declaración jurada */}
          <fieldset className="space-y-2.5 border-t border-[#e6ecf2] pt-4">
            <legend className="text-sm font-extrabold text-[#06143d]">
              5. Declaración jurada / responsable
            </legend>
            <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#0f2342]">
              <input
                type="checkbox"
                checked={form.declaresNoDebts}
                onChange={(e) => updateField('declaresNoDebts', e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#0b7a4b]"
              />
              <span>
                Declaro bajo mi responsabilidad no tener deudas de alquiler ni
                procedimientos de impago pendientes.
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#0f2342]">
              <input
                type="checkbox"
                checked={form.declaresTrueIncome}
                onChange={(e) => updateField('declaresTrueIncome', e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#0b7a4b]"
              />
              <span>
                Declaro que los ingresos netos de las 3 mensualidades y los datos
                laborales indicados son reales y verificables si el propietario los solicita.
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#0f2342]">
              <input
                type="checkbox"
                checked={form.understandsSelfDeclaration}
                onChange={(e) =>
                  updateField('understandsSelfDeclaration', e.target.checked)
                }
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#0b7a4b]"
              />
              <span>
                Entiendo que este certificado es una autodeclaración jurada y que{' '}
                <strong>no consulta ninguna base de datos de morosidad externa</strong>.
              </span>
            </label>
          </fieldset>
        </form>

        {/* Live Certificate Sheet (printable) */}
        <div className="space-y-4 xl:col-span-7">
          {/* Action strip above sheet (hidden on print) */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce3ec] bg-white px-4 py-3 print:hidden">
            <p className="text-xs font-bold text-[#0f2342]">
              {evaluation.isDeclarationComplete
                ? 'Declaración completa y lista para imprimir o compartir.'
                : 'Completa tu nombre, ingresos/adelanto y marca las 3 casillas juradas.'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyWhatsApp}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#cfd6df] bg-white px-3 text-xs font-bold text-[#0f2342] transition-colors hover:bg-[#f8fafc]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#0b7a4b]" aria-hidden="true" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copiar WhatsApp</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#06143d] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#102766]"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Imprimir / PDF</span>
              </button>
              {onAddProductToCart && (
                <button
                  type="button"
                  onClick={onAddProductToCart}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold text-white transition-colors ${
                    inCart
                      ? 'bg-[#0b7a4b] hover:bg-[#09623d]'
                      : 'bg-[#ff4d36] hover:bg-[#e63e28]'
                  }`}
                >
                  <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {inCart
                      ? 'En el carrito'
                      : `Añadir servicio (${formatEur(
                          STORE_PRODUCTS.certificado_solvente.price
                        )})`}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Printable Certificate Document */}
          <article
            id="solvency-certificate-sheet"
            data-testid="solvency-certificate-sheet"
            className="overflow-hidden rounded-2xl border border-[#b9c7d8] bg-white shadow-sm print:rounded-none print:border-0 print:shadow-none"
          >
            {/* Header band */}
            <header className="bg-[#005ea6] px-6 py-5 text-white">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src="/assets/aistudio/image_99db041c.png"
                    alt="RastreaPisos"
                    className="h-9 w-auto shrink-0 rounded-md bg-white px-2 py-1 object-contain"
                  />
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-extrabold tracking-tight sm:text-xl">
                      CERTIFICADO DE INQUILINO SOLVENTE
                    </h2>
                    <p className="text-xs font-medium text-white/90">
                      Autodeclaración jurada del solicitante · Sin consulta a bases de datos externas
                    </p>
                  </div>
                </div>
                <div className="shrink-0 font-mono text-xs tabular-nums sm:text-right">
                  <p className="font-bold whitespace-nowrap">{evaluation.referenceCode}</p>
                  <p className="whitespace-nowrap text-white/85">
                    Fecha: {formatDateEs(form.requestDate)}
                  </p>
                </div>
              </div>
            </header>

            <div className="space-y-5 p-6">
              {/* Applicant info */}
              <div className="grid grid-cols-1 gap-x-6 gap-y-2 border-b border-[#d6e0ec] pb-4 text-xs text-[#0f2342] sm:grid-cols-2">
                <p>
                  <span className="font-semibold text-[#5c6f84]">Solicitante:</span>{' '}
                  <strong className="text-sm">
                    {form.fullName.trim() || 'Nombre sin cumplimentar'}
                  </strong>
                </p>
                <p>
                  <span className="font-semibold text-[#5c6f84]">DNI / NIE:</span>{' '}
                  <span className="font-mono font-semibold">
                    {form.documentId.trim() || 'No indicado'}
                  </span>
                </p>
                <p>
                  <span className="font-semibold text-[#5c6f84]">Domicilio:</span>{' '}
                  {form.currentAddress.trim() || 'No indicado'}
                  {form.city.trim() &&
                  !form.currentAddress
                    .toLowerCase()
                    .includes(form.city.trim().toLowerCase())
                    ? ` · ${form.city.trim()}`
                    : ''}
                </p>
                <p>
                  <span className="font-semibold text-[#5c6f84]">Contacto:</span>{' '}
                  {form.phone.trim() || form.email.trim()
                    ? [form.phone.trim(), form.email.trim()].filter(Boolean).join(' · ')
                    : 'No indicado'}
                </p>
              </div>

              {/* Energy-Label Rating Scale (A+ to G) + Summary */}
              <div className="grid grid-cols-1 gap-5 md:grid-cols-12 md:items-center">
                {/* Stepped Energy Label */}
                <div className="rounded-xl border border-[#dce3ec] bg-[#f8fafc] p-4 md:col-span-7">
                  <p className="mb-2.5 text-xs font-extrabold tracking-wide text-[#06143d]">
                    Calificación energética de solvencia (autodeclarada)
                  </p>
                  <div className="space-y-1.5" role="img" aria-label={`Calificación ${evaluation.grade.grade} (${evaluation.score} de 100): ${evaluation.grade.label}`}>
                    {SOLVENCY_GRADE_SCALE.map((step) => {
                      const isActive = step.grade === evaluation.grade.grade;
                      return (
                        <div key={step.grade} className="flex items-center gap-2">
                          <div
                            className="relative flex h-6 items-center justify-between px-2.5 text-[11px] font-extrabold transition-all"
                            style={{
                              width: `${step.barWidthPct}%`,
                              backgroundColor: step.color,
                              color: step.textColor,
                              clipPath:
                                'polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%)',
                              opacity: isActive ? 1 : 0.78,
                            }}
                          >
                            <span className="pr-1">{step.grade}</span>
                            <span className="hidden truncate pr-2 text-[10px] font-semibold sm:inline">
                              {step.shortLabel}
                            </span>
                          </div>
                          {isActive && (
                            <div className="flex items-center gap-1.5 whitespace-nowrap">
                              <span
                                className="inline-flex h-7 items-center px-2.5 text-xs font-extrabold text-white tabular-nums"
                                style={{
                                  backgroundColor: '#06143d',
                                  clipPath:
                                    'polygon(8px 0, 100% 0, 100% 100%, 8px 100%, 0 50%)',
                                }}
                              >
                                {step.grade} · {evaluation.score}/100
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Big Letter Box + Summary */}
                <div className="flex flex-col items-center justify-center rounded-xl border border-[#dce3ec] bg-white p-4 text-center md:col-span-5">
                  <span className="text-[11px] font-bold tracking-wide text-[#5c6f84]">
                    Tu letra actual
                  </span>
                  <div
                    className="mt-2 flex h-20 w-24 items-center justify-center rounded-xl font-display text-4xl font-extrabold shadow-xs"
                    style={{
                      backgroundColor: evaluation.grade.color,
                      color: evaluation.grade.textColor,
                    }}
                  >
                    {evaluation.grade.grade}
                  </div>
                  <p className="mt-2 text-sm font-extrabold text-[#06143d]">
                    {evaluation.grade.label}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#4f6278] tabular-nums">
                    Puntuación orientativa: {evaluation.score} / 100
                  </p>
                  {evaluation.averageMonthlyIncome > 0 && (
                    <p className="mt-2 text-xs text-[#0b7a4b] tabular-nums">
                      Renta asumible (35 %):{' '}
                      <strong>
                        hasta {evaluation.recommendedMaxRent35.toLocaleString('es-ES')} €/mes
                      </strong>
                    </p>
                  )}
                </div>
              </div>

              {/* Highlight Banner */}
              <div
                className={`flex items-start gap-3 rounded-xl px-4 py-3.5 text-sm ${
                  evaluation.isFullPeriodPrepaid
                    ? 'bg-[#007a3d] text-white'
                    : 'bg-[#005ea6] text-white'
                }`}
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <p className="leading-snug font-medium">{evaluation.summaryText}</p>
              </div>

              {/* Breakdown Rows */}
              <div className="divide-y divide-[#e2e8f0] rounded-xl border border-[#d6e0ec]">
                {/* Income row */}
                <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-extrabold text-[#06143d]">
                      Ingresos netos autodeclarados (últimos 3 meses)
                    </p>
                    <p className="text-xs text-[#5c6f84] tabular-nums">
                      Este mes: {form.incomeMonth1.toLocaleString('es-ES')} € · Anterior:{' '}
                      {form.incomeMonth2.toLocaleString('es-ES')} € · Anterior al anterior:{' '}
                      {form.incomeMonth3.toLocaleString('es-ES')} €
                    </p>
                  </div>
                  <div className="shrink-0 text-left sm:text-right tabular-nums">
                    <p className="text-sm font-extrabold text-[#06143d]">
                      {evaluation.averageMonthlyIncome.toLocaleString('es-ES')} €/mes
                    </p>
                    <p className="text-[11px] font-semibold text-[#5c6f84]">
                      Estabilidad: {evaluation.incomeStabilityLabel}
                    </p>
                  </div>
                </div>

                {/* Optional Employment & Seniority row */}
                {form.showEmploymentOnCertificate && (
                  <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-extrabold text-[#06143d]">
                        Situación laboral, profesión y vida laboral
                      </p>
                      <p className="text-xs text-[#5c6f84]">
                        {evaluation.employmentLabel}
                        {form.profession?.trim() ? ` · ${form.profession.trim()}` : ''}
                        {form.companyOrSector.trim()
                          ? ` · ${form.companyOrSector.trim()}`
                          : ''}
                      </p>
                    </div>
                    <div className="shrink-0 text-left sm:text-right tabular-nums">
                      <p className="text-sm font-extrabold text-[#06143d]">
                        {form.employmentType === 'sin_trabajo'
                          ? 'Sin empleo activo'
                          : formatSeniorityLabel(form.seniorityMonths)}
                      </p>
                      <p className="text-[11px] font-semibold text-[#5c6f84]">
                        {form.workingLifeYears && form.workingLifeYears > 0
                          ? `Vida laboral: ${form.workingLifeYears} ${
                              form.workingLifeYears === 1 ? 'año' : 'años'
                            }`
                          : 'Declarado por el titular'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Optional Guarantors row */}
                {form.showGuarantorsOnCertificate !== false &&
                  (form.hasGuarantorPayroll || form.hasGuarantorProperty) && (
                    <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs font-extrabold text-[#06143d]">
                          Avalistas declarados
                        </p>
                        <p className="text-xs text-[#5c6f84]">
                          {[
                            form.hasGuarantorPayroll ? 'Avalista con nómina' : null,
                            form.hasGuarantorProperty ? 'Avalista con propiedad' : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                      <p className="shrink-0 text-xs font-extrabold text-[#0b7a4b]">
                        Respaldo adicional
                      </p>
                    </div>
                  )}

                {/* Advance payment row */}
                <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-extrabold text-[#06143d]">
                      Pago anticipado y duración prevista del alquiler
                    </p>
                    <p className="text-xs text-[#5c6f84] tabular-nums">
                      Adelanta {form.advanceMonths}{' '}
                      {form.advanceMonths === 1 ? 'mes' : 'meses'} sobre un plazo previsto de{' '}
                      {form.leaseDurationMonths}{' '}
                      {form.leaseDurationMonths === 1 ? 'mes' : 'meses'}
                    </p>
                  </div>
                  <div className="shrink-0 text-left sm:text-right tabular-nums">
                    <p className="text-sm font-extrabold text-[#0b7a4b]">
                      {evaluation.advanceCoveragePct} % cubierto
                    </p>
                    <p className="text-[11px] font-semibold text-[#5c6f84]">
                      {evaluation.isFullPeriodPrepaid
                        ? 'Cobertura total del plazo'
                        : 'Cobertura parcial'}
                    </p>
                  </div>
                </div>

                {/* No external registry check honesty row */}
                <div className="flex flex-col gap-1 bg-[#f8fafc] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2">
                    <ShieldAlert
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#b45309]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-extrabold text-[#06143d]">
                        Comprobación en ficheros externos de morosidad
                      </p>
                      <p className="text-xs text-[#5c6f84]">
                        No se consulta ningún registro externo. El solicitante firma una
                        declaración jurada de ausencia de deudas.
                      </p>
                    </div>
                  </div>
                  <p className="shrink-0 text-xs font-bold text-[#92400e]">
                    {form.declaresNoDebts ? 'Jurado sin deudas' : 'Pendiente de firma'}
                  </p>
                </div>
              </div>

              {/* Rent viability bar (inspired by horizontal color scale) */}
              {evaluation.averageMonthlyIncome > 0 && (
                <div>
                  <div className="mb-1 flex justify-between text-[11px] font-semibold text-[#5c6f84] tabular-nums">
                    {rentScaleSteps.map((val) => (
                      <span key={val}>{val.toLocaleString('es-ES')} €</span>
                    ))}
                  </div>
                  <div className="grid h-5 grid-cols-4 overflow-hidden rounded-md">
                    <div className="bg-[#129442]" />
                    <div className="bg-[#f2cf1d]" />
                    <div className="bg-[#f39c12]" />
                    <div className="bg-[#c81e1e]" />
                  </div>
                  <p className="mt-1.5 text-center text-xs text-[#4f6278] tabular-nums">
                    Zona prudente (30 %):{' '}
                    <strong>{evaluation.recommendedMaxRent30.toLocaleString('es-ES')} €</strong> ·
                    Zona límite estándar (35 %):{' '}
                    <strong>{evaluation.recommendedMaxRent35.toLocaleString('es-ES')} €</strong>
                    {evaluation.effortRatioPct !== null && (
                      <>
                        {' '}
                        · Tu renta objetivo ({form.targetRent.toLocaleString('es-ES')} €) supone el{' '}
                        <strong>{evaluation.effortRatioPct} %</strong> de tus ingresos medios.
                      </>
                    )}
                  </p>
                </div>
              )}

              {/* Fine-print sworn declaration footer */}
              <footer className="border-t border-[#d6e0ec] pt-4">
                <p className="text-[10px] leading-relaxed text-[#5c6f84]">
                  <strong>DECLARACIÓN JURADA / RESPONSABLE DEL SOLICITANTE:</strong> Yo,{' '}
                  <strong>{form.fullName.trim() || '_____________________'}</strong>
                  {form.documentId.trim() ? ` (DNI/NIE ${form.documentId.trim()})` : ''}, declaro
                  bajo mi exclusiva responsabilidad que los datos económicos reflejados en este
                  documento (ingresos netos de las tres últimas mensualidades y, en su caso,
                  situación laboral y antigüedad) son ciertos y veraces, y manifiesto no tener
                  deudas de alquiler vencidas ni procedimientos de impago pendientes en la fecha
                  de emisión ({formatDateEs(form.requestDate)}). Entiendo y acepto que este
                  documento constituye únicamente una <strong>autodeclaración privada</strong>{' '}
                  elaborada a partir de mis propios datos y que RastreaPisos{' '}
                  <strong>
                    no ha consultado ninguna base de datos ni fichero de morosidad externo
                  </strong>
                  , ni garantiza la veracidad de la información aportada frente a terceros. Me
                  comprometo a exhibir la documentación original acreditativa (nóminas, contrato
                  o extractos bancarios) si el propietario o arrendador así lo requiere.
                </p>

                <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-dashed border-[#cbd5e1] pt-3 text-[11px] text-[#4f6278]">
                  <div>
                    <p className="font-semibold text-[#06143d]">
                      Firma del declarante: ____________________________
                    </p>
                    <p className="mt-1">
                      Estado de la declaración:{' '}
                      <strong>
                        {evaluation.isDeclarationComplete
                          ? 'Declarada y aceptada por el titular'
                          : 'Borrador incompleto'}
                      </strong>
                    </p>
                  </div>
                  <div className="text-right font-mono text-[10px] tabular-nums">
                    <p>RastreaPisos · {evaluation.referenceCode}</p>
                    <p>Validez orientativa: 3 meses</p>
                  </div>
                </div>
              </footer>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
