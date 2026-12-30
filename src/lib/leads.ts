import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { LeadRecord, LeadStatus, WhatsAppLeadTemplate } from '../types';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const LEADS_STORAGE_KEY = 'rastreapisos_leads_v1';
const TEMPLATES_STORAGE_KEY = 'rastreapisos_lead_templates_v1';

export const DEFAULT_WHATSAPP_TEMPLATES: WhatsAppLeadTemplate[] = [
  {
    id: 'tpl-guia-antiestafa-bono-19',
    name: '1º Guía anti-estafa + Bono 30 días (19 €)',
    body: `Hola {nombre} 👋

Te paso nuestra *Guía rápida para alquilar en {ciudad} sin que te estafen*:
1️⃣ Nunca envíes señal ni transferencia antes de visitar el piso o hacer videollamada real.
2️⃣ Comprueba que el DNI del propietario coincide con quien te atiende y revisa el anuncio original.
3️⃣ Desconfía de precios muy por debajo de la zona o historias de "estoy en el extranjero".
4️⃣ Guarda siempre pantallazos con URL, fecha y teléfono del anunciante.

Puedes ver anuncios filtrados de particulares aquí y registrarte gratis:
{enlace}

¿Cómo funciona?
✅ Vista previa gratis con los teléfonos bloqueados para comprobar las ofertas reales.
✅ Bono de 30 días por 19 € (pago único con Stripe). Es simple de explicar, fácil de cobrar y sin renovaciones ni soporte de cancelaciones.

Cualquier duda me escribes por aquí. ¡Suerte con la búsqueda!`,
    createdAt: '2026-01-01T09:00:00.000Z',
    updatedAt: '2026-01-01T09:00:00.000Z',
  },
  {
    id: 'tpl-guia-pases-rapidos',
    name: 'Guía anti-estafa + Pases flexibles (0,99 € a 10 €)',
    body: `Hola {nombre},

Antes de reservar habitación o piso en {ciudad}, te recomiendo seguir esta regla básica para evitar estafas: *nunca pagues reservas por adelantado sin ver la vivienda y verificar el contacto*.

En RastreaPisos tienes vista previa gratuita con anuncios de particulares y pruebas verificadas:
{enlace}

Si quieres ver teléfonos y WhatsApp sin ataduras (todo acceso de pago único, sin renovaciones):
• 1 contacto suelto: 0,99 €
• 1 día acceso total: 3 €
• 7 días acceso total: 5 €
• 30 días acceso total: 9 €
• 60 días acceso total: 10 €

Échale un vistazo y me dices qué zona buscas 😉`,
    createdAt: '2026-01-01T09:05:00.000Z',
    updatedAt: '2026-01-01T09:05:00.000Z',
  },
  {
    id: 'tpl-seguimiento-vista-previa',
    name: 'Seguimiento tras vista previa gratis',
    body: `Hola {nombre}, ¿pudiste entrar a ver los anuncios disponibles en {ciudad}?

Aquí te dejo de nuevo el acceso directo:
{enlace}

Recuerda que puedes probar primero la vista previa gratis con los teléfonos bloqueados y activar el acceso solo si ves un piso que te encaje (pago único, sin renovaciones automáticas). ¿Qué presupuesto aproximado manejas?`,
    createdAt: '2026-01-01T09:10:00.000Z',
    updatedAt: '2026-01-01T09:10:00.000Z',
  },
];

export const LEAD_SOURCES = [
  'WhatsApp entrante',
  'Instagram',
  'TikTok',
  'Facebook',
  'Idealista / Portal',
  'Referido',
  'Web',
  'Otro',
] as const;

export function normalizeWhatsappDigits(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.length === 9 && /^[6789]/.test(digits)) return `34${digits}`;
  return digits;
}

export function renderLeadTemplate(
  body: string,
  lead: Pick<LeadRecord, 'name' | 'city' | 'budget'>,
  appUrl: string
): string {
  const safeName = (lead.name || '').trim() || 'hola';
  const safeCity = (lead.city || '').trim() || 'tu ciudad';
  const safeBudget = (lead.budget || '').trim() || 'no indicado';
  return body
    .replaceAll('{nombre}', safeName)
    .replaceAll('{ciudad}', safeCity)
    .replaceAll('{presupuesto}', safeBudget)
    .replaceAll('{enlace}', appUrl);
}

