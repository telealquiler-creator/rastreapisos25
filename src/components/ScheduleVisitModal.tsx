import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Download,
  ExternalLink,
  X,
} from 'lucide-react';
import {
  PropertyListing,
  ScheduledVisit,
  VISIT_STATUS_LABELS,
  VisitStatus,
} from '../types';
import {
  formatRastreaReference,
  normalizeSafeListingUrl,
} from '../lib/listingFilters';
import {
  buildGoogleCalendarUrl,
  downloadVisitIcs,
  findConflictingVisits,
  formatVisitDateEs,
  getTomorrowIsoDate,
} from '../lib/visits';

interface ScheduleVisitModalProps {
  open: boolean;
  listing: PropertyListing | null;
  editingVisit?: ScheduledVisit | null;
  existingVisits: ScheduledVisit[];
  onClose: () => void;
  onSave: (visit: ScheduledVisit) => void;
  onOpenCalendarView?: () => void;
}

export function ScheduleVisitModal({
  open,
  listing,
  editingVisit = null,
  existingVisits,
  onClose,
  onSave,
  onOpenCalendarView,
}: ScheduleVisitModalProps) {
  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [date, setDate] = useState(getTomorrowIsoDate);
  const [time, setTime] = useState('18:00');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [status, setStatus] = useState<VisitStatus>('pendiente');
  const [notes, setNotes] = useState('');
  const [savedVisit, setSavedVisit] = useState<ScheduledVisit | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) {
      setSavedVisit(null);
      setError('');
      return;
    }
    setSavedVisit(null);
    setError('');
    if (editingVisit) {
      setTitle(editingVisit.title);
      setAddress(editingVisit.address);
      setCity(editingVisit.city);
      setDate(editingVisit.date);
      setTime(editingVisit.time);
      setDurationMinutes(editingVisit.durationMinutes || 30);
      setStatus(editingVisit.status);
      setNotes(editingVisit.notes || '');
      return;
    }
    if (listing) {
      const ref = formatRastreaReference(listing);
      setTitle(
        `${listing.type} en ${listing.neighborhood || listing.city}`
      );
      setAddress(listing.street || listing.neighborhood || '');
      setCity(listing.city || listing.province || '');
      setDate(getTomorrowIsoDate());
      setTime('18:00');
      setDurationMinutes(30);
      setStatus('pendiente');
      setNotes(`Ref. ${ref}`);
      return;
    }
    setTitle('');
    setAddress('');
    setCity('');
    setDate(getTomorrowIsoDate());
    setTime('18:00');
    setDurationMinutes(30);
    setStatus('pendiente');
    setNotes('');
  }, [open, listing, editingVisit]);

  const conflicts = useMemo(
    () =>
      findConflictingVisits(existingVisits, {
        id: editingVisit?.id,
        date,
        time,
        durationMinutes,
      }),
    [existingVisits, editingVisit?.id, date, time, durationMinutes]
  );

  const buildCandidateVisit = (): ScheduledVisit | null => {
    if (!title.trim()) {
      setError('Indica un título o vivienda para la visita.');
      return null;
    }
    if (!date || !time) {
      setError('Selecciona fecha y hora para la visita.');
      return null;
    }
    const nowIso = new Date().toISOString();
    const ref =
      editingVisit?.listingRef ||
      (listing ? formatRastreaReference(listing) : 'Manual');
    return {
      id: editingVisit?.id || `vis-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      listingId: editingVisit?.listingId || listing?.id || `manual-${Date.now()}`,
      listingRef: ref,
      title: title.trim(),
      address: address.trim(),
      city: city.trim(),
      price: editingVisit?.price ?? listing?.price ?? 0,
      phone: editingVisit?.phone ?? listing?.phoneFull ?? '',
      listingUrl:
        editingVisit?.listingUrl ??
        (listing ? normalizeSafeListingUrl(listing.listingUrl) : ''),
      date,
      time,
      durationMinutes,
      status,
      notes: notes.trim(),
      createdAt: editingVisit?.createdAt || nowIso,
      updatedAt: nowIso,
    };
  };

  const previewVisit = useMemo<ScheduledVisit | null>(() => {
    if (!date || !time) return null;
    const ref =
      editingVisit?.listingRef ||
      (listing ? formatRastreaReference(listing) : 'Manual');
    return {
      id: editingVisit?.id || 'preview',
      listingId: editingVisit?.listingId || listing?.id || 'manual',
      listingRef: ref,
      title: title.trim() || 'Visita a vivienda',
      address: address.trim(),
      city: city.trim(),
      price: editingVisit?.price ?? listing?.price ?? 0,
      phone: editingVisit?.phone ?? listing?.phoneFull ?? '',
      listingUrl:
        editingVisit?.listingUrl ??
        (listing ? normalizeSafeListingUrl(listing.listingUrl) : ''),
      date,
      time,
      durationMinutes,
      status,
      notes: notes.trim(),
      createdAt: '',
      updatedAt: '',
    };
  }, [editingVisit, listing, title, address, city, date, time, durationMinutes, status, notes]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const visit = buildCandidateVisit();
    if (!visit) return;
    onSave(visit);
    setSavedVisit(visit);
    setError('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06143d]/55 p-3 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-visit-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#dce3ec] bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#e2e8f0] pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#eff6ff] text-[#1d4ed8]">
              <CalendarPlus className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="schedule-visit-title"
                className="font-display text-base font-extrabold text-[#06143d]"
              >
                {editingVisit ? 'Editar / reprogramar visita' : 'Agendar visita'}
              </h2>
              <p className="text-xs text-[#64748b]">
                Guárdala en tu calendario de RastreaPisos y llévala con 1 clic a tu
                Google Calendar para ver si te coincide con otra cita.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-md p-1 text-[#64748b] hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {savedVisit ? (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-[#9ae0be] bg-[#ecfdf5] p-4 text-xs text-[#065f46]">
              <p className="flex items-center gap-1.5 text-sm font-extrabold">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Visita guardada en tu calendario</span>
              </p>
              <p className="mt-1.5 font-semibold">
                {savedVisit.title} · {formatVisitDateEs(savedVisit.date)} a las{' '}
                {savedVisit.time} ({savedVisit.durationMinutes} min)
              </p>
              <p className="mt-1 opacity-85">
                Ahora añádela con un clic a tu calendario personal para comprobar si
                tienes otra cita a esa misma hora y ajustarla si hace falta.
              </p>
            </div>

            <div className="space-y-2">
              <a
                href={buildGoogleCalendarUrl(savedVisit)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-4 text-sm font-extrabold text-white transition-colors hover:bg-[#1d4ed8]"
              >
                <Calendar className="h-4 w-4" />
                <span>Añadir a Google Calendar (1 clic)</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>

              <button
                type="button"
                onClick={() => downloadVisitIcs(savedVisit)}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#cfd6df] bg-white px-4 text-xs font-bold text-[#0f2342] hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                <span>Descargar archivo .ics (Apple Calendar / Outlook)</span>
              </button>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#e2e8f0] pt-3">
              {onOpenCalendarView && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCalendarView();
                  }}
                  className="h-9 rounded-lg border border-[#06143d] px-4 text-xs font-bold text-[#06143d] hover:bg-slate-50"
                >
                  Ver mi calendario
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-lg bg-[#06143d] px-4 text-xs font-extrabold text-white hover:bg-[#102766]"
              >
                Listo
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                Vivienda / Título
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej: Habitación en Ruzafa"
                className="h-9 w-full rounded-lg border border-[#cfd6df] px-3 text-xs font-semibold text-[#06143d]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                  Dirección / Zona
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Calle o barrio"
                  className="h-9 w-full rounded-lg border border-[#cfd6df] px-3 text-xs text-[#06143d]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                  Ciudad
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Ciudad"
                  className="h-9 w-full rounded-lg border border-[#cfd6df] px-3 text-xs text-[#06143d]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                  Fecha
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[#cfd6df] px-2.5 text-xs font-semibold text-[#06143d] tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                  Hora
                </label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[#cfd6df] px-2.5 text-xs font-semibold text-[#06143d] tabular-nums"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                  Duración
                </label>
                <select
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="h-9 w-full rounded-lg border border-[#cfd6df] bg-white px-2.5 text-xs text-[#06143d]"
                >
                  <option value={15}>15 min</option>
                  <option value={30}>30 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>1 hora</option>
                  <option value={90}>1 h 30 min</option>
                </select>
              </div>
            </div>

            {conflicts.length > 0 && (
              <div className="rounded-lg border border-[#fcd34d] bg-[#fffbeb] px-3 py-2.5 text-xs text-[#92400e]">
                <p className="flex items-center gap-1.5 font-extrabold">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    ¡Coincide con {conflicts.length}{' '}
                    {conflicts.length === 1 ? 'visita' : 'visitas'} en tu calendario!
                  </span>
                </p>
                <ul className="mt-1 list-disc pl-5 text-[11px]">
                  {conflicts.map((c) => (
                    <li key={c.id}>
                      {c.time} ({c.durationMinutes} min) · {c.title}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                  Estado
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as VisitStatus)}
                  className="h-9 w-full rounded-lg border border-[#cfd6df] bg-white px-2.5 text-xs font-semibold text-[#06143d]"
                >
                  {(Object.keys(VISIT_STATUS_LABELS) as VisitStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {VISIT_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                  Notas (timbre, contacto...)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej: Llamar al llegar"
                  className="h-9 w-full rounded-lg border border-[#cfd6df] px-3 text-xs text-[#06143d]"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs font-semibold text-[#b91c1c]">{error}</p>
            )}

            <div className="space-y-2 border-t border-[#e2e8f0] pt-3">
              <button
                type="submit"
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#06143d] px-4 text-xs font-extrabold text-white hover:bg-[#102766]"
              >
                <CalendarPlus className="h-4 w-4" />
                <span>
                  {editingVisit
                    ? 'Guardar cambios en mi calendario'
                    : 'Guardar visita en mi calendario'}
                </span>
              </button>

              {previewVisit && (
                <a
                  href={buildGoogleCalendarUrl(previewVisit)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    const built = buildCandidateVisit();
                    if (built) onSave(built);
                  }}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-4 text-xs font-extrabold text-white transition-colors hover:bg-[#1d4ed8]"
                >
                  <Calendar className="h-4 w-4" />
                  <span>Guardar y abrir Google Calendar (1 clic)</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
