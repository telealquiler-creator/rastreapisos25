import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Scale,
  ShieldAlert,
} from 'lucide-react';

interface LegalAiViewProps {
  onBackToSearch: () => void;
}

interface LegalAiTool {
  id: string;
  name: string;
  provider: string;
  description: string;
  url: string;
  buttonLabel: string;
  highlights: string[];
  accentBorder: string;
  accentBg: string;
  accentText: string;
  btnClass: string;
}

const SPANISH_LEGAL_AI_TOOLS: ReadonlyArray<LegalAiTool> = [
  {
    id: 'arag-chat-legal',
    name: 'Chat Legal de ARAG',
    provider: 'ARAG España',
    description:
      'Asistente de orientación jurídica con inteligencia artificial integrado en la web oficial de ARAG España. Pensado para dudas cotidianas de alquiler, vivienda, comunidad y contratos.',
    url: 'https://www.arag.es',
    buttonLabel: 'Visitar ARAG',
    highlights: [
      'Orientación inicial gratuita en derecho español',
      'Consultas sobre alquiler, fianzas, reparaciones y comunidades',
      'Servicio ofrecido directamente por ARAG España (seguro/defensa jurídica)',
    ],
    accentBorder: 'border-[#fed7aa]',
    accentBg: 'bg-[#fff7ed]',
    accentText: 'text-[#9a3412]',
    btnClass: 'bg-[#ea580c] hover:bg-[#c2410c]',
  },
  {
    id: 'alex-ai-legalitas',
    name: 'Álex AI (Legálitas)',
    provider: 'Legálitas',
    description:
      'Asistente virtual de inteligencia artificial de Legálitas especializado en responder dudas legales en lenguaje sencillo sobre vivienda, compraventa, contratos y consumo en España.',
    url: 'https://alexlegal.ai',
    buttonLabel: 'Visitar Álex AI',
    highlights: [
      'Acceso directo en alexlegal.ai para orientación rápida',
      'Lenguaje claro adaptado a legislación española',
      'Servicio ofrecido directamente por Legálitas (servicios jurídicos)',
    ],
    accentBorder: 'border-[#bfdbfe]',
    accentBg: 'bg-[#eff6ff]',
    accentText: 'text-[#1e40af]',
    btnClass: 'bg-[#0073b7] hover:bg-[#005a8f]',
  },
];

const SAMPLE_QUESTIONS: ReadonlyArray<{ id: string; topic: string; text: string }> = [
  {
    id: 'lau-fianza',
    topic: 'Alquiler y fianza',
    text: 'Según la Ley de Arrendamientos Urbanos (LAU) en España, ¿cuánta fianza legal y garantía adicional máxima me pueden pedir al alquilar un piso de vivienda habitual?',
  },
  {
    id: 'habitacion-contrato',
    topic: 'Alquiler de habitación',
    text: '¿Qué cláusulas básicas conviene revisar antes de firmar un contrato de alquiler de habitación en España (preaviso, empadronamiento, gastos y devolución de fianza)?',
  },
  {
    id: 'compra-arras',
    topic: 'Compra y arras',
    text: '¿Qué diferencia hay entre arras penitenciales y confirmatorias al comprar una vivienda en España y cómo añadir una cláusula condicionada a la concesión de hipoteca?',
  },
  {
    id: 'comunidad-derramas',
    topic: 'Comunidad y derramas',
    text: 'Si compro un piso en España y ya había una derrama aprobada en junta antes de la escritura, ¿quién debe pagarla legalmente, el vendedor o el comprador?',
  },
];