export function buildLeadWhatsappUrl(phone: string, message: string): string {
  const digits = normalizeWhatsappDigits(phone);
  if (!digits) return '#';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export interface LeadFunnelMetrics {
  total: number;
  sent: number;
  responded: number;
  registered: number;
  converted: number;
  discarded: number;
  sentPct: number;
  responsePct: number;
  registerPct: number;
  conversionPct: number;
}

function toPct(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Number(((part / whole) * 100).toFixed(1));
}

function isAtLeastResponded(l: LeadRecord): boolean {
  return (
    Boolean(l.respondedAt) ||
    l.status === 'respondio' ||
    l.status === 'registrado' ||
    l.status === 'convertido'
  );
}

function isAtLeastRegistered(l: LeadRecord): boolean {
  return (
    Boolean(l.registeredAt) ||
    l.status === 'registrado' ||
    l.status === 'convertido'
  );
}

function isConverted(l: LeadRecord): boolean {
  return Boolean(l.convertedAt) || l.status === 'convertido';
}

function isSent(l: LeadRecord): boolean {
  return (
    Boolean(l.sentAt) ||
    l.status === 'enviado' ||
    isAtLeastResponded(l) ||
    Boolean(l.lastTemplateId)
  );
}

export function computeOverallLeadMetrics(leads: LeadRecord[]): LeadFunnelMetrics {
  const total = leads.length;
  const sent = leads.filter(isSent).length;
  const responded = leads.filter(isAtLeastResponded).length;
  const registered = leads.filter(isAtLeastRegistered).length;
  const converted = leads.filter(isConverted).length;
  const discarded = leads.filter((l) => l.status === 'descartado').length;
  return {
    total,
    sent,
    responded,
    registered,
    converted,
    discarded,
    sentPct: toPct(sent, total),
    responsePct: toPct(responded, sent),
    registerPct: toPct(registered, sent),
    conversionPct: toPct(converted, sent),
  };
}

export interface TemplatePerformanceMetrics {
  templateId: string;
  sent: number;
  responded: number;
  registered: number;
  converted: number;
  responsePct: number;
  registerPct: number;
  conversionPct: number;
}

export function computeTemplateMetrics(
  templateId: string,
  leads: LeadRecord[]
): TemplatePerformanceMetrics {
  const assigned = leads.filter((l) => l.lastTemplateId === templateId && isSent(l));
  const sent = assigned.length;
  const responded = assigned.filter(isAtLeastResponded).length;
  const registered = assigned.filter(isAtLeastRegistered).length;
  const converted = assigned.filter(isConverted).length;
  return {
    templateId,
    sent,
    responded,
    registered,
    converted,
    responsePct: toPct(responded, sent),
    registerPct: toPct(registered, sent),
    conversionPct: toPct(converted, sent),
  };
}

export function applyLeadStatusTimestamps(
  lead: LeadRecord,
  nextStatus: LeadStatus,
  nowIso = new Date().toISOString()
): LeadRecord {
  const patch: Partial<LeadRecord> = { status: nextStatus, updatedAt: nowIso };
  if (nextStatus === 'enviado' && !lead.sentAt) {
    patch.sentAt = nowIso;
  } else if (nextStatus === 'respondio') {
    if (!lead.sentAt) patch.sentAt = nowIso;
    if (!lead.respondedAt) patch.respondedAt = nowIso;
  } else if (nextStatus === 'registrado') {
    if (!lead.sentAt) patch.sentAt = nowIso;
    if (!lead.respondedAt) patch.respondedAt = nowIso;
    if (!lead.registeredAt) patch.registeredAt = nowIso;
  } else if (nextStatus === 'convertido') {
    if (!lead.sentAt) patch.sentAt = nowIso;
    if (!lead.respondedAt) patch.respondedAt = nowIso;
    if (!lead.registeredAt) patch.registeredAt = nowIso;
    if (!lead.convertedAt) patch.convertedAt = nowIso;
  }
  return { ...lead, ...patch };
}

export function loadLeads(): LeadRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LEADS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLeads(leads: LeadRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(leads.slice(0, 1000)));
  } catch {
    // ignore storage errors
  }
}

