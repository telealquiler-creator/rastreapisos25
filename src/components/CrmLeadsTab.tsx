import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import {
  LEAD_STATUS_LABELS,
  LeadRecord,
  LeadStatus,
  WhatsAppLeadTemplate,
} from '../types';
import {
  LEAD_SOURCES,
  applyLeadStatusTimestamps,
  buildLeadWhatsappUrl,
  computeOverallLeadMetrics,
  computeTemplateMetrics,
  deleteLeadFromFirestore,
  deleteLeadTemplateFromFirestore,
  fetchLeadTemplatesFromFirestore,
  fetchLeadsFromFirestore,
  loadLeadTemplates,
  loadLeads,
  normalizeWhatsappDigits,
  renderLeadTemplate,
  saveLeadTemplateToFirestore,
  saveLeadTemplates,
  saveLeadToFirestore,
  saveLeads,
  saveLeadsBatchToFirestore,
} from '../lib/leads';

interface CrmLeadsTabProps {
  referralCode?: string;
  isAdmin?: boolean;
}

const STATUS_BADGE_CLASSES: Record<LeadStatus, string> = {
  nuevo: 'bg-slate-100 text-slate-700',
  enviado: 'bg-[#eff6ff] text-[#1d4ed8]',
  respondio: 'bg-[#fef3c7] text-[#92400e]',
  registrado: 'bg-[#ede9fe] text-[#6d28d9]',
  convertido: 'bg-[#ecfdf5] text-[#065f46]',
  descartado: 'bg-[#fef2f2] text-[#991b1b]',
};

