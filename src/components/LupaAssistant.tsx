import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import {
  LUPA_DEFAULT_SUGGESTIONS,
  type LupaAction,
  type LupaAssistantContext,
  parseLocalLupaCommand,
} from '../lib/lupaAssistant';
import type { RentalGuideId } from '../lib/rentalGuides';

const LUPA_MASCOT_IMG = '/assets/aistudio/image_9bea2bc5.png';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  actions?: LupaAction[];
  isError?: boolean;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function mapActionHintToAction(hint: string): LupaAction | null {
  switch (hint) {
    case 'open_tour':
      return { type: 'open_tour', label: 'Ver recorrido completo', fullMode: true };
    case 'open_cart':
      return { type: 'open_cart', label: 'Abrir carrito' };
    case 'open_filters':
      return { type: 'open_filters_drawer', label: 'Abrir filtros' };
    case 'go_tienda':
      return { type: 'navigate', label: 'Ir a la Tienda', view: 'tienda' };
    case 'go_visitas':
      return { type: 'navigate', label: 'Ir a Mis visitas', view: 'visitas' };
    case 'guide_anti_estafa':
    case 'guide_documentos':
    case 'guide_encontrar_habitacion':
    case 'guide_motivos_rechazo':
    case 'guide_cuanto_ganar': {
      const id = hint.replace('guide_', '').replaceAll('_', '-') as RentalGuideId;
      return { type: 'open_guide', label: 'Abrir guía recomendada', guideId: id };
    }
    default:
      return null;
  }
}

interface LupaAssistantProps {
  context: LupaAssistantContext;
  hidden?: boolean;
  onExecuteAction: (action: LupaAction) => void;
}