export function LegalAiView({ onBackToSearch }: LegalAiViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyQuestion = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="space-y-6" data-testid="legal-ai-view">
      {/* Header */}
      <section className="rounded-2xl border border-[#dce3ec] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#0073b7]">
              <Scale className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-extrabold tracking-wide text-[#0073b7] uppercase">
                Recursos externos en España
              </p>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#06143d]">
                Asesoría jurídica (IA)
              </h1>
              <p className="mt-1 max-w-3xl text-sm text-[#5c6f84]">
                Acceso directo a herramientas gratuitas de orientación jurídica con inteligencia
                artificial específicas para la legislación española, útiles para resolver dudas
                iniciales sobre alquileres, contratos, fianzas y compraventa.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToSearch}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-[#cfd6df] bg-white px-3.5 text-xs font-bold text-[#0f2342] transition-colors hover:bg-[#f8fafc]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver al buscador</span>
          </button>
        </div>

        {/* Independence & Orientation Disclaimer */}
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#fcd34d] bg-[#fffbeb] p-4 text-xs leading-relaxed text-[#78350f]">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#b45309]" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-extrabold text-[#92400e]">
              Aviso de independencia importante: RastreaPisos NO tiene nada que ver con estas
              empresas (ARAG, Legálitas u otras). Son entidades totalmente independientes.
            </p>
            <p>
              Tanto <strong>Chat Legal de ARAG</strong> como <strong>Álex AI (de Legálitas)</strong>{' '}
              son herramientas externas gratuitas que ofrecen <strong>orientación inicial</strong>{' '}
              y pertenecen a compañías que comercializan seguros y servicios jurídicos. Sus respuestas{' '}
              <strong>no sustituyen a un abogado</strong> ni constituyen asesoramiento legal vinculante;
              para casos complejos o firmas importantes, consulta siempre con un profesional colegiado.
            </p>
          </div>
        </div>
      </section>

      {/* External AI Tools Cards */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {SPANISH_LEGAL_AI_TOOLS.map((tool) => (
          <article
            key={tool.id}
            data-testid={`legal-ai-card-${tool.id}`}
            className={`flex h-full flex-col justify-between rounded-2xl border bg-white p-6 ${tool.accentBorder}`}
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`rounded-md px-2.5 py-1 text-[11px] font-extrabold ${tool.accentBg} ${tool.accentText}`}>
                  {tool.provider} · Entidad independiente
                </span>
                <span className="text-[11px] font-semibold text-[#64748b]">
                  Orientación inicial
                </span>
              </div>

              <h2 className="mt-3 font-display text-xl font-extrabold text-[#06143d]">
                {tool.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4f6278]">
                {tool.description}
              </p>

              <ul className="mt-4 space-y-2 text-xs text-[#334155]">
                {tool.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#06143d]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#eef2f6] pt-4">
              <span className="font-mono text-[11px] font-semibold text-[#64748b]">
                {tool.url.replace('https://', '')}
              </span>
              <a
                href={tool.url}
                target="_blank"
                rel="noopener noreferrer"
                data-testid={`legal-ai-visit-${tool.id}`}
                className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-extrabold text-white transition-colors ${tool.btnClass}`}
              >
                <span>{tool.buttonLabel}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </article>
        ))}
      </section>

      {/* Ready-to-copy questions */}
      <section className="rounded-2xl border border-[#dce3ec] bg-white p-5 sm:p-6">
        <h2 className="font-display text-base font-extrabold text-[#06143d]">
          Preguntas frecuentes listas para copiar y consultar
        </h2>
        <p className="mt-1 text-xs text-[#5c6f84]">
          Pulsa copiar y pégala directamente en el asistente externo que prefieras.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {SAMPLE_QUESTIONS.map((q) => (
            <div
              key={q.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4"
            >
              <div>
                <p className="text-[11px] font-extrabold text-[#0073b7] uppercase">
                  {q.topic}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#0f2342]">
                  {q.text}
                </p>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleCopyQuestion(q.id, q.text)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#cfd6df] bg-white px-3 text-[11px] font-bold text-[#0f2342] hover:border-[#06143d]"
                >
                  {copiedId === q.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#0b7a4b]" aria-hidden="true" />
                      <span>Copiada</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copiar pregunta</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
