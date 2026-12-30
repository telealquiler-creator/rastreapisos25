import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, MapPin, X } from 'lucide-react';
import { PropertyListing, UserRole } from '../types';
import { getOwnerDisplayName } from '../lib/listingFilters';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  ICEBREAKER_TEMPLATES,
  IcebreakerTemplate,
  buildWhatsAppDigits,
  extractFirstName,
  extractOwnerFirstName,
  getCaptacionTemplatesForOperation,
} from '../lib/whatsappTemplates';
import {
  buildSolvencyProfileWhatsAppLine,
  loadSolvencyProfileFromStorage,
} from '../lib/solvencyProfile';
import { idbLoadPrivateCertificate } from '../lib/proofIdb';

export { buildWhatsAppDigits, extractFirstName, extractOwnerFirstName };

const QUICK_STAY_PRESETS = ['1 a 3', '1 a 6', '3 a 6', '6 a 12'];

interface WhatsAppModalProps {
  listing: PropertyListing | null;
  userDisplayName: string;
  userRole?: UserRole;
  onClose: () => void;
  onMarkContacted?: (listingId: string, sentMessage: string) => void;
}

export function WhatsAppModal({
  listing,
  userDisplayName,
  userRole,
  onClose,
  onMarkContacted,
}: WhatsAppModalProps) {
  const canUseCaptacion =
    userRole === 'captador' ||
    userRole === 'verificador' ||
    userRole === 'central';
  const defaultMode: 'busqueda' | 'captacion' =
    userRole === 'captador' ? 'captacion' : 'busqueda';

  const defaultFirstName = extractFirstName(userDisplayName);
  const [templateMode, setTemplateMode] = useState<'busqueda' | 'captacion'>(
    defaultMode
  );
  const [firstName, setFirstName] = useState(defaultFirstName);
  const [stayMonths, setStayMonths] = useState('1 a 6');
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [includeSolvencyLine, setIncludeSolvencyLine] = useState(false);
  const [hasPrivateCert, setHasPrivateCert] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState(
    ICEBREAKER_TEMPLATES[0].id
  );
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const captacionTemplates = useMemo<ReadonlyArray<IcebreakerTemplate>>(
    () =>
      listing
        ? getCaptacionTemplatesForOperation(listing.operation)
        : getCaptacionTemplatesForOperation('Alquiler'),
    [listing]
  );

  const activeTemplates = useMemo<ReadonlyArray<IcebreakerTemplate>>(() => {
    if (canUseCaptacion && templateMode === 'captacion') {
      return [
        ...captacionTemplates,
        {
          id: 'custom-free',
          label: 'Mensaje libre de captación (escribe lo que quieras)',
          score: null,
          rankReason: 'Redacta tu propio mensaje de captación.',
          build: () => '',
        },
      ];
    }
    return ICEBREAKER_TEMPLATES;
  }, [canUseCaptacion, templateMode, captacionTemplates]);

  const ownerName = useMemo(
    () => (listing ? getOwnerDisplayName(listing.advertiserName) : ''),
    [listing]
  );
  const ownerFirstName = useMemo(
    () => (listing ? extractOwnerFirstName(listing.advertiserName) : ''),
    [listing]
  );

  const buildMessageFor = (
    templateId: string,
    nameValue: string,
    list: ReadonlyArray<IcebreakerTemplate> = activeTemplates,
    opts?: {
      months?: string;
      income?: string;
      withSolvency?: boolean;
      certExists?: boolean;
    }
  ) => {
    if (!listing) return '';
    const template = list.find((t) => t.id === templateId) || list[0];
    const safeName = nameValue.trim() || 'tu nombre';
    const baseText = template.build({
      firstName: safeName,
      ownerFirstName,
      neighborhood: listing.neighborhood || listing.city,
      street: listing.street || undefined,
      city: listing.city,
      price: listing.price,
      stayMonths: opts?.months ?? stayMonths,
      monthlyIncome: opts?.income ?? monthlyIncome,
    });
    const shouldAppendSolvency =
      Boolean(opts?.withSolvency ?? includeSolvencyLine) &&
      templateMode !== 'captacion' &&
      baseText.trim().length > 0;
    if (!shouldAppendSolvency) return baseText;
    const savedProfile = loadSolvencyProfileFromStorage();
    const numericIncome = Number((opts?.income ?? monthlyIncome).replace(/[^\d]/g, ''));
    const solvencyLine = buildSolvencyProfileWhatsAppLine(
      {
        ...savedProfile,
        monthlyIncomeEur: numericIncome > 0 ? numericIncome : savedProfile.monthlyIncomeEur,
        stayMonthsRange: (opts?.months ?? stayMonths).trim() || savedProfile.stayMonthsRange,
      },
      opts?.certExists ?? hasPrivateCert
    );
    return `${baseText}\n\n${solvencyLine}`;
  };

  useEffect(() => {
    if (!listing) return;
    const initialName = extractFirstName(userDisplayName);
    const savedProfile = loadSolvencyProfileFromStorage();
    const initialMonths = savedProfile.stayMonthsRange || '1 a 6';
    const initialIncome =
      savedProfile.monthlyIncomeEur > 0
        ? String(savedProfile.monthlyIncomeEur)
        : '';
    const nextMode: 'busqueda' | 'captacion' =
      userRole === 'captador' ? 'captacion' : 'busqueda';
    const nextList =
      nextMode === 'captacion'
        ? getCaptacionTemplatesForOperation(listing.operation)
        : ICEBREAKER_TEMPLATES;
    setTemplateMode(nextMode);
    setFirstName(initialName);
    setStayMonths(initialMonths);
    setMonthlyIncome(initialIncome);
    setIncludeSolvencyLine(false);
    setSelectedTemplateId(nextList[0].id);
    setMessage(
      buildMessageFor(nextList[0].id, initialName, nextList, {
        months: initialMonths,
        income: initialIncome,
        withSolvency: false,
        certExists: false,
      })
    );
    setCopied(false);
    let active = true;
    idbLoadPrivateCertificate().then((record) => {
      if (active) setHasPrivateCert(Boolean(record));
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listing, userDisplayName, userRole]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  if (!listing) return null;

  const trimmedMessage = message.trim();
  const waDigits = buildWhatsAppDigits(listing.phoneFull);
  const canSend = Boolean(waDigits && trimmedMessage);
  const encodedMessage = encodeURIComponent(trimmedMessage);
  const isMobile =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  const whatsappUrl = canSend
    ? `https://api.whatsapp.com/send?phone=${waDigits}&text=${encodedMessage}`
    : '';
  const whatsappAppUrl = canSend
    ? `whatsapp://send?phone=${waDigits}&text=${encodedMessage}`
    : '';
  const isCustomMode = selectedTemplateId === 'custom-free';
  const selectedTemplate =
    activeTemplates.find((t) => t.id === selectedTemplateId) ||
    activeTemplates[0];
  const isTempTemplate =
    selectedTemplateId === 'temp-room-buyer-short' ||
    selectedTemplateId === 'temp-room-buyer-full';

  const handleSentAndClose = () => {
    onMarkContacted?.(listing.id, trimmedMessage);
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    // Defer unmounting the anchor briefly so mobile and desktop browsers finish opening WhatsApp.
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      onClose();
    }, 150);
  };

  const handleModeChange = (nextMode: 'busqueda' | 'captacion') => {
    setTemplateMode(nextMode);
    const nextList =
      nextMode === 'captacion' ? captacionTemplates : ICEBREAKER_TEMPLATES;
    setSelectedTemplateId(nextList[0].id);
    setMessage(
      buildMessageFor(nextList[0].id, firstName, nextList, {
        withSolvency: nextMode === 'busqueda' && includeSolvencyLine,
      })
    );
  };

  const handleTemplateChange = (nextTemplateId: string) => {
    setSelectedTemplateId(nextTemplateId);
    if (nextTemplateId === 'custom-free') {
      setMessage('');
      return;
    }
    setMessage(buildMessageFor(nextTemplateId, firstName));
  };

  const handleFirstNameChange = (nextName: string) => {
    setFirstName(nextName);
    if (selectedTemplateId !== 'custom-free') {
      setMessage(buildMessageFor(selectedTemplateId, nextName));
    }
  };

  const handleStayMonthsChange = (nextMonths: string) => {
    setStayMonths(nextMonths);
    if (selectedTemplateId !== 'custom-free') {
      setMessage(
        buildMessageFor(selectedTemplateId, firstName, activeTemplates, {
          months: nextMonths,
        })
      );
    }
  };

  const handleMonthlyIncomeChange = (nextIncome: string) => {
    setMonthlyIncome(nextIncome);
    if (selectedTemplateId !== 'custom-free') {
      setMessage(
        buildMessageFor(selectedTemplateId, firstName, activeTemplates, {
          income: nextIncome,
        })
      );
    }
  };

  const handleIncludeSolvencyChange = (checked: boolean) => {
    setIncludeSolvencyLine(checked);
    if (selectedTemplateId !== 'custom-free') {
      setMessage(
        buildMessageFor(selectedTemplateId, firstName, activeTemplates, {
          withSolvency: checked,
        })
      );
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.trim());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06143d]/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="whatsapp-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#dce3ec] bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white">
              <WhatsAppIcon className="h-5 w-5" />
            </span>
            <div>
              <h3
                id="whatsapp-modal-title"
                className="font-display text-lg font-extrabold text-[#0f2342]"
              >
                Chatear por WhatsApp
              </h3>
              <p className="mt-0.5 text-xs text-[#5c6f84]">
                Propietario:{' '}
                <strong className="text-[#0f2342]">{ownerName}</strong>
              </p>
              <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#5c6f84]">
                <MapPin className="h-3.5 w-3.5 text-[#25D366]" />
                {listing.neighborhood} —{' '}
                {listing.price.toLocaleString('es-ES')} €
                {listing.operation === 'Venta' ? ' · Venta' : '/mes'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-[#0f2342]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-[1fr_260px]">
          <div className="min-w-0">
            {canUseCaptacion && (
              <div
                role="tablist"
                aria-label="Tipo de plantillas de WhatsApp"
                className="mb-4 grid grid-cols-2 gap-1.5 rounded-lg border border-[#dce3ec] bg-[#f8fafc] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={templateMode === 'captacion'}
                  onClick={() => handleModeChange('captacion')}
                  className={`rounded-md px-3 py-1.5 text-xs font-extrabold transition-colors ${
                    templateMode === 'captacion'
                      ? 'bg-[#0f766e] text-white shadow-sm'
                      : 'text-[#475569] hover:text-[#0f2342]'
                  }`}
                >
                  Captación ({captacionTemplates.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={templateMode === 'busqueda'}
                  onClick={() => handleModeChange('busqueda')}
                  className={`rounded-md px-3 py-1.5 text-xs font-extrabold transition-colors ${
                    templateMode === 'busqueda'
                      ? 'bg-[#0f2342] text-white shadow-sm'
                      : 'text-[#475569] hover:text-[#0f2342]'
                  }`}
                >
                  Búsqueda normal
                </button>
              </div>
            )}

            {/* User first name */}
            <div>
              <label
                htmlFor="wa-first-name"
                className="mb-1.5 block text-xs font-semibold text-[#0f2342]"
              >
                Tu nombre de pila
              </label>
              <input
                id="wa-first-name"
                type="text"
                value={firstName}
                onChange={(e) => handleFirstNameChange(e.target.value)}
                placeholder="Ejemplo: Ana"
                className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] placeholder:text-slate-400 focus:border-[#25D366] focus:outline-none focus:ring-2 focus:ring-[#25D366]/20"
              />
            </div>

            {/* Icebreaker / Captación dropdown ordered by best score */}
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="wa-template-select"
                  className="text-xs font-semibold text-[#0f2342]"
                >
                  {templateMode === 'captacion'
                    ? 'Elige una plantilla de captación'
                    : 'Elige una plantilla (de mejor a menor puntuación)'}
                </label>
                {selectedTemplate.score !== null && (
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                      templateMode === 'captacion'
                        ? 'bg-[#ccfbf1] text-[#0f766e]'
                        : selectedTemplate.rankLabel === 'TOP 1'
                        ? 'bg-[#dcfce7] text-[#15803d]'
                        : 'bg-[#f1f5f9] text-[#0f2342]'
                    }`}
                  >
                    {selectedTemplate.rankLabel
                      ? `${selectedTemplate.rankLabel} · `
                      : ''}
                    {selectedTemplate.score.toFixed(1).replace('.', ',')}/10
                  </span>
                )}
              </div>
              <select
                id="wa-template-select"
                value={selectedTemplateId}
                onChange={(e) => handleTemplateChange(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-sm text-[#0f2342] focus:border-[#25D366] focus:outline-none focus:ring-2 focus:ring-[#25D366]/20"
              >
                {activeTemplates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick inline fields for temporary room templates + solvency traffic light */}
            {templateMode === 'busqueda' && !isCustomMode && (
              <div className="mt-3 space-y-2.5 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
                {isTempTemplate && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="wa-stay-months"
                        className="mb-1 block text-[11px] font-bold text-[#0f2342]"
                      >
                        Meses de estancia
                      </label>
                      <input
                        id="wa-stay-months"
                        type="text"
                        value={stayMonths}
                        onChange={(e) => handleStayMonthsChange(e.target.value)}
                        placeholder="Ej.: 1 a 6"
                        className="h-9 w-full rounded-lg border border-[#cfd6df] bg-white px-2.5 text-xs font-semibold text-[#0f2342] focus:border-[#25D366] focus:outline-none"
                      />
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {QUICK_STAY_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => handleStayMonthsChange(preset)}
                            className={`h-6 rounded px-1.5 text-[10px] font-bold transition-colors ${
                              stayMonths === preset
                                ? 'bg-[#06143d] text-white'
                                : 'border border-[#cfd6df] bg-white text-[#475569] hover:text-[#0f2342]'
                            }`}
                          >
                            {preset} m
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="wa-monthly-income"
                        className="mb-1 block text-[11px] font-bold text-[#0f2342]"
                      >
                        Ingresos netos (€/mes)
                      </label>
                      <input
                        id="wa-monthly-income"
                        type="number"
                        min={0}
                        step={50}
                        value={monthlyIncome}
                        onChange={(e) => handleMonthlyIncomeChange(e.target.value)}
                        placeholder="Ej.: 1800"
                        className="h-9 w-full rounded-lg border border-[#cfd6df] bg-white px-2.5 text-xs font-semibold text-[#0f2342] tabular-nums focus:border-[#25D366] focus:outline-none"
                      />
                      <p className="mt-1.5 text-[10px] text-[#64748b]">
                        Se rellena solo en el mensaje (opcional).
                      </p>
                    </div>
                  </div>
                )}

                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0f2342]">
                  <input
                    type="checkbox"
                    checked={includeSolvencyLine}
                    onChange={(e) =>
                      handleIncludeSolvencyChange(e.target.checked)
                    }
                    className="h-4 w-4 shrink-0 accent-[#0b7a4b]"
                  />
                  <span>
                    Añadir mi semáforo de solvencia al final del mensaje
                  </span>
                </label>
              </div>
            )}

            {/* Editable message */}
            <div className="mt-4">
              <label
                htmlFor="wa-message-text"
                className="mb-1.5 block text-xs font-semibold text-[#0f2342]"
              >
                {isCustomMode
                  ? 'Escribe tu mensaje libre'
                  : 'Mensaje listo para enviar (puedes editarlo)'}
              </label>
              <textarea
                id="wa-message-text"
                rows={
                  selectedTemplateId === 'full-presentation' ||
                  selectedTemplateId === 'temp-room-buyer-full' ||
                  templateMode === 'captacion'
                    ? 8
                    : 5
                }
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  isCustomMode
                    ? 'Escribe aquí lo que quieras decirle al propietario...'
                    : undefined
                }
                className="w-full rounded-lg border border-[#cfd6df] bg-white px-3 py-2 text-sm leading-relaxed text-[#0f2342] placeholder:text-slate-400 focus:border-[#25D366] focus:outline-none focus:ring-2 focus:ring-[#25D366]/20"
              />
            </div>

            {!waDigits && (
              <p className="mt-2 text-xs text-amber-700">
                Este anuncio no tiene un número de teléfono válido para WhatsApp.
                Puedes copiar el mensaje de arriba.
              </p>
            )}
          </div>

          {/* Right ranking panel beside templates */}
          <aside
            aria-label={
              templateMode === 'captacion'
                ? 'Plantillas de captación inmobiliaria'
                : 'Ranking de plantillas'
            }
            className="rounded-xl border border-[#dce3ec] bg-[#f8fafc] p-3"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[11px] font-extrabold tracking-wide text-[#0f2342] uppercase">
                {templateMode === 'captacion'
                  ? 'Tipos de captación'
                  : 'Ranking de plantillas'}
              </p>
              <span className="text-[10px] font-semibold text-[#5c6f84]">
                {templateMode === 'captacion'
                  ? listing.operation === 'Venta'
                    ? 'Venta primero'
                    : 'Alquiler primero'
                  : 'Mejor → menor'}
              </span>
            </div>
            <div className="max-h-[300px] space-y-1.5 overflow-y-auto pr-0.5">
              {activeTemplates
                .filter((t) => t.score !== null)
                .map((tpl, idx) => {
                  const isActive = tpl.id === selectedTemplateId;
                  const isTop1 = idx === 0;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleTemplateChange(tpl.id)}
                      className={`w-full rounded-lg border px-2.5 py-2 text-left transition-colors ${
                        isActive
                          ? templateMode === 'captacion'
                            ? 'border-[#0f766e] bg-[#f0fdfa]'
                            : 'border-[#25D366] bg-[#f0fdf4]'
                          : isTop1
                          ? 'border-[#86efac] bg-white hover:bg-[#f0fdf4]/70'
                          : 'border-[#e2e8f0] bg-white hover:border-[#cbd5e1]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[11px] font-extrabold ${
                            templateMode === 'captacion'
                              ? 'text-[#0f766e]'
                              : isTop1
                              ? 'text-[#15803d]'
                              : 'text-[#0f2342]'
                          }`}
                        >
                          {tpl.rankLabel ? tpl.rankLabel : `#${idx + 1}`}
                        </span>
                        <span className="text-[11px] font-bold text-[#0f2342] tabular-nums">
                          {tpl.score!.toFixed(1).replace('.', ',')}/10
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] font-semibold text-[#334155]">
                        {tpl.label.replace(/^[^—]+—\s*/, '')}
                      </p>
                      <p className="mt-0.5 text-[10px] leading-snug text-[#64748b]">
                        {tpl.rankReason}
                      </p>
                    </button>
                  );
                })}
            </div>
          </aside>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            disabled={!trimmedMessage}
            onClick={handleCopy}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#cfd6df] bg-white px-4 text-sm font-semibold text-[#0f2342] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Copiar mensaje</span>
              </>
            )}
          </button>

          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleSentAndClose}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#25D366] px-5 text-sm font-bold text-white transition-colors hover:bg-[#1fb858]"
            >
              <WhatsAppIcon className="h-4 w-4 shrink-0" />
              <span>Enviar por WhatsApp</span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex h-10 cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-[#25D366]/50 px-5 text-sm font-bold text-white"
            >
              <WhatsAppIcon className="h-4 w-4 shrink-0" />
              <span>Enviar por WhatsApp</span>
            </button>
          )}
        </div>

        {isMobile && whatsappAppUrl && (
          <div className="mt-3 text-center">
            <a
              href={whatsappAppUrl}
              onClick={handleSentAndClose}
              className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#0b7a4b] underline underline-offset-2 hover:text-[#085f3a]"
            >
              <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Abrir directamente en la app de WhatsApp</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