export function loadLeadTemplates(): WhatsAppLeadTemplate[] {
  if (typeof window === 'undefined') return DEFAULT_WHATSAPP_TEMPLATES;
  try {
    const raw = window.localStorage.getItem(TEMPLATES_STORAGE_KEY);
    if (!raw) return DEFAULT_WHATSAPP_TEMPLATES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return DEFAULT_WHATSAPP_TEMPLATES;
  } catch {
    return DEFAULT_WHATSAPP_TEMPLATES;
  }
}

export function saveLeadTemplates(templates: WhatsAppLeadTemplate[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      TEMPLATES_STORAGE_KEY,
      JSON.stringify(templates.slice(0, 50))
    );
  } catch {
    // ignore storage errors
  }
}

function sanitizeLeadDocId(raw: string, prefix: string): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned || `${prefix}-${Date.now()}`;
}

export async function fetchLeadsFromFirestore(isAdminUser: boolean): Promise<LeadRecord[]> {
  const current = auth.currentUser;
  if (!current || !current.emailVerified) return [];
  const path = 'crmLeads';
  try {
    const q = isAdminUser
      ? query(collection(db, path), limit(500))
      : query(collection(db, path), where('ownerUid', '==', current.uid), limit(500));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          id: typeof raw.id === 'string' ? raw.id : d.id,
          name: typeof raw.name === 'string' ? raw.name : '',
          phone: typeof raw.phone === 'string' ? raw.phone : '',
          city: typeof raw.city === 'string' ? raw.city : '',
          budget: typeof raw.budget === 'string' && raw.budget ? raw.budget : undefined,
          source: typeof raw.source === 'string' ? raw.source : 'Otro',
          notes: typeof raw.notes === 'string' ? raw.notes : '',
          status:
            raw.status === 'enviado' ||
            raw.status === 'respondio' ||
            raw.status === 'registrado' ||
            raw.status === 'convertido' ||
            raw.status === 'descartado'
              ? raw.status
              : 'nuevo',
          lastTemplateId:
            typeof raw.lastTemplateId === 'string' && raw.lastTemplateId
              ? raw.lastTemplateId
              : undefined,
          lastTemplateName:
            typeof raw.lastTemplateName === 'string' && raw.lastTemplateName
              ? raw.lastTemplateName
              : undefined,
          sentAt: typeof raw.sentAt === 'string' && raw.sentAt ? raw.sentAt : undefined,
          respondedAt:
            typeof raw.respondedAt === 'string' && raw.respondedAt
              ? raw.respondedAt
              : undefined,
          registeredAt:
            typeof raw.registeredAt === 'string' && raw.registeredAt
              ? raw.registeredAt
              : undefined,
          convertedAt:
            typeof raw.convertedAt === 'string' && raw.convertedAt
              ? raw.convertedAt
              : undefined,
          createdAt: typeof raw.createdAtText === 'string' ? raw.createdAtText : '',
          updatedAt: typeof raw.updatedAtText === 'string' ? raw.updatedAtText : '',
        } as LeadRecord;
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveLeadToFirestore(lead: LeadRecord): Promise<void> {
  const current = auth.currentUser;
  if (!current || !current.emailVerified) return;
  const cleanId = sanitizeLeadDocId(lead.id, 'lead');
  const path = `crmLeads/${cleanId}`;
  try {
    await setDoc(doc(db, 'crmLeads', cleanId), {
      id: cleanId,
      ownerUid: current.uid,
      name: (lead.name || '').slice(0, 120),
      phone: (lead.phone || '').slice(0, 40),
      city: (lead.city || '').slice(0, 120),
      budget: (lead.budget || '').slice(0, 60),
      source: (lead.source || 'Otro').slice(0, 60),
      notes: (lead.notes || '').slice(0, 1000),
      status: lead.status,
      lastTemplateId: (lead.lastTemplateId || '').slice(0, 128),
      lastTemplateName: (lead.lastTemplateName || '').slice(0, 140),
      sentAt: (lead.sentAt || '').slice(0, 40),
      respondedAt: (lead.respondedAt || '').slice(0, 40),
      registeredAt: (lead.registeredAt || '').slice(0, 40),
      convertedAt: (lead.convertedAt || '').slice(0, 40),
      createdAtText: (lead.createdAt || new Date().toISOString()).slice(0, 40),
      updatedAtText: (lead.updatedAt || new Date().toISOString()).slice(0, 40),
      updatedAtServer: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveLeadsBatchToFirestore(leads: LeadRecord[]): Promise<void> {
  const current = auth.currentUser;
  if (!current || !current.emailVerified || leads.length === 0) return;
  const path = 'crmLeads';
  try {
    const batch = writeBatch(db);
    for (const lead of leads.slice(0, 100)) {
      const cleanId = sanitizeLeadDocId(lead.id, 'lead');
      batch.set(doc(db, 'crmLeads', cleanId), {
        id: cleanId,
        ownerUid: current.uid,
        name: (lead.name || '').slice(0, 120),
        phone: (lead.phone || '').slice(0, 40),
        city: (lead.city || '').slice(0, 120),
        budget: (lead.budget || '').slice(0, 60),
        source: (lead.source || 'Otro').slice(0, 60),
        notes: (lead.notes || '').slice(0, 1000),
        status: lead.status,
        lastTemplateId: (lead.lastTemplateId || '').slice(0, 128),
        lastTemplateName: (lead.lastTemplateName || '').slice(0, 140),
        sentAt: (lead.sentAt || '').slice(0, 40),
        respondedAt: (lead.respondedAt || '').slice(0, 40),
        registeredAt: (lead.registeredAt || '').slice(0, 40),
        convertedAt: (lead.convertedAt || '').slice(0, 40),
        createdAtText: (lead.createdAt || new Date().toISOString()).slice(0, 40),
        updatedAtText: (lead.updatedAt || new Date().toISOString()).slice(0, 40),
        updatedAtServer: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteLeadFromFirestore(leadId: string): Promise<void> {
  const current = auth.currentUser;
  if (!current || !current.emailVerified) return;
  const cleanId = sanitizeLeadDocId(leadId, 'lead');
  const path = `crmLeads/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'crmLeads', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchLeadTemplatesFromFirestore(
  isAdminUser: boolean
): Promise<WhatsAppLeadTemplate[]> {
  const current = auth.currentUser;
  if (!current || !current.emailVerified) return [];
  const path = 'crmLeadTemplates';
  try {
    const q = isAdminUser
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('ownerUid', '==', current.uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const raw = d.data() as Record<string, unknown>;
      return {
        id: typeof raw.id === 'string' ? raw.id : d.id,
        name: typeof raw.name === 'string' ? raw.name : '',
        body: typeof raw.body === 'string' ? raw.body : '',
        createdAt: typeof raw.createdAtText === 'string' ? raw.createdAtText : '',
        updatedAt: typeof raw.updatedAtText === 'string' ? raw.updatedAtText : '',
      } as WhatsAppLeadTemplate;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveLeadTemplateToFirestore(
  tpl: WhatsAppLeadTemplate
): Promise<void> {
  const current = auth.currentUser;
  if (!current || !current.emailVerified) return;
  const cleanId = sanitizeLeadDocId(tpl.id, 'tpl');
  const path = `crmLeadTemplates/${cleanId}`;
  try {
    await setDoc(doc(db, 'crmLeadTemplates', cleanId), {
      id: cleanId,
      ownerUid: current.uid,
      name: (tpl.name || '').slice(0, 140),
      body: (tpl.body || '').slice(0, 4000),
      createdAtText: (tpl.createdAt || new Date().toISOString()).slice(0, 40),
      updatedAtText: (tpl.updatedAt || new Date().toISOString()).slice(0, 40),
      updatedAtServer: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteLeadTemplateFromFirestore(templateId: string): Promise<void> {
  const current = auth.currentUser;
  if (!current || !current.emailVerified) return;
  const cleanId = sanitizeLeadDocId(templateId, 'tpl');
  const path = `crmLeadTemplates/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'crmLeadTemplates', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
