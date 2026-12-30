import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  Lock,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  SOLVENCY_EMPLOYMENT_OPTIONS,
  SolvencyEmploymentType,
} from '../lib/solvencyCertificate';
import {
  SolvencyProfileData,
  evaluateSolvencyTrafficLight,
  formatFileSizeKbMb,
  loadSolvencyProfileFromStorage,
  saveSolvencyProfileToStorage,
  validateCertificateFile,
} from '../lib/solvencyProfile';
import {
  StoredPrivateCertificateRecord,
  idbDeletePrivateCertificate,
  idbLoadPrivateCertificate,
  idbSavePrivateCertificate,
} from '../lib/proofIdb';

interface SolvencyProfilePanelProps {
  profile?: SolvencyProfileData;
  onProfileChange?: (next: SolvencyProfileData) => void;
  onOpenCertificateView?: () => void;
  onNotify?: (msg: string) => void;
  compact?: boolean;
}

const STAY_PRESETS = ['1 a 3', '1 a 6', '3 a 6', '6 a 12'];

export function SolvencyProfilePanel({
  profile: externalProfile,
  onProfileChange,
  onOpenCertificateView,
  onNotify,
  compact = false,
}: SolvencyProfilePanelProps) {
  const [internalProfile, setInternalProfile] = useState<SolvencyProfileData>(() =>
    loadSolvencyProfileFromStorage()
  );
  const [privateCert, setPrivateCert] =
    useState<StoredPrivateCertificateRecord | null>(null);
  const [loadingCert, setLoadingCert] = useState(true);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const profile = externalProfile ?? internalProfile;

  useEffect(() => {
    let active = true;
    idbLoadPrivateCertificate().then((record) => {
      if (!active) return;
      setPrivateCert(record);
      setLoadingCert(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const updateProfile = (patch: Partial<SolvencyProfileData>) => {
    const next: SolvencyProfileData = {
      ...profile,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    saveSolvencyProfileToStorage(next);
    if (onProfileChange) {
      onProfileChange(next);
    } else {
      setInternalProfile(next);
    }
  };

  const traffic = evaluateSolvencyTrafficLight(profile, Boolean(privateCert));

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = event.target.files?.[0];
    if (!file) return;

    const validation = validateCertificateFile(file);
    if (!validation.ok) {
      setUploadError(validation.error);
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setUploadError('No se pudo leer el archivo seleccionado.');
        return;
      }
      const record: StoredPrivateCertificateRecord = {
        id: `cert_${Date.now()}`,
        fileName: file.name,
        mimeType:
          file.type ||
          (file.name.toLowerCase().endsWith('.pdf')
            ? 'application/pdf'
            : 'image/jpeg'),
        sizeBytes: file.size,
        dataUrl,
        uploadedAt: new Date().toISOString(),
      };
      const saved = await idbSavePrivateCertificate(record);
      if (!saved) {
        setUploadError(
          'No se pudo guardar en tu navegador (revisa el espacio disponible).'
        );
        return;
      }
      setPrivateCert(record);
      setPreviewOpen(false);
      onNotify?.('Certificado real guardado de forma privada en tu navegador.');
    };
    reader.onerror = () => {
      setUploadError('Error al leer el archivo. Inténtalo de nuevo.');
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleDeleteCertificate = async () => {
    await idbDeletePrivateCertificate();
    setPrivateCert(null);
    setPreviewOpen(false);
    setUploadError(null);
    onNotify?.('Certificado privado eliminado de este navegador.');
  };

  const isPdf =
    privateCert?.mimeType === 'application/pdf' ||
    privateCert?.fileName.toLowerCase().endsWith('.pdf');

  return (
    <section
      data-testid="solvency-profile-panel"
      aria-labelledby="solvency-profile-heading"
      className="rounded-2xl border border-[#dce3ec] bg-white p-5 print:hidden sm:p-6"
    >
      {/* Header row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ecfdf5] text-[#0b7a4b]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="solvency-profile-heading"
              className="font-display text-lg font-extrabold tracking-tight text-[#06143d]"
            >
              Perfil de Solvencia con semáforo
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#5c6f84]">
              Resumen rápido para tus mensajes de WhatsApp y almacén privado en tu
              navegador para guardar tu certificado real (PDF o imagen).
            </p>
          </div>
        </div>

        {onOpenCertificateView && (
          <button
            type="button"
            onClick={onOpenCertificateView}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#06143d] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#102766]"
          >
            <FileCheck2 className="h-4 w-4" aria-hidden="true" />
            <span>Certificado A+ a G</span>
          </button>
        )}
      </div>

      {/* Main layout: Traffic light card + quick fields + private upload */}
      <div
        className={`mt-5 grid grid-cols-1 gap-5 ${
          compact ? 'lg:grid-cols-12' : 'lg:grid-cols-12'
        }`}
      >
        {/* Semáforo visual */}
        <div
          data-testid="solvency-traffic-light"
          data-light={traffic.light}
          className={`flex flex-col justify-between rounded-xl border p-4 lg:col-span-5 ${traffic.bgClass} ${traffic.borderClass}`}
        >
          <div className="flex items-center gap-4">
            {/* Traffic light housing */}
            <div
              className="flex shrink-0 flex-col items-center gap-2 rounded-2xl bg-[#0f172a] px-2.5 py-3 shadow-inner"
              role="img"
              aria-label={traffic.label}
            >
              <span
                className={`h-5 w-5 rounded-full transition-all ${
                  traffic.light === 'rojo'
                    ? 'bg-[#ef4444] shadow-[0_0_12px_#ef4444]'
                    : 'bg-[#451a1a]'
                }`}
              />
              <span
                className={`h-5 w-5 rounded-full transition-all ${
                  traffic.light === 'ambar'
                    ? 'bg-[#f59e0b] shadow-[0_0_12px_#f59e0b]'
                    : 'bg-[#453111]'
                }`}
              />
              <span
                className={`h-5 w-5 rounded-full transition-all ${
                  traffic.light === 'verde'
                    ? 'bg-[#22c55e] shadow-[0_0_12px_#22c55e]'
                    : 'bg-[#123821]'
                }`}
              />
            </div>

            <div className="min-w-0">
              <p className={`text-sm font-extrabold ${traffic.textClass}`}>
                {traffic.label}
              </p>
              <p className="mt-1 flex items-center gap-2 text-xs font-bold text-[#0f2342] tabular-nums">
                <span className="inline-flex h-6 items-center rounded-md bg-white px-2 text-xs font-extrabold shadow-xs">
                  Letra {traffic.grade}
                </span>
                <span>{traffic.score}/100 orientativo</span>
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#334155]">
                {traffic.summary}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2.5 border-t border-black/10 pt-3">
            <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold">
              <span
                className={`rounded-md px-1.5 py-1 text-center ${
                  profile.monthlyIncomeEur > 0
                    ? 'bg-white/90 text-[#166534]'
                    : 'bg-black/5 text-[#64748b]'
                }`}
              >
                {profile.monthlyIncomeEur > 0 ? '✓ Ingresos' : '○ Ingresos'}
              </span>
              <span
                className={`rounded-md px-1.5 py-1 text-center ${
                  profile.hasPassedInsuranceFilter
                    ? 'bg-white/90 text-[#166534]'
                    : 'bg-black/5 text-[#64748b]'
                }`}
              >
                {profile.hasPassedInsuranceFilter ? '✓ Aseguradora' : '○ Aseguradora'}
              </span>
              <span
                className={`rounded-md px-1.5 py-1 text-center ${
                  privateCert
                    ? 'bg-white/90 text-[#166534]'
                    : 'bg-black/5 text-[#64748b]'
                }`}
              >
                {privateCert ? '✓ Cert. privado' : '○ Cert. privado'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#334155]">
              <span>
                Estancia: <strong>{profile.stayMonthsRange} meses</strong>
              </span>
              <span className="tabular-nums">
                Ingresos:{' '}
                <strong>
                  {profile.monthlyIncomeEur > 0
                    ? `${profile.monthlyIncomeEur.toLocaleString('es-ES')} €/mes`
                    : 'Sin indicar'}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Quick profile inputs + Private certificate uploader */}
        <div className="space-y-4 lg:col-span-7">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sp-income"
                className="mb-1 block text-xs font-semibold text-[#4f6278]"
              >
                Ingresos netos mensuales (€)
              </label>
              <input
                id="sp-income"
                type="number"
                min={0}
                step={50}
                value={profile.monthlyIncomeEur || ''}
                onChange={(e) =>
                  updateProfile({
                    monthlyIncomeEur: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                placeholder="Ej.: 1800"
                className="h-9 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm font-semibold text-[#0f2342] tabular-nums focus:border-[#0b7a4b] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="sp-employment"
                className="mb-1 block text-xs font-semibold text-[#4f6278]"
              >
                Situación laboral
              </label>
              <select
                id="sp-employment"
                value={profile.employmentType}
                onChange={(e) =>
                  updateProfile({
                    employmentType: e.target.value as SolvencyEmploymentType,
                  })
                }
                className="h-9 w-full rounded-lg border border-[#cfd6df] bg-white px-2.5 text-xs font-semibold text-[#0f2342] focus:border-[#0b7a4b] focus:outline-none"
              >
                {SOLVENCY_EMPLOYMENT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-[#4f6278]">
                Estancia:
              </span>
              {STAY_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateProfile({ stayMonthsRange: preset })}
                  className={`h-7 rounded-md px-2 text-xs font-bold transition-colors ${
                    profile.stayMonthsRange === preset
                      ? 'bg-[#06143d] text-white'
                      : 'border border-[#cfd6df] bg-white text-[#0f2342] hover:bg-[#f8fafc]'
                  }`}
                >
                  {preset} m
                </button>
              ))}
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0f2342]">
              <input
                type="checkbox"
                checked={profile.hasPassedInsuranceFilter}
                onChange={(e) =>
                  updateProfile({ hasPassedInsuranceFilter: e.target.checked })
                }
                className="h-4 w-4 accent-[#0b7a4b]"
              />
              <span>Filtro de aseguradora superado</span>
            </label>
          </div>

          {/* Private Certificate Vault */}
          <div className="rounded-xl border border-dashed border-[#b6c6d8] bg-[#f8fafc] p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                <Lock
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#0f2342]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#06143d]">
                    Tu certificado real (almacén privado en tu navegador)
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#5c6f84]">
                    Sube tu PDF o imagen (máx. 8 MB). Solo se guarda localmente
                    en este dispositivo y nadie más tiene acceso.
                  </p>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
                data-testid="private-certificate-input"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#0f2342] bg-white px-3 text-xs font-bold text-[#0f2342] transition-colors hover:bg-[#0f2342] hover:text-white"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{privateCert ? 'Reemplazar archivo' : 'Subir certificado'}</span>
              </button>
            </div>

            {uploadError && (
              <p
                role="alert"
                className="mt-2.5 rounded-lg bg-[#fef2f2] px-3 py-2 text-xs font-semibold text-[#991b1b]"
              >
                {uploadError}
              </p>
            )}

            {!loadingCert && privateCert && (
              <div className="mt-3 rounded-lg border border-[#cbd5e1] bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileText
                      className="h-5 w-5 shrink-0 text-[#0b7a4b]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-[#06143d]">
                        {privateCert.fileName}
                      </p>
                      <p className="text-[11px] text-[#5c6f84] tabular-nums">
                        {formatFileSizeKbMb(privateCert.sizeBytes)} · Guardado el{' '}
                        {new Date(privateCert.uploadedAt).toLocaleDateString('es-ES')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewOpen((prev) => !prev)}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-[#cfd6df] bg-white px-2.5 text-[11px] font-bold text-[#0f2342] hover:bg-[#f8fafc]"
                    >
                      {previewOpen ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Ocultar</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Ver</span>
                        </>
                      )}
                    </button>
                    <a
                      href={privateCert.dataUrl}
                      download={privateCert.fileName}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-[#cfd6df] bg-white px-2.5 text-[11px] font-bold text-[#0f2342] hover:bg-[#f8fafc]"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Descargar</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleDeleteCertificate}
                      aria-label="Eliminar certificado privado"
                      className="inline-flex h-8 items-center justify-center rounded-md border border-[#fecaca] bg-[#fef2f2] px-2 text-[#b91c1c] hover:bg-[#fee2e2]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {previewOpen && (
                  <div className="mt-3 overflow-hidden rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-2">
                    {isPdf ? (
                      <iframe
                        title="Vista previa de certificado privado"
                        src={privateCert.dataUrl}
                        className="h-72 w-full rounded bg-white"
                      />
                    ) : (
                      <img
                        src={privateCert.dataUrl}
                        alt={privateCert.fileName}
                        className="mx-auto max-h-72 w-auto rounded object-contain"
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
