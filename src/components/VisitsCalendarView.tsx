import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  ExternalLink,
  MapPin,
  Trash2,
} from 'lucide-react';
import {
  ScheduledVisit,
  VISIT_STATUS_LABELS,
  VisitStatus,
} from '../types';
import {
  buildGoogleCalendarUrl,
  downloadVisitIcs,
  findConflictingVisits,
  formatVisitDateEs,
} from '../lib/visits';
import { SectionHelpButton } from './SectionHelpButton';

interface VisitsCalendarViewProps {
  visits: ScheduledVisit[];
  isAgendaMode?: boolean;
  onBackToSearch: () => void;
  onNewManualVisit: () => void;
  onEditVisit: (visit: ScheduledVisit) => void;
  onDeleteVisit: (visitId: string) => void;
  onUpdateVisitStatus: (visitId: string, status: VisitStatus) => void;
  onOpenHelp?: () => void;
}

const WEEKDAYS_ES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MONTHS_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const STATUS_BADGE_CLASS: Record<VisitStatus, string> = {
  pendiente: 'bg-[#fef3c7] text-[#92400e]',
  confirmada: 'bg-[#ecfdf5] text-[#065f46]',
  realizada: 'bg-[#eff6ff] text-[#1d4ed8]',
  cancelada: 'bg-slate-100 text-slate-500 line-through',
};

function toDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(
    2,
    '0'
  )}`;
}

export function VisitsCalendarView({
  visits,
  isAgendaMode = false,
  onBackToSearch,
  onNewManualVisit,
  onEditVisit,
  onDeleteVisit,
  onUpdateVisitStatus,
  onOpenHelp,
}: VisitsCalendarViewProps) {
  const today = useMemo(() => new Date(), []);
  const todayKey = toDateKey(today.getFullYear(), today.getMonth(), today.getDate());

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<string>('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const visitsByDate = useMemo(() => {
    const map = new Map<string, ScheduledVisit[]>();
    for (const v of visits) {
      const list = map.get(v.date) || [];
      list.push(v);
      map.set(v.date, list);
    }
    for (const [k, list] of map.entries()) {
      map.set(
        k,
        list.sort((a, b) => a.time.localeCompare(b.time))
      );
    }
    return map;
  }, [visits]);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = (firstOfMonth.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: { day: number | null; dateKey: string | null }[] = [];
    for (let i = 0; i < startWeekday; i += 1) {
      cells.push({ day: null, dateKey: null });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({ day: d, dateKey: toDateKey(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const displayedVisits = useMemo(() => {
    const base = selectedDay ? visitsByDate.get(selectedDay) || [] : visits;
    return base
      .slice()
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  }, [selectedDay, visitsByDate, visits]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dce3ec] bg-white p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
            <Calendar className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-display text-xl font-extrabold text-[#06143d]">
              {isAgendaMode ? 'Mi agenda' : 'Mi calendario de visitas'}
            </h1>
            <p className="mt-0.5 text-xs text-[#5c6f84]">
              {isAgendaMode
                ? 'Aquí podrás organizar tus eventos, citas, visitas o tareas relacionadas con la red.'
                : 'Organiza tus citas aquí y añádelas con 1 clic a tu Google Calendar, Apple Calendar u Outlook para detectar coincidencias con otros planes.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isAgendaMode && (
            <button
              type="button"
              onClick={onBackToSearch}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#cfd6df] bg-white px-3 text-xs font-bold text-[#0f2342] hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Volver al listado</span>
            </button>
          )}
          {onOpenHelp && (
            <SectionHelpButton
              tourId="agenda"
              onClick={onOpenHelp}
              label="Ver recorrido de ayuda para Agenda"
            />
          )}
          <button
            type="button"
            data-tour="visits-new-btn"
            onClick={onNewManualVisit}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#06143d] px-3.5 text-xs font-extrabold text-white hover:bg-[#102766]"
          >
            <CalendarPlus className="h-4 w-4" />
            <span>{isAgendaMode ? 'Nuevo evento' : 'Nueva visita'}</span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Monthly calendar grid */}
        <section
          data-tour="visits-calendar-grid"
          className="rounded-2xl border border-[#dce3ec] bg-white p-4 lg:col-span-7"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-extrabold text-[#06143d]">
              {MONTHS_ES[viewMonth]} {viewYear}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Mes anterior"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#dce3ec] text-[#0f2342] hover:bg-slate-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewYear(today.getFullYear());
                  setViewMonth(today.getMonth());
                  setSelectedDay('');
                }}
                className="h-8 rounded-lg border border-[#dce3ec] px-2.5 text-xs font-bold text-[#0f2342] hover:bg-slate-50"
              >
                Hoy
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Mes siguiente"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#dce3ec] text-[#0f2342] hover:bg-slate-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-[#64748b]">
            {WEEKDAYS_ES.map((d) => (
              <div key={d} className="py-1.5">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell.day || !cell.dateKey) {
                return <div key={`empty-${idx}`} className="h-14 rounded-lg bg-slate-50/40" />;
              }
              const dayVisits = visitsByDate.get(cell.dateKey) || [];
              const activeCount = dayVisits.filter((v) => v.status !== 'cancelada').length;
              const isToday = cell.dateKey === todayKey;
              const isSelected = cell.dateKey === selectedDay;
              const hasOverlap = dayVisits.some(
                (v) =>
                  v.status !== 'cancelada' &&
                  findConflictingVisits(dayVisits, v).length > 0
              );

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() =>
                    setSelectedDay((prev) => (prev === cell.dateKey ? '' : cell.dateKey!))
                  }
                  className={`flex h-14 flex-col items-center justify-between rounded-lg border p-1.5 text-xs transition-colors ${
                    isSelected
                      ? 'border-[#2563eb] bg-[#eff6ff] text-[#1d4ed8]'
                      : isToday
                      ? 'border-[#06143d] bg-white font-extrabold text-[#06143d]'
                      : 'border-[#eef2f6] bg-white text-[#0f2342] hover:bg-slate-50'
                  }`}
                >
                  <span className="tabular-nums">{cell.day}</span>
                  {activeCount > 0 && (
                    <span
                      className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-extrabold text-white tabular-nums ${
                        hasOverlap ? 'bg-[#d97706]' : 'bg-[#0b7a4b]'
                      }`}
                    >
                      {activeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Visit list */}
        <section className="rounded-2xl border border-[#dce3ec] bg-white p-4 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-extrabold text-[#06143d]">
              {selectedDay
                ? isAgendaMode
                  ? `Citas y tareas del ${formatVisitDateEs(selectedDay)}`
                  : `Visitas del ${formatVisitDateEs(selectedDay)}`
                : isAgendaMode
                ? `Todas las citas, eventos, visitas, tareas, etc... (${visits.length})`
                : `Todas las visitas (${visits.length})`}
            </h2>
            {selectedDay && (
              <button
                type="button"
                onClick={() => setSelectedDay('')}
                className="text-xs font-bold text-[#2563eb] hover:underline"
              >
                {isAgendaMode ? 'Ver todas' : 'Ver todas'}
              </button>
            )}
          </div>

          {displayedVisits.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#cbd5e1] p-6 text-center text-xs text-[#64748b]">
              {selectedDay
                ? isAgendaMode
                  ? 'No tienes citas, eventos, visitas ni tareas programadas este día.'
                  : 'No tienes visitas programadas este día.'
                : isAgendaMode
                ? 'Todavía no has agendado ninguna cita, evento, visita ni tarea. Pulsa «Nuevo evento» arriba.'
                : 'Todavía no has agendado ninguna visita. Pulsa «Agendar visita» en cualquier anuncio o «Nueva visita» arriba.'}
            </p>
          ) : (
            <div className="max-h-[460px] space-y-3 overflow-y-auto pr-1">
              {displayedVisits.map((visit) => {
                const conflicts = findConflictingVisits(visits, visit);
                return (
                  <article
                    key={visit.id}
                    className={`rounded-xl border p-3.5 text-xs ${
                      conflicts.length > 0 && visit.status !== 'cancelada'
                        ? 'border-[#fcd34d] bg-[#fffbeb]'
                        : 'border-[#dce3ec] bg-[#f8fafc]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-extrabold text-[#06143d]">{visit.title}</p>
                        <p className="mt-0.5 font-semibold text-[#2563eb] tabular-nums">
                          {formatVisitDateEs(visit.date)} · {visit.time} ({visit.durationMinutes} min)
                        </p>
                      </div>
                      <select
                        value={visit.status}
                        onChange={(e) =>
                          onUpdateVisitStatus(visit.id, e.target.value as VisitStatus)
                        }
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE_CLASS[visit.status]}`}
                      >
                        {(Object.keys(VISIT_STATUS_LABELS) as VisitStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {VISIT_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>

                    {(visit.address || visit.city) && (
                      <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[#5c6f84]">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {[visit.address, visit.city].filter(Boolean).join(', ')}
                        </span>
                      </p>
                    )}

                    {visit.notes && (
                      <p className="mt-1 text-[11px] text-[#475569]">{visit.notes}</p>
                    )}

                    {conflicts.length > 0 && visit.status !== 'cancelada' && (
                      <p className="mt-1.5 flex items-center gap-1 text-[11px] font-bold text-[#b45309]">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          Coincide con {conflicts.map((c) => c.title).join(', ')}
                        </span>
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#e2e8f0] pt-2.5">
                      <a
                        href={buildGoogleCalendarUrl(visit)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-[#2563eb] px-2.5 text-[11px] font-extrabold text-white hover:bg-[#1d4ed8]"
                      >
                        <Calendar className="h-3 w-3" />
                        <span>Google Calendar</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => downloadVisitIcs(visit)}
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-[#cfd6df] bg-white px-2 text-[11px] font-bold text-[#0f2342] hover:bg-slate-50"
                      >
                        <Download className="h-3 w-3" />
                        <span>.ics</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditVisit(visit)}
                        aria-label={isAgendaMode ? 'Editar evento' : 'Editar visita'}
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-[#cfd6df] bg-white px-2 text-[11px] font-bold text-[#0f2342] hover:bg-slate-50"
                      >
                        <Edit3 className="h-3 w-3" />
                        <span>Editar</span>
                      </button>
                      {pendingDeleteId === visit.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteVisit(visit.id);
                            setPendingDeleteId(null);
                          }}
                          className="h-7 rounded-md bg-[#dc2626] px-2 text-[11px] font-bold text-white"
                        >
                          Sí
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(visit.id)}
                          aria-label={isAgendaMode ? 'Eliminar evento' : 'Eliminar visita'}
                          className="ml-auto flex h-7 w-7 items-center justify-center rounded-md border border-[#fecaca] bg-white text-[#b91c1c] hover:bg-[#fef2f2]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
