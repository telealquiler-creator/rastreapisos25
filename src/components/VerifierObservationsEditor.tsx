import { useMemo, useState } from 'react';
import { CalendarDays, Check, MessageSquareText, Plus, Search, Trash2, X } from 'lucide-react';
import {
  VERIFIER_FULL_OBSERVATION_GROUPS,
  VERIFIER_OBSERVATIONS_MAX_LEN,
  VERIFIER_OBSERVATION_PRESETS,
  appendObservationPreset,
  buildAvailableFromPresetText,
  buildVisitFromPresetText,
  countSelectedInGroup,
  filterObservationGroups,
  isObservationPresetIncluded,
  removeObservationPreset,
} from '../lib/verifierObservations';

interface VerifierObservationsEditorProps {
  value: string;
  onChange: (next: string) => void;
  idPrefix?: string;
  label?: string;
  /** 'quick' keeps the minimal 5-chip flow; 'full' unlocks all categorized options (normal verification only). */
  mode?: 'quick' | 'full';
}

export function VerifierObservationsEditor({
  value,
  onChange,
  idPrefix = 'verifier-obs',
  label = 'Observaciones (aparecen en el anuncio)',
  mode = 'quick',
}: VerifierObservationsEditorProps) {
  const [visitDate, setVisitDate] = useState<string>(() => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return tomorrow.toISOString().slice(0, 10);
  });
  const [availableDate, setAvailableDate] = useState<string>(() => {
    const nextMonth = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    return nextMonth.toISOString().slice(0, 10);
  });
  const [activeGroupId, setActiveGroupId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [limitHit, setLimitHit] = useState<boolean>(false);

  const isFull = mode === 'full';

  const handleTogglePreset = (presetText: string) => {
    if (isObservationPresetIncluded(value, presetText)) {
      setLimitHit(false);
      onChange(removeObservationPreset(value, presetText));
      return;
    }
    const candidate = value.trim()
      ? `${value.trim()}\n${presetText.trim()}`
      : presetText.trim();
    if (candidate.length > VERIFIER_OBSERVATIONS_MAX_LEN) {
      setLimitHit(true);
      return;
    }
    setLimitHit(false);
    onChange(appendObservationPreset(value, presetText));
  };

  const handleAddDatePreset = (presetText: string) => {
    if (isObservationPresetIncluded(value, presetText)) {
      return;
    }
    const candidate = value.trim()
      ? `${value.trim()}\n${presetText.trim()}`
      : presetText.trim();
    if (candidate.length > VERIFIER_OBSERVATIONS_MAX_LEN) {
      setLimitHit(true);
      return;
    }
    setLimitHit(false);
    onChange(appendObservationPreset(value, presetText));
  };

  const visibleGroups = useMemo(
    () =>
      isFull
        ? filterObservationGroups(
            VERIFIER_FULL_OBSERVATION_GROUPS,
            activeGroupId,
            searchQuery
          )
        : [],
    [isFull, activeGroupId, searchQuery]
  );

  const totalSelectedInFull = useMemo(
    () =>
      isFull
        ? VERIFIER_FULL_OBSERVATION_GROUPS.reduce(
            (sum, group) => sum + countSelectedInGroup(value, group),
            0
          )
        : 0,
    [isFull, value]
  );

  return (
    <div className="space-y-2.5 rounded-xl border border-[#fcd34d] bg-[#fffbeb]/80 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={`${idPrefix}-textarea`}
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#92400e]"
        >
          <MessageSquareText className="h-4 w-4 shrink-0 text-[#d97706]" aria-hidden="true" />
          <span>{label}</span>
          {isFull && totalSelectedInFull > 0 && (
            <span className="rounded bg-[#0b7a4b] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
              {totalSelectedInFull} marcada{totalSelectedInFull === 1 ? '' : 's'}
            </span>
          )}
        </label>
        <div className="flex items-center gap-2">
          {value.trim() && (
            <button
              type="button"
              onClick={() => {
                setLimitHit(false);
                onChange('');
              }}
              className="inline-flex items-center gap-1 rounded border border-[#fcd34d] bg-white px-2 py-0.5 text-[10px] font-bold text-[#92400e] hover:bg-[#fef3c7]"
            >
              <Trash2 className="h-2.5 w-2.5" aria-hidden="true" />
              <span>Limpiar</span>
            </button>
          )}
          <span
            className={`text-[10px] font-semibold tabular-nums ${
              value.length >= VERIFIER_OBSERVATIONS_MAX_LEN
                ? 'text-[#dc2626]'
                : 'text-[#92400e]/80'
            }`}
          >
            {value.length}/{VERIFIER_OBSERVATIONS_MAX_LEN}
          </span>
        </div>
      </div>

      {/* Date-based presets */}
      <div className={isFull ? 'grid gap-2 sm:grid-cols-2' : ''}>
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#fde68a] bg-white px-2.5 py-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#06143d]">
            <CalendarDays className="h-3.5 w-3.5 text-[#0b7a4b]" aria-hidden="true" />
            Se puede visitar a partir de:
          </span>
          <input
            type="date"
            value={visitDate}
            onChange={(e) => setVisitDate(e.target.value)}
            aria-label="Fecha a partir de la cual se puede visitar"
            className="h-7 rounded-md border border-[#d6dee8] bg-white px-2 text-xs font-semibold text-[#06143d] tabular-nums focus:border-[#0b7a4b] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => handleAddDatePreset(buildVisitFromPresetText(visitDate))}
            className="inline-flex h-7 items-center gap-1 rounded-md bg-[#0b7a4b] px-2.5 text-[11px] font-bold text-white transition-colors hover:bg-[#09623d]"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            <span>Añadir fecha</span>
          </button>
        </div>

        {isFull && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#fde68a] bg-white px-2.5 py-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#06143d]">
              <CalendarDays className="h-3.5 w-3.5 text-[#0073b7]" aria-hidden="true" />
              Entrada disponible desde:
            </span>
            <input
              type="date"
              value={availableDate}
              onChange={(e) => setAvailableDate(e.target.value)}
              aria-label="Fecha desde la que se puede entrar a vivir"
              className="h-7 rounded-md border border-[#d6dee8] bg-white px-2 text-xs font-semibold text-[#06143d] tabular-nums focus:border-[#0073b7] focus:outline-none"
            />
            <button
              type="button"
              onClick={() =>
                handleAddDatePreset(buildAvailableFromPresetText(availableDate))
              }
              className="inline-flex h-7 items-center gap-1 rounded-md bg-[#0073b7] px-2.5 text-[11px] font-bold text-white transition-colors hover:bg-[#005f96]"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>Añadir entrada</span>
            </button>
          </div>
        )}
      </div>

      {/* Quick compact presets (fast flow) OR full categorized options (normal verification only) */}
      {!isFull ? (
        <div className="flex flex-wrap gap-1.5">
          {VERIFIER_OBSERVATION_PRESETS.map((preset) => {
            const isIncluded = isObservationPresetIncluded(value, preset.text);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleTogglePreset(preset.text)}
                aria-pressed={isIncluded}
                className={`inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-[11px] font-bold transition-colors ${
                  isIncluded
                    ? 'border-[#0b7a4b] bg-[#ecfdf5] text-[#065f46]'
                    : 'border-[#d6dee8] bg-white text-[#06143d] hover:border-[#d97706] hover:bg-[#fef3c7]'
                }`}
              >
                {isIncluded ? (
                  <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : (
                  <Plus className="h-3 w-3 shrink-0" aria-hidden="true" />
                )}
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2.5 rounded-lg border border-[#fde68a] bg-white/90 p-3">
          {/* Search + Category filter tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[190px] flex-1">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]"
                aria-hidden="true"
              />
              <input
                type="text"
                role="searchbox"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar opción (mascotas, fianza, pareja, ascensor, nómina...)"
                aria-label="Buscar opciones de observación"
                className="h-8 w-full rounded-lg border border-[#d6dee8] bg-[#f8fafc] pl-8 pr-7 text-[11px] font-semibold text-[#06143d] placeholder:font-normal placeholder:text-[#64748b] focus:border-[#d97706] focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpiar búsqueda de opciones"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#06143d]"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Categorías de observaciones del verificador"
            className="flex flex-wrap gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeGroupId === 'all'}
              onClick={() => setActiveGroupId('all')}
              className={`h-7 rounded-md border px-2.5 text-[11px] font-bold transition-colors ${
                activeGroupId === 'all'
                  ? 'border-[#06143d] bg-[#06143d] text-white'
                  : 'border-[#cbd5e1] bg-[#f8fafc] text-[#334155] hover:bg-[#e2e8f0]/60'
              }`}
            >
              Todas
            </button>
            {VERIFIER_FULL_OBSERVATION_GROUPS.map((group) => {
              const selectedCount = countSelectedInGroup(value, group);
              const isActive = activeGroupId === group.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveGroupId(group.id)}
                  className={`inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-[11px] font-bold transition-colors ${
                    isActive
                      ? 'border-[#d97706] bg-[#d97706] text-white'
                      : selectedCount > 0
                      ? 'border-[#86efac] bg-[#ecfdf5] text-[#065f46] hover:bg-[#dcfce7]'
                      : 'border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#fef3c7]/60'
                  }`}
                >
                  <span>{group.title}</span>
                  {selectedCount > 0 && (
                    <span
                      className={`rounded px-1 text-[10px] font-extrabold tabular-nums ${
                        isActive ? 'bg-white/25 text-white' : 'bg-[#0b7a4b] text-white'
                      }`}
                    >
                      {selectedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Toggleable option groups */}
          <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
            {visibleGroups.length === 0 ? (
              <p className="py-3 text-center text-[11px] font-semibold text-[#64748b]">
                No hay opciones que coincidan con «{searchQuery}».
              </p>
            ) : (
              visibleGroups.map((group) => (
                <div key={group.id} className="space-y-1.5">
                  <p className="text-[10px] font-extrabold tracking-wide text-[#64748b] uppercase">
                    {group.title}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {group.presets.map((preset) => {
                      const isIncluded = isObservationPresetIncluded(value, preset.text);
                      return (
                        <button
                          key={`${group.id}-${preset.id}`}
                          type="button"
                          onClick={() => handleTogglePreset(preset.text)}
                          aria-pressed={isIncluded}
                          className={`inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-[11px] font-bold transition-colors ${
                            isIncluded
                              ? 'border-[#0b7a4b] bg-[#ecfdf5] text-[#065f46]'
                              : 'border-[#d6dee8] bg-white text-[#06143d] hover:border-[#d97706] hover:bg-[#fef3c7]'
                          }`}
                        >
                          {isIncluded ? (
                            <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                          ) : (
                            <Plus className="h-3 w-3 shrink-0" aria-hidden="true" />
                          )}
                          <span>{preset.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {limitHit && (
        <p className="rounded-md border border-[#fca5a5] bg-[#fef2f2] px-2.5 py-1 text-[11px] font-bold text-[#b91c1c]">
          Has alcanzado el límite de {VERIFIER_OBSERVATIONS_MAX_LEN} caracteres. Acorta o quita alguna línea para añadir más.
        </p>
      )}

      <textarea
        id={`${idPrefix}-textarea`}
        rows={isFull ? 4 : 3}
        maxLength={VERIFIER_OBSERVATIONS_MAX_LEN}
        value={value}
        onChange={(e) => {
          setLimitHit(false);
          onChange(e.target.value.slice(0, VERIFIER_OBSERVATIONS_MAX_LEN));
        }}
        placeholder="Pulsa una opción de arriba o escribe aquí las observaciones que se mostrarán en la sección «Observaciones del verificador» del anuncio. Puedes modificar libremente el texto."
        className="w-full rounded-lg border border-[#fcd34d] bg-white px-3 py-2 text-xs leading-relaxed text-[#06143d] placeholder:text-[#94a3b8] focus:border-[#d97706] focus:outline-none"
      />
      <p className="text-[10px] leading-snug text-[#78350f]">
        {isFull
          ? 'Pulsa cualquier opción para añadirla o quitarla. Todo se puede editar libremente y aparecerá visible en la sección «Observaciones del verificador» del anuncio y en el informe.'
          : 'Todo lo que escribas o elijas aquí se puede editar libremente y aparecerá visible en la nueva sección Observaciones del verificador del anuncio y en el informe.'}
      </p>
    </div>
  );
}