export function CrmLeadsTab({ referralCode, isAdmin = false }: CrmLeadsTabProps) {
  const [leads, setLeads] = useState<LeadRecord[]>(() => loadLeads());
  const [templates, setTemplates] = useState<WhatsAppLeadTemplate[]>(() =>
    loadLeadTemplates()
  );

  useEffect(() => {
    let cancelled = false;
    void fetchLeadsFromFirestore(isAdmin)
      .then((cloudLeads) => {
        if (cancelled) return;
        if (cloudLeads.length > 0) {
          setLeads(cloudLeads);
          saveLeads(cloudLeads);
        }
      })
      .catch(() => {});
    void fetchLeadTemplatesFromFirestore(isAdmin)
      .then((cloudTemplates) => {
        if (cancelled) return;
        if (cloudTemplates.length > 0) {
          setTemplates(cloudTemplates);
          saveLeadTemplates(cloudTemplates);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | LeadStatus>('all');
  const [templateFilter, setTemplateFilter] = useState<string>('all');

  // Lead creation form
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadCity, setLeadCity] = useState('');
  const [leadBudget, setLeadBudget] = useState('');
  const [leadSource, setLeadSource] = useState<string>(LEAD_SOURCES[0]);
  const [leadNotes, setLeadNotes] = useState('');
  const [leadError, setLeadError] = useState('');

  // Bulk paste import
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkFeedback, setBulkFeedback] = useState('');

  // Template form
  const [showTemplateForm, setShowTemplateForm] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [tplName, setTplName] = useState('');
  const [tplBody, setTplBody] = useState('');
  const [tplError, setTplError] = useState('');

  // Send WhatsApp modal
  const [sendTargetLead, setSendTargetLead] = useState<LeadRecord | null>(null);
  const [selectedTplId, setSelectedTplId] = useState<string>(() => templates[0]?.id || '');
  const [draftMessage, setDraftMessage] = useState('');
  const [copiedMsg, setCopiedMsg] = useState(false);

  const [pendingDeleteLeadId, setPendingDeleteLeadId] = useState<string | null>(null);
  const [pendingDeleteTplId, setPendingDeleteTplId] = useState<string | null>(null);

  const appRegisterUrl = useMemo(() => {
    const base =
      typeof window !== 'undefined' ? window.location.origin : 'https://rastreapisos.es';
    return referralCode ? `${base}/?ref=${encodeURIComponent(referralCode)}` : base;
  }, [referralCode]);

  const overallMetrics = useMemo(() => computeOverallLeadMetrics(leads), [leads]);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads
      .filter((l) => {
        if (statusFilter !== 'all' && l.status !== statusFilter) return false;
        if (templateFilter !== 'all' && l.lastTemplateId !== templateFilter) return false;
        if (q) {
          const hay = `${l.name} ${l.phone} ${l.city} ${l.source} ${l.notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [leads, searchQuery, statusFilter, templateFilter]);

  const persistLeads = (next: LeadRecord[]) => {
    setLeads(next);
    saveLeads(next);
  };

  const persistTemplates = (next: WhatsAppLeadTemplate[]) => {
    setTemplates(next);
    saveLeadTemplates(next);
  };

  const handleCreateLead = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = leadName.trim();
    const digits = normalizeWhatsappDigits(leadPhone);
    if (!trimmedName) {
      setLeadError('Introduce el nombre del potencial cliente.');
      return;
    }
    if (digits.length < 9) {
      setLeadError('Introduce un teléfono de WhatsApp válido (mínimo 9 dígitos).');
      return;
    }
    const nowIso = new Date().toISOString();
    const newLead: LeadRecord = {
      id: `lead-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName,
      phone: leadPhone.trim(),
      city: leadCity.trim() || 'España',
      budget: leadBudget.trim() || undefined,
      source: leadSource,
      notes: leadNotes.trim(),
      status: 'nuevo',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    persistLeads([newLead, ...leads]);
    void saveLeadToFirestore(newLead).catch(() => {});
    setLeadName('');
    setLeadPhone('');
    setLeadCity('');
    setLeadBudget('');
    setLeadNotes('');
    setLeadError('');
    setShowLeadForm(false);
  };

  const handleBulkImport = () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setBulkFeedback('Pega al menos una línea con formato: Nombre;Teléfono;Ciudad');
      return;
    }
    const nowIso = new Date().toISOString();
    const added: LeadRecord[] = [];
    for (const line of lines) {
      const parts = line.split(/[;,|\t]+/).map((p) => p.trim());
      if (parts.length < 2) continue;
      const [name, phone, city = 'España', budget = ''] = parts;
      if (!name || normalizeWhatsappDigits(phone).length < 9) continue;
      added.push({
        id: `lead-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${added.length}`,
        name,
        phone,
        city,
        budget: budget || undefined,
        source: 'Importación',
        notes: '',
        status: 'nuevo',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
    if (added.length === 0) {
      setBulkFeedback('No se encontraron líneas válidas. Usa: Nombre;600123456;Valencia');
      return;
    }
    persistLeads([...added, ...leads]);
    void saveLeadsBatchToFirestore(added).catch(() => {});
    setBulkText('');
    setBulkFeedback(`Se añadieron ${added.length} potenciales clientes.`);
  };

  const handleChangeLeadStatus = (leadId: string, nextStatus: LeadStatus) => {
    const nextList = leads.map((l) =>
      l.id === leadId ? applyLeadStatusTimestamps(l, nextStatus) : l
    );
    persistLeads(nextList);
    const updated = nextList.find((l) => l.id === leadId);
    if (updated) {
      void saveLeadToFirestore(updated).catch(() => {});
    }
  };

  const handleDeleteLead = (leadId: string) => {
    persistLeads(leads.filter((l) => l.id !== leadId));
    void deleteLeadFromFirestore(leadId).catch(() => {});
    setPendingDeleteLeadId(null);
  };

  const openNewTemplate = () => {
    setEditingTemplateId(null);
    setTplName('');
    setTplBody(
      `Hola {nombre} 👋\n\nTe comparto nuestra guía para alquilar en {ciudad} sin estafas y el acceso gratis a RastreaPisos:\n{enlace}\n\nBono de 30 días por 19 € (pago único con Stripe) + vista previa gratis con los teléfonos bloqueados.`
    );
    setTplError('');
    setShowTemplateForm(true);
  };

  const openEditTemplate = (tpl: WhatsAppLeadTemplate) => {
    setEditingTemplateId(tpl.id);
    setTplName(tpl.name);
    setTplBody(tpl.body);
    setTplError('');
    setShowTemplateForm(true);
  };

  const handleSaveTemplate = (e: FormEvent) => {
    e.preventDefault();
    if (!tplName.trim() || !tplBody.trim()) {
      setTplError('Completa el nombre y el mensaje de la plantilla.');
      return;
    }
    const nowIso = new Date().toISOString();
    if (editingTemplateId) {
      const updatedTpl = templates.find((t) => t.id === editingTemplateId);
      const nextTemplates = templates.map((t) =>
        t.id === editingTemplateId
          ? { ...t, name: tplName.trim(), body: tplBody.trim(), updatedAt: nowIso }
          : t
      );
      persistTemplates(nextTemplates);
      if (updatedTpl) {
        void saveLeadTemplateToFirestore({
          ...updatedTpl,
          name: tplName.trim(),
          body: tplBody.trim(),
          updatedAt: nowIso,
        }).catch(() => {});
      }
    } else {
      const created: WhatsAppLeadTemplate = {
        id: `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: tplName.trim(),
        body: tplBody.trim(),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      persistTemplates([created, ...templates]);
      void saveLeadTemplateToFirestore(created).catch(() => {});
    }
    setShowTemplateForm(false);
    setEditingTemplateId(null);
    setTplName('');
    setTplBody('');
    setTplError('');
  };

  const handleDeleteTemplate = (tplId: string) => {
    persistTemplates(templates.filter((t) => t.id !== tplId));
    void deleteLeadTemplateFromFirestore(tplId).catch(() => {});
    setPendingDeleteTplId(null);
    if (templateFilter === tplId) setTemplateFilter('all');
  };

  const openSendModal = (lead: LeadRecord) => {
    const defaultTpl =
      templates.find((t) => t.id === lead.lastTemplateId) || templates[0];
    setSendTargetLead(lead);
    setSelectedTplId(defaultTpl?.id || '');
    setDraftMessage(
      defaultTpl ? renderLeadTemplate(defaultTpl.body, lead, appRegisterUrl) : ''
    );
    setCopiedMsg(false);
  };

  const handleSelectSendTemplate = (tplId: string) => {
    setSelectedTplId(tplId);
    if (!sendTargetLead) return;
    const tpl = templates.find((t) => t.id === tplId);
    if (tpl) {
      setDraftMessage(renderLeadTemplate(tpl.body, sendTargetLead, appRegisterUrl));
    }
  };

  const markLeadAsSentWithTemplate = () => {
    if (!sendTargetLead) return;
    const tpl = templates.find((t) => t.id === selectedTplId);
    const nowIso = new Date().toISOString();
    const nextLeads = leads.map((l) => {
      if (l.id !== sendTargetLead.id) return l;
      const nextStatus: LeadStatus =
        l.status === 'nuevo' ? 'enviado' : l.status;
      return {
        ...l,
        status: nextStatus,
        lastTemplateId: tpl?.id || l.lastTemplateId,
        lastTemplateName: tpl?.name || l.lastTemplateName,
        sentAt: l.sentAt || nowIso,
        updatedAt: nowIso,
      };
    });
    persistLeads(nextLeads);
    const updatedLead = nextLeads.find((l) => l.id === sendTargetLead.id);
    if (updatedLead) {
      void saveLeadToFirestore(updatedLead).catch(() => {});
    }
  };

  const handleCopyDraft = async () => {
    try {
      await navigator.clipboard.writeText(draftMessage);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 1800);
    } catch {
      // ignore clipboard error
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e8f0] pb-3">
        <div>
          <h2 className="text-sm font-extrabold text-[#06143d]">
            Potenciales clientes y plantillas de WhatsApp
          </h2>
          <p className="mt-0.5 text-xs text-[#64748b]">
            Da de alta leads, envía la guía anti-estafa con enlace de registro y mide
            qué plantilla convierte más en porcentajes reales.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowBulkImport((v) => !v);
              setBulkFeedback('');
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#d6dee8] bg-white px-3 text-xs font-bold text-[#06143d] hover:bg-[#f4f6f9]"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Importar varios</span>
          </button>
          <button
            type="button"
            onClick={() => setShowLeadForm((v) => !v)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0b7a4b] px-3 text-xs font-extrabold text-white hover:bg-[#09623d]"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Alta potencial</span>
          </button>
        </div>
      </div>

      {/* Global funnel KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5">
          <p className="text-[11px] font-semibold text-[#64748b]">Potenciales</p>
          <p className="mt-0.5 text-lg font-extrabold text-[#06143d] tabular-nums">
            {overallMetrics.total}
          </p>
        </div>
        <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5">
          <p className="text-[11px] font-semibold text-[#64748b]">Enviados</p>
          <p className="mt-0.5 text-lg font-extrabold text-[#1d4ed8] tabular-nums">
            {overallMetrics.sent}{' '}
            <span className="text-xs font-semibold text-[#64748b]">
              ({overallMetrics.sentPct} %)
            </span>
          </p>
        </div>
        <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5">
          <p className="text-[11px] font-semibold text-[#64748b]">Respuestas</p>
          <p className="mt-0.5 text-lg font-extrabold text-[#92400e] tabular-nums">
            {overallMetrics.responded}{' '}
            <span className="text-xs font-semibold text-[#64748b]">
              ({overallMetrics.responsePct} %)
            </span>
          </p>
        </div>
        <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5">
          <p className="text-[11px] font-semibold text-[#64748b]">Registrados</p>
          <p className="mt-0.5 text-lg font-extrabold text-[#6d28d9] tabular-nums">
            {overallMetrics.registered}{' '}
            <span className="text-xs font-semibold text-[#64748b]">
              ({overallMetrics.registerPct} %)
            </span>
          </p>
        </div>
        <div className="col-span-2 rounded-lg border border-[#9ae0be] bg-[#ecfdf5] px-3.5 py-2.5 sm:col-span-1">
          <p className="text-[11px] font-semibold text-[#065f46]">Conversión pago</p>
          <p className="mt-0.5 text-lg font-extrabold text-[#0b7a4b] tabular-nums">
            {overallMetrics.converted}{' '}
            <span className="text-xs font-bold">
              ({overallMetrics.conversionPct} %)
            </span>
          </p>
        </div>
      </div>

      {/* Add single lead form */}
      {showLeadForm && (
        <form
          onSubmit={handleCreateLead}
          className="space-y-3 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] p-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-[#06143d]">
              Nuevo potencial cliente
            </h3>
            <button
              type="button"
              onClick={() => setShowLeadForm(false)}
              className="text-[#64748b] hover:text-[#06143d]"
              aria-label="Cerrar formulario de potencial"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                Nombre *
              </label>
              <input
                type="text"
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                placeholder="Ej: Laura García"
                className="h-9 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-xs text-[#06143d]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                WhatsApp / Teléfono *
              </label>
              <input
                type="tel"
                value={leadPhone}
                onChange={(e) => setLeadPhone(e.target.value)}
                placeholder="Ej: 612 345 678"
                className="h-9 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-xs text-[#06143d]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                Ciudad
              </label>
              <input
                type="text"
                value={leadCity}
                onChange={(e) => setLeadCity(e.target.value)}
                placeholder="Ej: Valencia"
                className="h-9 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-xs text-[#06143d]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                Presupuesto
              </label>
              <input
                type="text"
                value={leadBudget}
                onChange={(e) => setLeadBudget(e.target.value)}
                placeholder="Ej: 400 €/mes"
                className="h-9 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-xs text-[#06143d]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                Origen
              </label>
              <select
                value={leadSource}
                onChange={(e) => setLeadSource(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-xs text-[#06143d]"
              >
                {LEAD_SOURCES.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                Notas
              </label>
              <input
                type="text"
                value={leadNotes}
                onChange={(e) => setLeadNotes(e.target.value)}
                placeholder="Ej: Busca habitación para septiembre"
                className="h-9 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-xs text-[#06143d]"
              />
            </div>
          </div>
          {leadError && (
            <p className="text-xs font-semibold text-[#b91c1c]">{leadError}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowLeadForm(false)}
              className="h-8 rounded-lg border border-[#cfd6df] bg-white px-3 text-xs font-semibold text-[#0f2342]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-8 rounded-lg bg-[#06143d] px-4 text-xs font-extrabold text-white hover:bg-[#102766]"
            >
              Guardar potencial
            </button>
          </div>
        </form>
      )}

      {/* Bulk import */}
      {showBulkImport && (
        <div className="space-y-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-[#06143d]">
              Importación rápida (una línea por persona)
            </h3>
            <button
              type="button"
              onClick={() => setShowBulkImport(false)}
              className="text-[#64748b] hover:text-[#06143d]"
              aria-label="Cerrar importación"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="text-[11px] text-[#64748b]">
            Formato: <code>Nombre;Teléfono;Ciudad;Presupuesto</code> (ciudad y presupuesto son opcionales).
          </p>
          <textarea
            rows={4}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={'Laura García;612345678;Valencia;380€\nCarlos Ruiz;699112233;Madrid;550€'}
            className="w-full rounded-lg border border-[#cfd6df] bg-white p-2.5 text-xs text-[#06143d]"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#0b7a4b]">{bulkFeedback}</span>
            <button
              type="button"
              onClick={handleBulkImport}
              className="h-8 rounded-lg bg-[#06143d] px-4 text-xs font-extrabold text-white hover:bg-[#102766]"
            >
              Importar lista
            </button>
          </div>
        </div>
      )}

      {/* Templates & conversion percentages */}
      <div className="rounded-xl border border-[#dce3ec] bg-[#f8fafc] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-extrabold text-[#06143d]">
              Plantillas de WhatsApp y tasa de éxito (%)
            </h3>
            <p className="text-[11px] text-[#64748b]">
              Variables disponibles: <code>{'{nombre}'}</code>, <code>{'{ciudad}'}</code>,{' '}
              <code>{'{presupuesto}'}</code> y <code>{'{enlace}'}</code> (enlace de registro).
            </p>
          </div>
          <button
            type="button"
            onClick={openNewTemplate}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#ff4d36] px-3 text-xs font-extrabold text-white hover:bg-[#e63e28]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nueva plantilla</span>
          </button>
        </div>

        {showTemplateForm && (
          <form
            onSubmit={handleSaveTemplate}
            className="mt-3 space-y-3 rounded-xl border border-[#cbd5e1] bg-white p-4"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-extrabold text-[#06143d]">
                {editingTemplateId ? 'Editar plantilla' : 'Crear nueva plantilla'}
              </h4>
              <button
                type="button"
                onClick={() => setShowTemplateForm(false)}
                className="text-[#64748b] hover:text-[#06143d]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                Nombre de la plantilla
              </label>
              <input
                type="text"
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                placeholder="Ej: 1º Guía anti-estafa + Bono 30 días (19 €)"
                className="h-9 w-full rounded-lg border border-[#cfd6df] px-3 text-xs text-[#06143d]"
              />
            </div>
            <div>
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-[#475569]">
                  Texto del mensaje
                </label>
                <div className="flex flex-wrap gap-1">
                  {['{nombre}', '{ciudad}', '{presupuesto}', '{enlace}'].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setTplBody((b) => `${b}${b.endsWith(' ') || !b ? '' : ' '}${tag}`)}
                      className="rounded border border-[#cbd5e1] bg-[#f8fafc] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#06143d] hover:bg-slate-200"
                    >
                      +{tag}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={7}
                value={tplBody}
                onChange={(e) => setTplBody(e.target.value)}
                className="w-full rounded-lg border border-[#cfd6df] p-2.5 text-xs leading-relaxed text-[#06143d]"
              />
            </div>
            {tplError && (
              <p className="text-xs font-semibold text-[#b91c1c]">{tplError}</p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowTemplateForm(false)}
                className="h-8 rounded-lg border border-[#cfd6df] bg-white px-3 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="h-8 rounded-lg bg-[#06143d] px-4 text-xs font-extrabold text-white hover:bg-[#102766]"
              >
                Guardar plantilla
              </button>
            </div>
          </form>
        )}

        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
          {templates.map((tpl) => {
            const m = computeTemplateMetrics(tpl.id, leads);
            return (
              <div
                key={tpl.id}
                className="flex flex-col justify-between rounded-xl border border-[#dce3ec] bg-white p-3.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-extrabold text-[#06143d]">{tpl.name}</p>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditTemplate(tpl)}
                        aria-label={`Editar ${tpl.name}`}
                        className="rounded p-1 text-[#64748b] hover:bg-slate-100 hover:text-[#06143d]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      {pendingDeleteTplId === tpl.id ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteTemplate(tpl.id)}
                          className="rounded bg-[#dc2626] px-1.5 py-0.5 text-[10px] font-bold text-white"
                        >
                          Sí
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteTplId(tpl.id)}
                          aria-label={`Eliminar ${tpl.name}`}
                          className="rounded p-1 text-[#94a3b8] hover:bg-[#fef2f2] hover:text-[#b91c1c]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-[11px] leading-snug text-[#5c6f84]">
                    {tpl.body}
                  </p>
                </div>

                <div className="mt-3 space-y-1.5 border-t border-[#f1f5f9] pt-2.5 text-[11px] tabular-nums">
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748b]">Enviados</span>
                    <strong className="text-[#06143d]">{m.sent}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748b]">Respuesta</span>
                    <strong className="text-[#92400e]">
                      {m.responsePct} % ({m.responded})
                    </strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748b]">Registro</span>
                    <strong className="text-[#6d28d9]">
                      {m.registerPct} % ({m.registered})
                    </strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#065f46] font-semibold">Conversión pago</span>
                    <strong className="text-[#0b7a4b]">
                      {m.conversionPct} % ({m.converted})
                    </strong>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#0b7a4b] transition-all"
                      style={{ width: `${Math.min(100, m.conversionPct)}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Leads filters & table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#94a3b8]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nombre, teléfono o ciudad..."
              className="h-9 w-full rounded-lg border border-[#d6dee8] pr-3 pl-9 text-xs text-[#06143d]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | LeadStatus)}
            className="h-9 rounded-lg border border-[#d6dee8] bg-white px-2.5 text-xs text-[#06143d]"
          >
            <option value="all">Todos los estados</option>
            {(Object.keys(LEAD_STATUS_LABELS) as LeadStatus[]).map((st) => (
              <option key={st} value={st}>
                {LEAD_STATUS_LABELS[st]}
              </option>
            ))}
          </select>
          <select
            value={templateFilter}
            onChange={(e) => setTemplateFilter(e.target.value)}
            className="h-9 rounded-lg border border-[#d6dee8] bg-white px-2.5 text-xs text-[#06143d]"
          >
            <option value="all">Todas las plantillas</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        {filteredLeads.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#cbd5e1] p-6 text-center text-xs text-[#64748b]">
            No hay potenciales clientes que mostrar todavía. Pulsa «Alta potencial» o
            «Importar varios» para empezar a enviar plantillas y medir resultados.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#e2e8f0]">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#e2e8f0] bg-[#f8fafc] text-[11px] font-bold text-[#475569]">
                  <th className="px-3 py-2">Potencial</th>
                  <th className="px-3 py-2">Teléfono</th>
                  <th className="px-3 py-2">Ciudad / Origen</th>
                  <th className="px-3 py-2">Última plantilla</th>
                  <th className="px-3 py-2">Estado</th>
                  <th className="px-3 py-2 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {filteredLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-[#f8fafc]">
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-[#06143d]">{lead.name}</p>
                      {lead.notes && (
                        <p className="max-w-[200px] truncate text-[11px] text-[#64748b]">
                          {lead.notes}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-[#0f2342]">
                      {lead.phone}
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-[#0f2342]">{lead.city}</p>
                      <p className="text-[11px] text-[#64748b]">
                        {lead.source}
                        {lead.budget ? ` · ${lead.budget}` : ''}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-[#475569]">
                      {lead.lastTemplateName ? (
                        <span className="font-semibold">{lead.lastTemplateName}</span>
                      ) : (
                        <span className="text-[#94a3b8]">Sin enviar</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        value={lead.status}
                        onChange={(e) =>
                          handleChangeLeadStatus(lead.id, e.target.value as LeadStatus)
                        }
                        className={`rounded-md px-2 py-1 text-[11px] font-bold ${STATUS_BADGE_CLASSES[lead.status]}`}
                      >
                        {(Object.keys(LEAD_STATUS_LABELS) as LeadStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {LEAD_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openSendModal(lead)}
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-[#25D366] px-2.5 text-[11px] font-extrabold text-white hover:bg-[#1da851]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>WhatsApp</span>
                        </button>
                        {pendingDeleteLeadId === lead.id ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteLead(lead.id)}
                            className="h-7 rounded-md bg-[#dc2626] px-2 text-[11px] font-bold text-white"
                          >
                            Confirmar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingDeleteLeadId(lead.id)}
                            aria-label={`Eliminar ${lead.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#e2e8f0] text-[#94a3b8] hover:bg-[#fef2f2] hover:text-[#b91c1c]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Send WhatsApp modal */}
      {sendTargetLead && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#06143d]/55 p-3 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setSendTargetLead(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#dce3ec] bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 border-b border-[#e2e8f0] pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#06143d]">
                  Enviar plantilla por WhatsApp a {sendTargetLead.name}
                </h3>
                <p className="mt-0.5 text-xs text-[#64748b] font-mono">
                  {sendTargetLead.phone} · {sendTargetLead.city}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSendTargetLead(null)}
                className="rounded-md p-1 text-[#64748b] hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                  Elige la plantilla
                </label>
                <select
                  value={selectedTplId}
                  onChange={(e) => handleSelectSendTemplate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[#cfd6df] bg-white px-3 text-xs font-semibold text-[#06143d]"
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#475569]">
                  Mensaje personalizado (puedes ajustarlo antes de enviar)
                </label>
                <textarea
                  rows={10}
                  value={draftMessage}
                  onChange={(e) => setDraftMessage(e.target.value)}
                  className="w-full rounded-lg border border-[#cfd6df] p-3 text-xs leading-relaxed text-[#06143d]"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => void handleCopyDraft()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#cfd6df] bg-white px-3 text-xs font-bold text-[#0f2342] hover:bg-slate-50"
              >
                {copiedMsg ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#0b7a4b]" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copiar texto</span>
                  </>
                )}
              </button>
              <a
                href={buildLeadWhatsappUrl(sendTargetLead.phone, draftMessage)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  markLeadAsSentWithTemplate();
                  setSendTargetLead(null);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#25D366] px-4 text-xs font-extrabold text-white hover:bg-[#1da851]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Abrir WhatsApp y marcar enviado</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
