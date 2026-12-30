import { FormEvent, useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  PackagePlus,
  PauseCircle,
  PlayCircle,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  ListingVerificationRecord,
  PropertyListing,
  VerifiedPack,
} from '../types';
import { formatRastreaReference } from '../lib/listingFilters';
import { formatEur } from '../lib/store';
import {
  getVerifiedListingsList,
  resolvePackListingIds,
} from '../lib/verifiedPacks';

interface VerifiedPacksManagerProps {
  allListings: PropertyListing[];
  verifications: Record<string, ListingVerificationRecord>;
  packs: VerifiedPack[];
  onSavePack: (pack: VerifiedPack) => void;
  onDeletePack: (packId: string) => void;
  onTogglePackActive: (packId: string) => void;
}

export function VerifiedPacksManager({
  allListings,
  verifications,
  packs,
  onSavePack,
  onDeletePack,
  onTogglePackActive,
}: VerifiedPacksManagerProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingPackId, setEditingPackId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [priceInput, setPriceInput] = useState('4.50');
  const [mode, setMode] = useState<'auto_today' | 'manual'>('auto_today');
  const [countInput, setCountInput] = useState('5');
  const [provinceFilter, setProvinceFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showAllVerifiedInManual, setShowAllVerifiedInManual] = useState(false);
  const [formError, setFormError] = useState('');

  const verifiedTodayEntries = useMemo(
    () =>
      getVerifiedListingsList(allListings, verifications, {
        onlyToday: true,
        onlyPublished: true,
      }),
    [allListings, verifications]
  );

  const manualCandidateEntries = useMemo(
    () =>
      getVerifiedListingsList(allListings, verifications, {
        onlyToday: !showAllVerifiedInManual,
        onlyPublished: !showAllVerifiedInManual,
      }),
    [allListings, verifications, showAllVerifiedInManual]
  );

  const availableProvinces = useMemo(() => {
    const set = new Set<string>();
    for (const e of verifiedTodayEntries) {
      if (e.listing.province) set.add(e.listing.province);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [verifiedTodayEntries]);

  const resetForm = () => {
    setEditingPackId(null);
    setName('');
    setDescription('');
    setPriceInput('4.50');
    setMode('auto_today');
    setCountInput('5');
    setProvinceFilter('');
    setSelectedIds([]);
    setShowAllVerifiedInManual(false);
    setFormError('');
  };

  const openCreate = () => {
    resetForm();
    const suggestedCount = Math.max(1, Math.min(5, verifiedTodayEntries.length || 5));
    setCountInput(String(suggestedCount));
    setName(`Pack ${suggestedCount} anuncios verificados hoy`);
    setFormOpen(true);
  };

  const openEdit = (pack: VerifiedPack) => {
    setEditingPackId(pack.id);
    setName(pack.name);
    setDescription(pack.description);
    setPriceInput(pack.price.toFixed(2));
    setMode(pack.mode);
    setCountInput(String(pack.count));
    setProvinceFilter(pack.provinceFilter || '');
    setSelectedIds(pack.listingIds);
    setShowAllVerifiedInManual(false);
    setFormError('');
    setFormOpen(true);
  };

  const toggleListingSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const parsedPrice = Number(priceInput.replace(',', '.'));
    const parsedCount = Math.max(1, Math.min(50, Math.floor(Number(countInput) || 0)));

    if (!trimmedName) {
      setFormError('Escribe un nombre para el pack.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0.5 || parsedPrice > 500) {
      setFormError('Indica un precio válido entre 0,50 € y 500 €.');
      return;
    }
    if (mode === 'manual' && selectedIds.length === 0) {
      setFormError('Selecciona al menos un anuncio verificado para el pack manual.');
      return;
    }

    const nowIso = new Date().toISOString();
    const existing = editingPackId ? packs.find((p) => p.id === editingPackId) : null;
    const pack: VerifiedPack = {
      id: existing?.id || `vpack-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName,
      description:
        description.trim() ||
        (mode === 'auto_today'
          ? `Acceso de pago único a ${parsedCount} anuncios comprobados hoy.`
          : `Acceso de pago único a ${selectedIds.length} anuncios verificados seleccionados.`),
      price: Number(parsedPrice.toFixed(2)),
      count: mode === 'manual' ? selectedIds.length : parsedCount,
      listingIds: mode === 'manual' ? selectedIds : [],
      mode,
      provinceFilter: mode === 'auto_today' ? provinceFilter.trim() : '',
      active: existing ? existing.active : true,
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    onSavePack(pack);
    setFormOpen(false);
    resetForm();
  };

  return (
    <div className="rounded-xl border border-[#dce3ec] bg-[#f8fafc] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#06143d]">
            <ShieldCheck className="h-4 w-4 text-[#0b7a4b]" />
            <span>Packs de anuncios verificados hoy ({packs.length})</span>
          </h3>
          <p className="mt-0.5 text-xs text-[#5c6f84]">
            Crea lotes para vender un número concreto de anuncios verificados hoy a un
            precio único. Aparecerán automáticamente en la Tienda. ({verifiedTodayEntries.length}{' '}
            {verifiedTodayEntries.length === 1
              ? 'anuncio publicado verificado hoy'
              : 'anuncios publicados verificados hoy'}
            ).
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#ff4d36] px-3.5 text-xs font-extrabold text-white transition-colors hover:bg-[#e63e28]"
        >
          <PackagePlus className="h-4 w-4" />
          <span>Crear pack verificado</span>
        </button>
      </div>

      {/* Inline creation / editing form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 space-y-4 rounded-xl border border-[#cbd5e1] bg-white p-4 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-2.5">
            <h4 className="text-xs font-extrabold text-[#06143d]">
              {editingPackId ? 'Editar pack verificado' : 'Nuevo pack de anuncios verificados hoy'}
            </h4>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                resetForm();
              }}
              aria-label="Cerrar formulario"
              className="rounded-md p-1 text-[#64748b] hover:bg-slate-100 hover:text-[#06143d]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                Nombre del pack
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Pack 5 habitaciones verificadas hoy"
                className="h-9 w-full rounded-lg border border-[#cfd6df] px-3 text-xs text-[#06143d] focus:border-[#06143d] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                Precio único (€ IVA incl.)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.50"
                max="500"
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#cfd6df] px-3 text-xs font-bold text-[#06143d] tabular-nums focus:border-[#06143d] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-[#475569]">
              Descripción breve (opcional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej: Acceso de pago único con capturas reales y teléfonos comprobados hoy."
              className="h-9 w-full rounded-lg border border-[#cfd6df] px-3 text-xs text-[#06143d] focus:border-[#06143d] focus:outline-none"
            />
          </div>

          {/* Mode selector */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode('auto_today')}
              className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                mode === 'auto_today'
                  ? 'border-[#0b7a4b] bg-[#ecfdf5] font-bold text-[#065f46]'
                  : 'border-[#dce3ec] bg-white text-[#475569] hover:bg-slate-50'
              }`}
            >
              <span className="block">Automático (verificados hoy)</span>
              <span className="mt-0.5 block text-[11px] font-normal opacity-80">
                Toma automáticamente los N últimos anuncios verificados hoy.
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMode('manual')}
              className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                mode === 'manual'
                  ? 'border-[#0b7a4b] bg-[#ecfdf5] font-bold text-[#065f46]'
                  : 'border-[#dce3ec] bg-white text-[#475569] hover:bg-slate-50'
              }`}
            >
              <span className="block">Manual (elegir anuncios exactos)</span>
              <span className="mt-0.5 block text-[11px] font-normal opacity-80">
                Marca manualmente los anuncios verificados incluidos.
              </span>
            </button>
          </div>

          {mode === 'auto_today' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                  Número de anuncios verificados hoy
                </label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={countInput}
                  onChange={(e) => setCountInput(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[#cfd6df] px-3 text-xs font-bold text-[#06143d] tabular-nums focus:border-[#06143d] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                  Provincia (opcional)
                </label>
                <select
                  value={provinceFilter}
                  onChange={(e) => setProvinceFilter(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-xs text-[#06143d] focus:border-[#06143d] focus:outline-none"
                >
                  <option value="">Todas las provincias</option>
                  {availableProvinces.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-bold text-[#475569]">
                  Selecciona anuncios ({selectedIds.length} seleccionados)
                </p>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[#475569]">
                  <input
                    type="checkbox"
                    checked={showAllVerifiedInManual}
                    onChange={(e) => setShowAllVerifiedInManual(e.target.checked)}
                    className="rounded border-[#cbd5e1]"
                  />
                  <span>Mostrar también verificados de otros días</span>
                </label>
              </div>

              {manualCandidateEntries.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#cbd5e1] p-3 text-center text-xs text-[#64748b]">
                  No hay anuncios verificados hoy todavía. Verifica algunos en el Panel
                  de Verificador o activa «Mostrar también verificados de otros días».
                </p>
              ) : (
                <div className="max-h-56 divide-y divide-[#f1f5f9] overflow-y-auto rounded-lg border border-[#e2e8f0]">
                  {manualCandidateEntries.map(({ listing, verification, isToday }) => {
                    const checked = selectedIds.includes(listing.id);
                    return (
                      <button
                        key={listing.id}
                        type="button"
                        onClick={() => toggleListingSelection(listing.id)}
                        className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-xs transition-colors ${
                          checked ? 'bg-[#ecfdf5]' : 'bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              checked
                                ? 'border-[#0b7a4b] bg-[#0b7a4b] text-white'
                                : 'border-[#cbd5e1] bg-white'
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-[#06143d]">
                              {formatRastreaReference(listing)} · {listing.type} en{' '}
                              {listing.neighborhood || listing.city}
                            </p>
                            <p className="text-[11px] text-[#64748b] tabular-nums">
                              {listing.price} €/mes · {isToday ? 'Hoy' : 'Otro día'} ·{' '}
                              {new Date(verification.verifiedAt).toLocaleTimeString('es-ES', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 font-semibold text-[#0b7a4b]">
                          {verification.status === 'publicado' ? 'Publicado' : verification.status}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {formError && (
            <p className="rounded-lg bg-[#fef2f2] px-3 py-2 text-xs font-semibold text-[#b91c1c]">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                resetForm();
              }}
              className="h-9 rounded-lg border border-[#cfd6df] bg-white px-4 text-xs font-semibold text-[#0f2342] hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-9 rounded-lg bg-[#06143d] px-4 text-xs font-extrabold text-white hover:bg-[#102766]"
            >
              {editingPackId ? 'Guardar cambios' : 'Publicar pack en la Tienda'}
            </button>
          </div>
        </form>
      )}

      {/* Existing packs list */}
      {packs.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-[#cbd5e1] bg-white p-4 text-center text-xs text-[#64748b]">
          Todavía no hay packs de anuncios verificados creados. Pulsa «Crear pack
          verificado» para ofrecer lotes a tus usuarios.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {packs.map((pack) => {
            const resolvedIds = resolvePackListingIds(pack, allListings, verifications);
            const effectiveCount = resolvedIds.length;
            const unitPrice =
              effectiveCount > 0 ? pack.price / effectiveCount : pack.price / Math.max(1, pack.count);

            return (
              <div
                key={pack.id}
                className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                  pack.active
                    ? 'border-[#dce3ec] bg-white'
                    : 'border-dashed border-[#cbd5e1] bg-slate-50 opacity-80'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-[#06143d]">
                        {pack.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#64748b]">
                        {pack.mode === 'auto_today'
                          ? `Automático · Objetivo: ${pack.count} verificados hoy${
                              pack.provinceFilter ? ` (${pack.provinceFilter})` : ''
                            }`
                          : `Manual · ${pack.listingIds.length} anuncios seleccionados`}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        pack.active
                          ? 'bg-[#ecfdf5] text-[#0b7a4b]'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {pack.active ? 'Activo' : 'Pausado'}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-[#475569]">{pack.description}</p>

                  <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular-nums">
                    <span className="font-display text-xl font-extrabold text-[#06143d]">
                      {formatEur(pack.price)}
                    </span>
                    <span className="text-[11px] font-semibold text-[#0b7a4b]">
                      {formatEur(unitPrice)} / anuncio
                    </span>
                    <span className="text-[11px] text-[#64748b]">
                      · Disponibles ahora: <strong>{effectiveCount}</strong>
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-end gap-1.5 border-t border-[#f1f5f9] pt-2.5">
                  <button
                    type="button"
                    onClick={() => onTogglePackActive(pack.id)}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[#d6dee8] bg-white px-2.5 text-[11px] font-bold text-[#0f2342] hover:bg-slate-50"
                  >
                    {pack.active ? (
                      <>
                        <PauseCircle className="h-3.5 w-3.5 text-amber-600" />
                        <span>Pausar</span>
                      </>
                    ) : (
                      <>
                        <PlayCircle className="h-3.5 w-3.5 text-[#0b7a4b]" />
                        <span>Activar</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(pack)}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[#d6dee8] bg-white px-2.5 text-[11px] font-bold text-[#0f2342] hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePack(pack.id)}
                    aria-label={`Eliminar pack ${pack.name}`}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[#fecaca] bg-white px-2.5 text-[11px] font-bold text-[#b91c1c] hover:bg-[#fef2f2]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Eliminar</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
