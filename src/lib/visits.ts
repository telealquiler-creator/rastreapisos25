import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { ScheduledVisit } from '../types';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const VISITS_STORAGE_PREFIX = 'rastreapisos_scheduled_visits_v1:';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getTomorrowIsoDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function formatVisitDateEs(dateStr: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (!m) return dateStr;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function formatVisitShortDateEs(dateStr: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (!m) return dateStr;
  return `${m[3]}/${m[2]}`;
}

function toCompactLocalDateTime(dateStr: string, timeStr: string, addMinutes = 0): string {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  const tm = /^(\d{2}):(\d{2})$/.exec((timeStr || '').trim());
  const y = dm ? Number(dm[1]) : new Date().getFullYear();
  const mo = dm ? Number(dm[2]) - 1 : new Date().getMonth();
  const day = dm ? Number(dm[3]) : new Date().getDate();
  const hh = tm ? Number(tm[1]) : 18;
  const mm = tm ? Number(tm[2]) : 0;
  const dt = new Date(y, mo, day, hh, mm + addMinutes, 0);
  return `${dt.getFullYear()}${pad2(dt.getMonth() + 1)}${pad2(dt.getDate())}T${pad2(
    dt.getHours()
  )}${pad2(dt.getMinutes())}00`;
}

function parseVisitRangeMs(dateStr: string, timeStr: string, durationMinutes: number): [number, number] | null {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  const tm = /^(\d{2}):(\d{2})$/.exec((timeStr || '').trim());
  if (!dm || !tm) return null;
  const start = new Date(
    Number(dm[1]),
    Number(dm[2]) - 1,
    Number(dm[3]),
    Number(tm[1]),
    Number(tm[2]),
    0
  ).getTime();
  const dur = Math.max(15, durationMinutes || 30);
  return [start, start + dur * 60_000];
}

export function findConflictingVisits(
  visits: ScheduledVisit[],
  candidate: { id?: string; date: string; time: string; durationMinutes: number }
): ScheduledVisit[] {
  const range = parseVisitRangeMs(
    candidate.date,
    candidate.time,
    candidate.durationMinutes
  );
  if (!range) return [];
  const [cStart, cEnd] = range;

  return visits.filter((v) => {
    if (v.id === candidate.id) return false;
    if (v.status === 'cancelada') return false;
    if (v.date !== candidate.date) return false;
    const vr = parseVisitRangeMs(v.date, v.time, v.durationMinutes);
    if (!vr) return false;
    return cStart < vr[1] && cEnd > vr[0];
  });
}

export function buildGoogleCalendarUrl(visit: ScheduledVisit): string {
  const start = toCompactLocalDateTime(visit.date, visit.time, 0);
  const end = toCompactLocalDateTime(
    visit.date,
    visit.time,
    Math.max(15, visit.durationMinutes || 30)
  );
  const summary = `Visita: ${visit.title} (${visit.listingRef})`;
  const location = [visit.address, visit.city].filter(Boolean).join(', ');
  const detailsParts = [
    `Referencia RastreaPisos: ${visit.listingRef}`,
    `Precio: ${visit.price} €/mes`,
    visit.phone ? `Teléfono: ${visit.phone}` : '',
    visit.listingUrl ? `Anuncio: ${visit.listingUrl}` : '',
    visit.notes ? `Notas: ${visit.notes}` : '',
  ].filter(Boolean);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: summary,
    dates: `${start}/${end}`,
    details: detailsParts.join('\n'),
    location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcsText(value: string): string {
  return (value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function downloadVisitIcs(visit: ScheduledVisit): void {
  const start = toCompactLocalDateTime(visit.date, visit.time, 0);
  const end = toCompactLocalDateTime(
    visit.date,
    visit.time,
    Math.max(15, visit.durationMinutes || 30)
  );
  const nowStamp = toCompactLocalDateTime(
    `${new Date().getFullYear()}-${pad2(new Date().getMonth() + 1)}-${pad2(new Date().getDate())}`,
    `${pad2(new Date().getHours())}:${pad2(new Date().getMinutes())}`,
    0
  );
  const summary = `Visita: ${visit.title} (${visit.listingRef})`;
  const location = [visit.address, visit.city].filter(Boolean).join(', ');
  const description = [
    `Referencia: ${visit.listingRef}`,
    `Precio: ${visit.price} €/mes`,
    visit.phone ? `Teléfono: ${visit.phone}` : '',
    visit.listingUrl ? `Anuncio: ${visit.listingUrl}` : '',
    visit.notes ? `Notas: ${visit.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//RastreaPisos//Visitas//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${visit.id}@rastreapisos`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `visita-${visit.listingRef || visit.id}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function loadScheduledVisits(userKey: string): ScheduledVisit[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`${VISITS_STORAGE_PREFIX}${userKey || 'guest'}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveScheduledVisits(userKey: string, visits: ScheduledVisit[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${VISITS_STORAGE_PREFIX}${userKey || 'guest'}`,
      JSON.stringify(visits.slice(0, 500))
    );
  } catch {
    // ignore storage errors
  }
}


function sanitizeVisitId(raw: string): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned || `visit-${Date.now()}`;
}

function canSyncVisits(userId: string): boolean {
  const current = auth.currentUser;
  return Boolean(current && current.uid === userId && current.emailVerified);
}

function buildVisitPayload(userId: string, visit: ScheduledVisit) {
  const id = sanitizeVisitId(visit.id);
  const status =
    visit.status === 'confirmada' ||
    visit.status === 'realizada' ||
    visit.status === 'cancelada'
      ? visit.status
      : 'pendiente';
  return {
    ownerId: userId,
    id,
    listingId: (visit.listingId || '').slice(0, 128),
    listingRef: (visit.listingRef || '').slice(0, 60),
    title: (visit.title || 'Visita').slice(0, 200),
    address: (visit.address || '').slice(0, 240),
    city: (visit.city || '').slice(0, 120),
    price: Number.isFinite(visit.price) ? Math.max(0, Math.min(1000000, visit.price)) : 0,
    phone: (visit.phone || '').slice(0, 40),
    listingUrl: (visit.listingUrl || '').slice(0, 500),
    date: (visit.date || '').slice(0, 20),
    time: (visit.time || '').slice(0, 10),
    durationMinutes: Number.isFinite(visit.durationMinutes)
      ? Math.max(15, Math.min(480, Math.round(visit.durationMinutes)))
      : 30,
    status,
    notes: (visit.notes || '').slice(0, 1000),
    createdAtText: (visit.createdAt || new Date().toISOString()).slice(0, 40),
    updatedAtText: (visit.updatedAt || new Date().toISOString()).slice(0, 40),
    updatedAtServer: serverTimestamp(),
  };
}

export async function loadScheduledVisitsFromFirestore(
  userId: string,
  fallbackLocal: ScheduledVisit[] = []
): Promise<ScheduledVisit[]> {
  if (!canSyncVisits(userId)) return fallbackLocal;
  const path = `users/${userId}/visits`;
  try {
    const snap = await getDocs(query(collection(db, 'users', userId, 'visits'), limit(300)));
    if (snap.empty) {
      if (fallbackLocal.length > 0) {
        const batch = writeBatch(db);
        for (const v of fallbackLocal.slice(0, 50)) {
          const cleanId = sanitizeVisitId(v.id);
          batch.set(
            doc(db, 'users', userId, 'visits', cleanId),
            buildVisitPayload(userId, { ...v, id: cleanId })
          );
        }
        await batch.commit();
      }
      return fallbackLocal;
    }
    const cloud: ScheduledVisit[] = snap.docs
      .map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          id: typeof raw.id === 'string' ? raw.id : d.id,
          listingId: typeof raw.listingId === 'string' ? raw.listingId : '',
          listingRef: typeof raw.listingRef === 'string' ? raw.listingRef : '',
          title: typeof raw.title === 'string' ? raw.title : '',
          address: typeof raw.address === 'string' ? raw.address : '',
          city: typeof raw.city === 'string' ? raw.city : '',
          price: typeof raw.price === 'number' ? raw.price : 0,
          phone: typeof raw.phone === 'string' ? raw.phone : undefined,
          listingUrl: typeof raw.listingUrl === 'string' ? raw.listingUrl : undefined,
          date: typeof raw.date === 'string' ? raw.date : '',
          time: typeof raw.time === 'string' ? raw.time : '',
          durationMinutes: typeof raw.durationMinutes === 'number' ? raw.durationMinutes : 30,
          status:
            raw.status === 'confirmada' ||
            raw.status === 'realizada' ||
            raw.status === 'cancelada'
              ? raw.status
              : 'pendiente',
          notes: typeof raw.notes === 'string' ? raw.notes : '',
          createdAt: typeof raw.createdAtText === 'string' ? raw.createdAtText : '',
          updatedAt: typeof raw.updatedAtText === 'string' ? raw.updatedAtText : '',
        } as ScheduledVisit;
      })
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
    saveScheduledVisits(userId, cloud);
    return cloud;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveScheduledVisitToFirestore(
  userId: string,
  visit: ScheduledVisit
): Promise<void> {
  if (!canSyncVisits(userId)) return;
  const cleanId = sanitizeVisitId(visit.id);
  const path = `users/${userId}/visits/${cleanId}`;
  try {
    await setDoc(
      doc(db, 'users', userId, 'visits', cleanId),
      buildVisitPayload(userId, { ...visit, id: cleanId })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteScheduledVisitFromFirestore(
  userId: string,
  visitId: string
): Promise<void> {
  if (!canSyncVisits(userId)) return;
  const cleanId = sanitizeVisitId(visitId);
  const path = `users/${userId}/visits/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'visits', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