export function LupaAssistant({
  context,
  hidden = false,
  onExecuteAction,
}: LupaAssistantProps) {
  const [open, setOpen] = useState(false);
  const [showHintBubble, setShowHintBubble] = useState(true);
  const [input, setInput] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: '¡Hola! Soy Lupita, tu lupa de RastreaPisos. Escríbeme o háblame por el micro: «habitaciones hasta 500 €», «pisos en Benimaclet», «¿cuánto hay que ganar?» o cualquier duda.',
    },
  ]);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const hasSpeech = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  useEffect(() => {
    if (!open) return;
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, isBusy, open]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (hidden && isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }
  }, [hidden, isListening]);

  if (hidden) return null;

  const stopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore stop errors
    }
    setIsListening(false);
  };

  const handleSend = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || isBusy) return;
    setVoiceNote(null);
    setInput('');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };
    setMessages((prev) => [...prev, userMsg]);

    // 1) Try instant zero-cost local parser first (real filters, sorting, guides, tours, FAQs)
    const local = parseLocalLupaCommand(text, context);
    if (local.matched) {
      for (const act of local.actions) {
        onExecuteAction(act);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: local.reply,
          actions: local.actions,
        },
      ]);
      return;
    }

    // 2) Open-ended question -> call server-side Gemini endpoint
    setIsBusy(true);
    try {
      const historyPayload = messages
        .slice(-6)
        .filter((m) => !m.isError && m.id !== 'welcome')
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: historyPayload,
          context: {
            totalListings: context.totalListings,
            filteredCount: context.filteredCount,
            neighborhoods: context.neighborhoods.slice(0, 20),
          },
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        reply?: string;
        actionHint?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text:
              data.error ||
              'No pude responder ahora mismo. Prueba con un filtro rápido como «pisos en Benimaclet» o «verificados».',
            isError: true,
          },
        ]);
        return;
      }
      const mapped = data.actionHint ? mapActionHintToAction(data.actionHint) : null;
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          text: data.reply || '',
          actions: mapped ? [mapped] : undefined,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: 'Sin conexión con el servidor ahora mismo. Los filtros rápidos, guías y búsqueda por voz siguen funcionando.',
          isError: true,
        },
      ]);
    } finally {
      setIsBusy(false);
    }
  };

  const handleToggleMic = async () => {
    if (isListening) {
      stopListening();
      return;
    }
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceNote(
        'Tu navegador no admite dictado por voz. Prueba con Chrome, Edge o Safari, o escribe tu mensaje.'
      );
      return;
    }

    // Request mic permission explicitly so browsers/iframes reliably surface the prompt
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch (err) {
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setVoiceNote(
            'El navegador bloqueó el micrófono. Pulsa el candado o icono de micro en la barra de direcciones para permitirlo (o abre la app en una pestaña nueva) y recarga.'
          );
          return;
        }
        if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setVoiceNote('No se detectó ningún micrófono conectado en este dispositivo.');
          return;
        }
      }
    }

    try {
      const rec = new Ctor();
      rec.lang = 'es-ES';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      recognitionRef.current = rec;
      setVoiceNote('Escuchando… di por ejemplo «habitaciones hasta 500 euros».');
      setIsListening(true);
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() || '';
        setIsListening(false);
        if (transcript) {
          setVoiceNote(null);
          void handleSend(transcript);
        } else {
          setVoiceNote('No te he oído bien. Pulsa el micro y prueba otra vez.');
        }
      };
      rec.onerror = (evt) => {
        setIsListening(false);
        setVoiceNote(
          evt.error === 'not-allowed' || evt.error === 'service-not-allowed'
            ? 'Activa el permiso de micrófono en la barra de direcciones (icono de candado/micro) y recarga, o abre la app en una pestaña nueva.'
            : 'No pude captar el audio. Prueba de nuevo o escríbelo.'
        );
      };
      rec.onend = () => {
        setIsListening(false);
      };
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceNote('No se pudo activar el micrófono en este dispositivo.');
    }
  };

  const handleResetChat = () => {
    stopListening();
    setVoiceNote(null);
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        text: '¡Chat limpio! Dime qué buscas, dime un filtro por voz o pregúntame cualquier duda de RastreaPisos.',
      },
    ]);
  };

  return (
    <div
      data-testid="lupa-assistant"
      className="fixed right-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[65] flex flex-col items-end gap-2 sm:right-5 sm:bottom-5"
    >
      {/* Comic chat panel */}
      {open && (
        <section
          role="dialog"
          aria-label="Chat con Lupita, asistente de RastreaPisos"
          data-testid="lupa-chat-panel"
          className="rp-lupa-bubble-in flex max-h-[min(72dvh,calc(100dvh-5.75rem))] w-[calc(100vw-1.5rem)] max-w-[360px] flex-col overflow-hidden rounded-2xl border-2 border-[#06143d] bg-white shadow-[5px_5px_0_#06143d]"
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-[#06143d] bg-[#06143d] px-3.5 py-2.5 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-white shadow-xs">
                <img
                  src={LUPA_MASCOT_IMG}
                  alt="Lupita RastreaPisos"
                  referrerPolicy="no-referrer"
                  className="h-full w-full scale-[1.06] object-cover"
                />
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-extrabold leading-tight">
                  Lupita · RastreaPisos
                </p>
                <p className="truncate text-[11px] font-medium text-[#bae6fd]">
                  Filtros, guías y dudas por voz o texto
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleResetChat}
                aria-label="Reiniciar conversación"
                title="Reiniciar chat"
                className="rounded-lg bg-white/10 p-1.5 text-white/85 transition-colors hover:bg-white/20 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="lupa-close-btn"
                onClick={() => {
                  stopListening();
                  setOpen(false);
                }}
                aria-label="Cerrar Lupita"
                className="rounded-lg bg-white/10 p-1.5 text-white/85 transition-colors hover:bg-white/20 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="min-h-0 flex-1 space-y-2.5 overflow-y-auto bg-[#f8fafc] p-3"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl border px-3 py-2 text-xs leading-relaxed shadow-xs ${
                    msg.role === 'user'
                      ? 'rounded-br-sm border-[#06143d] bg-[#ff4d36] font-semibold text-white'
                      : msg.isError
                      ? 'rounded-bl-sm border-[#fca5a5] bg-[#fef2f2] text-[#991b1b]'
                      : 'rounded-bl-sm border-[#cbd5e1] bg-white text-[#0f2342]'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {msg.actions.map((act, idx) => (
                        <button
                          key={`${msg.id}-act-${idx}`}
                          type="button"
                          onClick={() => onExecuteAction(act)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#06143d]/25 bg-[#eff6ff] px-2 py-1 text-[10.5px] font-extrabold text-[#06143d] transition-colors hover:bg-[#dbeafe]"
                        >
                          <Sparkles className="h-3 w-3 shrink-0 text-[#0073b7]" aria-hidden="true" />
                          <span>{act.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {isBusy && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm border border-[#cbd5e1] bg-white px-3 py-2 text-xs font-semibold text-[#64748b]">
                  Pensando…
                </div>
              </div>
            )}

            {/* Quick chips */}
            {messages.length <= 2 && !isBusy && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {LUPA_DEFAULT_SUGGESTIONS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => void handleSend(chip)}
                    className="rounded-lg border border-[#06143d]/25 bg-white px-2 py-1 text-[11px] font-bold text-[#0f2342] transition-colors hover:border-[#ff4d36] hover:bg-[#fff4f2] hover:text-[#991b1b]"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}
          </div>

          {voiceNote && (
            <div className="shrink-0 border-t border-[#bae6fd] bg-[#f0f9ff] px-3 py-1.5 text-[11px] font-semibold text-[#0c4a6e]">
              {voiceNote}
            </div>
          )}

          {/* Input bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="flex shrink-0 items-center gap-1.5 border-t-2 border-[#06143d] bg-white p-2.5"
          >
            <button
              type="button"
              data-testid="lupa-mic-btn"
              onClick={handleToggleMic}
              aria-label={isListening ? 'Detener micrófono' : 'Hablar con Lupita'}
              title={
                hasSpeech
                  ? isListening
                    ? 'Escuchando… pulsa para parar'
                    : 'Hablar por micrófono'
                  : 'Dictado por voz no disponible en este navegador'
              }
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 transition-colors ${
                isListening
                  ? 'animate-pulse border-[#dc2626] bg-[#dc2626] text-white'
                  : 'border-[#06143d] bg-[#eff6ff] text-[#06143d] hover:bg-[#dbeafe]'
              }`}
            >
              {isListening ? (
                <MicOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <input
              ref={inputRef}
              type="text"
              data-testid="lupa-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ej: pisos hasta 1.000 €..."
              className="h-9 min-w-0 flex-1 rounded-xl border-2 border-[#cbd5e1] bg-[#f8fafc] px-3 text-xs font-medium text-[#0f2342] placeholder:text-[#94a3b8] focus:border-[#06143d] focus:bg-white focus:outline-none"
            />

            <button
              type="submit"
              data-testid="lupa-send-btn"
              disabled={!input.trim() || isBusy}
              aria-label="Enviar mensaje"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#06143d] bg-[#ff4d36] text-white transition-colors hover:bg-[#e63e28] disabled:opacity-45"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <div className="flex shrink-0 items-center justify-between border-t border-[#e2e8f0] bg-[#f8fafc] px-3 py-1.5 text-[10px] font-semibold text-[#64748b]">
            <span>{context.filteredCount} anuncios en pantalla</span>
            <button
              type="button"
              onClick={() => onExecuteAction({ type: 'open_tour', label: 'Recorrido', fullMode: true })}
              className="inline-flex items-center gap-1 font-extrabold text-[#0073b7] hover:underline"
            >
              <Compass className="h-3 w-3" aria-hidden="true" />
              <span>Recorrido guiado</span>
            </button>
          </div>
        </section>
      )}

      {/* Floating mascot button + compact comic speech bubble */}
      <div className="flex items-end gap-2">
        {!open && showHintBubble && (
          <div className="rp-lupa-bubble-in relative flex max-w-[205px] items-center gap-1.5 rounded-2xl border-2 border-[#06143d] bg-white px-2.5 py-1.5 text-left shadow-[3px_3px_0_#06143d] sm:max-w-none sm:gap-2 sm:px-3 sm:py-2">
            <button
              type="button"
              onClick={() => {
                setShowHintBubble(false);
                setOpen(true);
              }}
              className="text-left"
            >
              <p className="text-[11px] font-extrabold leading-tight text-[#06143d]">
                ¡Pregúntame o háblame!
              </p>
              <p className="text-[10px] font-semibold text-[#475569]">
                Busco, filtro y resuelvo dudas
              </p>
            </button>
            <button
              type="button"
              onClick={() => setShowHintBubble(false)}
              aria-label="Ocultar aviso"
              className="rounded-md p-0.5 text-[#94a3b8] hover:bg-slate-100 hover:text-[#06143d]"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        )}

        <button
          type="button"
          data-testid="lupa-trigger-btn"
          onClick={() => {
            setShowHintBubble(false);
            setOpen((prev) => !prev);
          }}
          aria-expanded={open}
          aria-label={open ? 'Cerrar Lupita' : 'Abrir Lupita, asistente con voz y texto'}
          className="rp-lupa-float group relative flex h-[58px] w-[58px] shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-[#06143d] bg-white shadow-[3px_4px_0_#06143d] transition-transform hover:scale-105 active:translate-y-0.5 sm:h-16 sm:w-16"
        >
          <img
            src={LUPA_MASCOT_IMG}
            alt="Lupita, asistente de RastreaPisos"
            referrerPolicy="no-referrer"
            className="h-full w-full scale-[1.08] object-cover"
          />
          {!open && (
            <span
              aria-hidden="true"
              className="absolute right-1 bottom-1 flex h-4 w-4 items-center justify-center rounded-full border border-white bg-[#ff4d36] text-[8px] font-black text-white shadow-xs"
            >
              ?
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
