import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Minus,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AppView } from '../types';
import {
  GuidedTourStep,
  TOUR_ROLE_LABELS,
  TOUR_SPEED_OPTIONS,
  TourFilterSignals,
  TourId,
  TourPlanContext,
  TourPlaybackSpeed,
  TourPrices,
  TourRoleContext,
  TourStripeMode,
  clearSavedTourState,
  computeSafeScrollDelta,
  computeStepDurationMs,
  computeTourCardLayout,
  extractTourFilterId,
  getFullTourOrderForRole,
  getFullTourSteps,
  getGuidedTourStepsForId,
  getTourCatalogForRole,
  hasSpotlightRectChanged,
  resolveTourRole,
  saveTourState,
} from '../lib/guidedTour';
import {
  buildTourNarrationText,
  estimateNarrationDurationMs,
  isSpeechSynthesisSupported,
  loadTourVoiceDefault,
  parseTourStepJump,
  pickPreferredFemaleSpanishVoice,
  saveTourVoiceDefault,
  speedToSpeechRate,
} from '../lib/tourVoice';

interface GuidedTourModalProps {
  open: boolean;
  plan: TourPlanContext;
  role?: TourRoleContext;
  tourUserId?: string;
  initialTourId?: TourId;
  initialFullMode?: boolean;
  initialStepIndex?: number;
  startMinimized?: boolean;
  canAccessVerifier?: boolean;
  canAccessCrm?: boolean;
  isAuthenticated?: boolean;
  freeWelcomeAvailable?: boolean;
  unlockCredits?: number;
  creditsEnabled?: boolean;
  prices?: Partial<TourPrices>;
  filterSignals?: TourFilterSignals;
  onClose: () => void;
  onNavigate?: (view: AppView) => void;
  onSetMobileFiltersOpen?: (open: boolean) => void;
  onEnsureDesktopFiltersOpen?: () => void;
  onSetCartOpen?: (open: boolean) => void;
  onActiveTourFilterChange?: (filterId: string | null) => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function findVisibleTarget(selector?: string): HTMLElement | null {
  if (!selector || typeof document === 'undefined') return null;
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(selector));
  for (const el of nodes) {
    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    if (
      rect.width > 0 &&
      rect.height > 0 &&
      style.display !== 'none' &&
      style.visibility !== 'hidden'
    ) {
      return el;
    }
  }
  return null;
}

function getHeaderBottom(): number {
  if (typeof document === 'undefined') return 88;
  const header = document.querySelector('header');
  if (!header) return 88;
  const stickyWrap = header.closest('.sticky') as HTMLElement | null;
  const r = (stickyWrap || header).getBoundingClientRect();
  return Math.max(56, Math.min(140, r.bottom));
}

export function GuidedTourModal({
  open,
  plan,
  role,
  tourUserId = 'guest',
  initialTourId = 'filtros',
  initialFullMode = false,
  initialStepIndex = 0,
  startMinimized = false,
  canAccessVerifier = false,
  canAccessCrm = false,
  isAuthenticated = false,
  freeWelcomeAvailable = false,
  unlockCredits = 0,
  creditsEnabled = false,
  prices,
  filterSignals,
  onClose,
  onNavigate,
  onSetMobileFiltersOpen,
  onEnsureDesktopFiltersOpen,
  onSetCartOpen,
  onActiveTourFilterChange,
}: GuidedTourModalProps) {
  const [activeTourId, setActiveTourId] = useState<TourId>(initialTourId);
  const [isFullMode, setIsFullMode] = useState(initialFullMode);
  const [stepIndex, setStepIndex] = useState(initialStepIndex);
  const [minimized, setMinimized] = useState(startMinimized);
  const [autoPlay, setAutoPlay] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<TourPlaybackSpeed>('normal');
  const [voiceEnabledDefault, setVoiceEnabledDefault] = useState<boolean>(() =>
    loadTourVoiceDefault()
  );
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const availableVoicesRef = useRef<SpeechSynthesisVoice[]>([]);
  availableVoicesRef.current = availableVoices;
  const [stripeMode, setStripeMode] = useState<TourStripeMode>('unconfigured');
  const [autoPlayProgress, setAutoPlayProgress] = useState(0);
  const speechRunIdRef = useRef(0);
  const speechAdvanceTimerRef = useRef<number | null>(null);
  const speechProgressTickRef = useRef<number | null>(null);
  const stopSpeechRef = useRef<() => void>(() => {});
  const speakStepRef = useRef<
    (step: GuidedTourStep | undefined, onComplete?: () => void) => boolean
  >(() => false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch('/api/payments/status', { cache: 'no-store' })
      .then((res) =>
        res.ok
          ? res.json()
          : { stripeConfigured: false, stripeMode: 'unconfigured' }
      )
      .then((data: { stripeConfigured?: boolean; stripeMode?: TourStripeMode }) => {
        if (!cancelled) {
          setStripeMode(
            data.stripeMode || (data.stripeConfigured ? 'live' : 'unconfigured')
          );
        }
      })
      .catch(() => {
        if (!cancelled) setStripeMode('unconfigured');
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  // Load browser SpeechSynthesis voices (including async Chromium/Edge neural voices)
  useEffect(() => {
    if (!isSpeechSynthesisSupported()) return;
    const synth = window.speechSynthesis;
    const refreshVoices = () => {
      try {
        const list = synth.getVoices();
        if (list.length > 0) {
          setAvailableVoices(list);
        }
      } catch {
        // ignore speech synthesis errors
      }
    };
    refreshVoices();
    synth.addEventListener?.('voiceschanged', refreshVoices);
    return () => {
      synth.removeEventListener?.('voiceschanged', refreshVoices);
    };
  }, []);
  const [advanceNotice, setAdvanceNotice] = useState<string | null>(null);
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);
  const [targetMissing, setTargetMissing] = useState(false);
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const [hoveredStepIdx, setHoveredStepIdx] = useState<number | null>(null);
  const [jumpInput, setJumpInput] = useState('');
  const [measuredCardHeight, setMeasuredCardHeight] = useState(200);
  const [viewport, setViewport] = useState(() =>
    typeof window !== 'undefined'
      ? { width: window.innerWidth, height: window.innerHeight }
      : { width: 1440, height: 900 }
  );
  const cardRef = useRef<HTMLDivElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const stepStripRef = useRef<HTMLDivElement | null>(null);
  const prevSignalRef = useRef<{ stepId: string; value: string } | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const lastOpenRef = useRef(false);
  const lastSyncedStepKeyRef = useRef<string | null>(null);
  const lastScrolledStepKeyRef = useRef<string | null>(null);
  const navigatingLockRef = useRef(false);

  const onCloseRef = useRef(onClose);
  const onNavigateRef = useRef(onNavigate);
  const onSetMobileFiltersOpenRef = useRef(onSetMobileFiltersOpen);
  const onEnsureDesktopFiltersOpenRef = useRef(onEnsureDesktopFiltersOpen);
  const onSetCartOpenRef = useRef(onSetCartOpen);
  const onActiveTourFilterChangeRef = useRef(onActiveTourFilterChange);
  const filterSignalsRef = useRef(filterSignals);

  onCloseRef.current = onClose;
  onNavigateRef.current = onNavigate;
  onSetMobileFiltersOpenRef.current = onSetMobileFiltersOpen;
  onEnsureDesktopFiltersOpenRef.current = onEnsureDesktopFiltersOpen;
  onSetCartOpenRef.current = onSetCartOpen;
  onActiveTourFilterChangeRef.current = onActiveTourFilterChange;
  filterSignalsRef.current = filterSignals;

  const effectiveRole: TourRoleContext = useMemo(
    () =>
      role ??
      resolveTourRole({
        isAuthenticated,
        plan,
      }),
    [role, isAuthenticated, plan]
  );

  const roleOrder = useMemo(
    () => getFullTourOrderForRole(effectiveRole),
    [effectiveRole]
  );

  const roleCatalog = useMemo(
    () => getTourCatalogForRole(effectiveRole),
    [effectiveRole]
  );

  const priceSingle = prices?.singleListing;
  const price1d = prices?.access1d;
  const price7d = prices?.access7d;
  const price15d = prices?.access15d;
  const price30d = prices?.access30d;
  const price60d = prices?.access60d;
  const priceConcierge = prices?.visitConcierge;
  const pricePerAppointment = prices?.visitPerAppointment;

  const tourOpts = useMemo(
    () => ({
      plan,
      role: effectiveRole,
      canAccessVerifier,
      canAccessCrm,
      isAuthenticated,
      freeWelcomeAvailable,
      unlockCredits,
      creditsEnabled,
      stripeMode,
      prices:
        priceSingle !== undefined ||
        price1d !== undefined ||
        price7d !== undefined ||
        price15d !== undefined ||
        price30d !== undefined ||
        price60d !== undefined ||
        priceConcierge !== undefined ||
        pricePerAppointment !== undefined
          ? {
              singleListing: priceSingle,
              access1d: price1d,
              access7d: price7d,
              access15d: price15d,
              access30d: price30d,
              access60d: price60d,
              visitConcierge: priceConcierge,
              visitPerAppointment: pricePerAppointment,
            }
          : undefined,
    }),
    [
      plan,
      effectiveRole,
      canAccessVerifier,
      canAccessCrm,
      isAuthenticated,
      freeWelcomeAvailable,
      unlockCredits,
      creditsEnabled,
      stripeMode,
      priceSingle,
      price1d,
      price7d,
      price15d,
      price30d,
      price60d,
      priceConcierge,
      pricePerAppointment,
    ]
  );

  const steps: GuidedTourStep[] = useMemo(
    () =>
      isFullMode
        ? getFullTourSteps(tourOpts)
        : getGuidedTourStepsForId(activeTourId, tourOpts),
    [isFullMode, activeTourId, tourOpts]
  );

  const safeIndex = Math.min(Math.max(0, stepIndex), Math.max(0, steps.length - 1));
  const current = steps[safeIndex];
  const currentId = current?.id ?? null;
  const currentTourId: TourId = current?.tourId || activeTourId;
  const currentRef = useRef<GuidedTourStep | undefined>(current);
  currentRef.current = current;

  // Reset state cleanly each time the modal opens
  useEffect(() => {
    if (open && !lastOpenRef.current) {
      setActiveTourId(initialTourId);
      setIsFullMode(initialFullMode);
      setStepIndex(initialStepIndex);
      setMinimized(startMinimized);
      setAutoPlay(false);
      setAutoPlayProgress(0);
      setAdvanceNotice(null);
      setDetailsExpanded(false);
      setTargetMissing(false);
      prevSignalRef.current = null;
      lastSyncedStepKeyRef.current = null;
      lastScrolledStepKeyRef.current = null;
      navigatingLockRef.current = false;
    }
    if (!open) {
      lastSyncedStepKeyRef.current = null;
      lastScrolledStepKeyRef.current = null;
      navigatingLockRef.current = false;
    }
    lastOpenRef.current = open;
  }, [open, initialTourId, initialFullMode, initialStepIndex, startMinimized]);

  // Collapse expanded mobile/dock details on step change so each step starts clean & unobtrusive
  useEffect(() => {
    setDetailsExpanded(false);
    setTargetMissing(false);
    setHoveredStepIdx(null);
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [currentId]);

  // Keep active step mini-button visible inside the horizontal compact mobile strip
  useEffect(() => {
    const strip = stepStripRef.current;
    if (!strip) return;
    const activeBtn = strip.querySelector<HTMLButtonElement>(
      `[data-tour-step-btn="${safeIndex}"]`
    );
    if (!activeBtn) return;
    if (strip.scrollWidth > strip.clientWidth) {
      const targetLeft =
        activeBtn.offsetLeft - strip.clientWidth / 2 + activeBtn.clientWidth / 2;
      strip.scrollTo({ left: Math.max(0, targetLeft), behavior: 'auto' });
    }
  }, [safeIndex, currentId, open, minimized]);

  // Observe real rendered guide card height so side/dock clamping never relies on stale estimates
  useEffect(() => {
    if (!open || minimized) return;
    const node = cardRef.current;
    if (!node) return;
    const updateHeight = () => {
      const h = Math.round(node.getBoundingClientRect().height);
      if (h > 0) {
        setMeasuredCardHeight((prev) => (Math.abs(prev - h) > 4 ? h : prev));
      }
    };
    updateHeight();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateHeight);
    ro.observe(node);
    return () => ro.disconnect();
  }, [open, minimized, currentId, detailsExpanded]);

  const stopSpeech = useCallback(() => {
    speechRunIdRef.current += 1;
    if (speechAdvanceTimerRef.current !== null) {
      window.clearTimeout(speechAdvanceTimerRef.current);
      speechAdvanceTimerRef.current = null;
    }
    if (speechProgressTickRef.current !== null) {
      window.clearInterval(speechProgressTickRef.current);
      speechProgressTickRef.current = null;
    }
    try {
      if (isSpeechSynthesisSupported()) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore cancel errors
    }
    setIsSpeaking(false);
  }, []);
  stopSpeechRef.current = stopSpeech;

  const preferredFemaleVoice = useMemo(() => {
    if (!isSpeechSynthesisSupported()) return null;
    const htmlLang =
      typeof document !== 'undefined' && document.documentElement.lang
        ? document.documentElement.lang
        : 'es-ES';
    const langTag = htmlLang.toLowerCase().startsWith('es') ? 'es-ES' : htmlLang;
    return pickPreferredFemaleSpanishVoice(availableVoices, langTag);
  }, [availableVoices]);

  const speakStep = useCallback(
    (step: GuidedTourStep | undefined, onComplete?: () => void): boolean => {
      stopSpeech();
      if (!step || !isSpeechSynthesisSupported()) {
        return false;
      }
      const text = buildTourNarrationText(step);
      if (!text) return false;

      const synth = window.speechSynthesis;
      const runId = ++speechRunIdRef.current;
      const utterance = new window.SpeechSynthesisUtterance(text);
      const liveVoices =
        availableVoicesRef.current.length > 0
          ? availableVoicesRef.current
          : synth.getVoices();
      const htmlLang =
        typeof document !== 'undefined' && document.documentElement.lang
          ? document.documentElement.lang
          : 'es-ES';
      const langTag = htmlLang.toLowerCase().startsWith('es') ? 'es-ES' : htmlLang;
      const chosenVoice = pickPreferredFemaleSpanishVoice(liveVoices, langTag);

      if (chosenVoice) {
        utterance.lang = chosenVoice.lang || langTag;
        try {
          if (
            typeof window.SpeechSynthesisVoice === 'undefined' ||
            chosenVoice instanceof window.SpeechSynthesisVoice
          ) {
            utterance.voice = chosenVoice;
          }
        } catch {
          // ignore non-native voice objects and rely on utterance.lang
        }
      } else {
        utterance.lang = langTag;
      }
      utterance.rate = speedToSpeechRate(playbackSpeed);
      utterance.pitch = 1.06;
      utterance.volume = 1;

      const estimatedMs = estimateNarrationDurationMs(text, playbackSpeed);
      const startAt = Date.now();
      let settled = false;

      const finish = (didSpeak: boolean) => {
        if (settled || speechRunIdRef.current !== runId) return;
        settled = true;
        if (speechProgressTickRef.current !== null) {
          window.clearInterval(speechProgressTickRef.current);
          speechProgressTickRef.current = null;
        }
        setIsSpeaking(false);
        if (onComplete && didSpeak) {
          setAutoPlayProgress(100);
          speechAdvanceTimerRef.current = window.setTimeout(() => {
            if (speechRunIdRef.current === runId) {
              onComplete();
            }
          }, 420);
        }
      };

      utterance.onstart = () => {
        if (speechRunIdRef.current !== runId) return;
        setIsSpeaking(true);
      };

      utterance.onend = () => {
        finish(true);
      };

      utterance.onerror = () => {
        finish(false);
      };

      try {
        setIsSpeaking(true);
        if (onComplete) {
          setAutoPlayProgress(2);
          speechProgressTickRef.current = window.setInterval(() => {
            if (speechRunIdRef.current !== runId) return;
            const elapsed = Date.now() - startAt;
            const pct = Math.min(96, (elapsed / estimatedMs) * 100);
            setAutoPlayProgress(pct);
            if (elapsed > estimatedMs + 6000) {
              finish(true);
            }
          }, 120);
        }
        synth.speak(utterance);
        return true;
      } catch {
        finish(false);
        return false;
      }
    },
    [playbackSpeed, stopSpeech]
  );
  speakStepRef.current = speakStep;

  const toggleVoiceDefault = useCallback(() => {
    setVoiceEnabledDefault((prev) => {
      const next = !prev;
      saveTourVoiceDefault(next);
      if (!next) {
        stopSpeechRef.current();
      }
      return next;
    });
  }, []);

  const handleClose = useCallback(() => {
    stopSpeechRef.current();
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    setAutoPlay(false);
    setMinimized(false);
    setAdvanceNotice(null);
    setDetailsExpanded(false);
    setTargetMissing(false);
    prevSignalRef.current = null;
    lastSyncedStepKeyRef.current = null;
    lastScrolledStepKeyRef.current = null;
    navigatingLockRef.current = false;
    clearSavedTourState(tourUserId);
    onActiveTourFilterChangeRef.current?.(null);
    window.dispatchEvent(new CustomEvent('rp-tour-offers', { detail: { open: false } }));
    onSetMobileFiltersOpenRef.current?.(false);
    onCloseRef.current();
  }, [tourUserId]);

  const goToIndex = useCallback(
    (next: number) => {
      if (navigatingLockRef.current) return;
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
      setAdvanceNotice(null);
      setAutoPlayProgress(0);
      prevSignalRef.current = null;
      if (steps.length === 0) {
        handleClose();
        return;
      }
      if (next >= steps.length) {
        // In single-tour mode, transition seamlessly along the active role's order
        if (!isFullMode) {
          const orderIdx = roleOrder.indexOf(currentTourId);
          if (orderIdx >= 0 && orderIdx < roleOrder.length - 1) {
            navigatingLockRef.current = true;
            setActiveTourId(roleOrder[orderIdx + 1]);
            setStepIndex(0);
            window.setTimeout(() => {
              navigatingLockRef.current = false;
            }, 80);
            return;
          }
        }
        handleClose();
        return;
      }
      setStepIndex(Math.max(0, next));
    },
    [currentTourId, handleClose, isFullMode, roleOrder, steps.length]
  );

  const selectTour = useCallback(
    (tourId: TourId, fullMode = false) => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
      setAdvanceNotice(null);
      setAutoPlayProgress(0);
      setDetailsExpanded(false);
      setTargetMissing(false);
      prevSignalRef.current = null;
      lastScrolledStepKeyRef.current = null;
      navigatingLockRef.current = false;
      setIsFullMode(fullMode);
      setActiveTourId(tourId);
      setStepIndex(0);
      setJumpInput('');
      setHoveredStepIdx(null);
      setMinimized(false);
    },
    []
  );

  // Sync view, filters, and cart drawer state ONLY when the active step ID changes
  useEffect(() => {
    if (!open || !currentId) return;
    const step = currentRef.current;
    if (!step) return;
    if (lastSyncedStepKeyRef.current === currentId) return;
    lastSyncedStepKeyRef.current = currentId;

    if (step.ensureView) {
      onNavigateRef.current?.(step.ensureView);
    }
    if (step.ensureDesktopFiltersOpen) {
      onEnsureDesktopFiltersOpenRef.current?.();
    }
    if (typeof step.openMobileFilters === 'boolean') {
      if (window.innerWidth < 1024) {
        onSetMobileFiltersOpenRef.current?.(step.openMobileFilters);
      } else if (!step.openMobileFilters) {
        onSetMobileFiltersOpenRef.current?.(false);
      }
    }
    if (typeof step.ensureCartOpen === 'boolean') {
      onSetCartOpenRef.current?.(step.ensureCartOpen);
    }
  }, [open, currentId]);

  // Persist minimized tour state
  useEffect(() => {
    if (!open || !currentId) return;
    saveTourState(tourUserId, {
      tourId: currentTourId,
      stepIndex: safeIndex,
      minimized,
    });
  }, [open, currentId, currentTourId, safeIndex, minimized, tourUserId]);

  // Live auto-advance on real filter interaction (baseline keyed strictly by step ID)
  const currentSignalKey = current?.signalKey ?? null;
  const currentSignalValue =
    currentSignalKey && filterSignals ? filterSignals[currentSignalKey] : null;
  const currentAutoAdvanceMode = current?.autoAdvanceMode ?? null;

  useEffect(() => {
    if (
      !open ||
      minimized ||
      autoPlay ||
      !currentId ||
      !currentSignalKey ||
      currentSignalValue === null
    ) {
      prevSignalRef.current = null;
      return;
    }
    if (
      prevSignalRef.current === null ||
      prevSignalRef.current.stepId !== currentId
    ) {
      prevSignalRef.current = { stepId: currentId, value: currentSignalValue };
      return;
    }
    if (prevSignalRef.current.value !== currentSignalValue) {
      prevSignalRef.current = { stepId: currentId, value: currentSignalValue };
      if (currentAutoAdvanceMode === 'on-change') {
        const msg =
          currentSignalKey === 'apply'
            ? '¡Filtros aplicados! Pasando al Panel Anuncios...'
            : '¡Hecho! Pasando al siguiente paso...';
        setAdvanceNotice(msg);
        if (advanceTimerRef.current !== null) {
          window.clearTimeout(advanceTimerRef.current);
        }
        advanceTimerRef.current = window.setTimeout(() => {
          advanceTimerRef.current = null;
          goToIndex(safeIndex + 1);
        }, 700);
      }
    }
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
    };
  }, [
    open,
    minimized,
    autoPlay,
    currentId,
    currentSignalKey,
    currentSignalValue,
    currentAutoAdvanceMode,
    safeIndex,
    goToIndex,
  ]);

  // Auto-open and auto-close filter dropdowns/accordions on both manual and Auto stepping
  const autoOpenFilterId =
    open && !minimized && currentTourId === 'filtros'
      ? extractTourFilterId(current?.targetSelector)
      : null;

  useEffect(() => {
    onActiveTourFilterChangeRef.current?.(autoOpenFilterId);
  }, [autoOpenFilterId]);

  // Auto-open/close the "Ver ofertas" dropdown on the first listing card when the step highlights it
  const shouldOpenOffers = Boolean(open && !minimized && current?.autoExpandOffers);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('rp-tour-offers', { detail: { open: shouldOpenOffers } })
    );
  }, [shouldOpenOffers, currentId]);

  useEffect(() => {
    return () => {
      stopSpeechRef.current();
      onActiveTourFilterChangeRef.current?.(null);
      window.dispatchEvent(new CustomEvent('rp-tour-offers', { detail: { open: false } }));
    };
  }, []);

  // Auto-play & voice narration coordinator (keyed strictly by step ID + voice/speed toggles)
  const goToIndexRef = useRef(goToIndex);
  const handleCloseRef = useRef(handleClose);
  const stepsLengthRef = useRef(steps.length);
  const safeIndexRef = useRef(safeIndex);
  goToIndexRef.current = goToIndex;
  handleCloseRef.current = handleClose;
  stepsLengthRef.current = steps.length;
  safeIndexRef.current = safeIndex;

  useEffect(() => {
    if (!open || minimized || !currentId) {
      stopSpeechRef.current();
      setAutoPlayProgress(0);
      return;
    }

    const step = currentRef.current;

    // When NOT in auto-play: speak current step if default voice is enabled; otherwise stay silent
    if (!autoPlay) {
      setAutoPlayProgress(0);
      if (voiceEnabledDefault && isSpeechSynthesisSupported()) {
        speakStepRef.current(step);
      } else {
        stopSpeechRef.current();
      }
      return () => {
        stopSpeechRef.current();
      };
    }

    const advanceAfterStep = () => {
      if (safeIndexRef.current + 1 >= stepsLengthRef.current) {
        setAutoPlay(false);
        setAutoPlayProgress(0);
        stopSpeechRef.current();
        if (isFullMode) {
          handleCloseRef.current();
        }
      } else {
        goToIndexRef.current(safeIndexRef.current + 1);
      }
    };

    // In auto-play with voice enabled: speak and auto-advance right after the female voice finishes!
    const hasVoices =
      isSpeechSynthesisSupported() &&
      (availableVoicesRef.current.length > 0 ||
        window.speechSynthesis.getVoices().length > 0);
    if (voiceEnabledDefault && hasVoices) {
      const started = speakStepRef.current(step, advanceAfterStep);
      if (started) {
        return () => {
          stopSpeechRef.current();
        };
      }
    }

    // Silent auto-play (or browser without TTS voices): smooth timed progress bar
    stopSpeechRef.current();
    const baseMs = step?.autoPlayMs ?? 3800;
    const duration = computeStepDurationMs(baseMs, playbackSpeed);
    const startAt = Date.now();
    let advanced = false;
    const tick = window.setInterval(() => {
      if (advanced) return;
      const elapsed = Date.now() - startAt;
      const pct = Math.min(100, (elapsed / duration) * 100);
      setAutoPlayProgress(pct);
      if (elapsed >= duration) {
        advanced = true;
        window.clearInterval(tick);
        advanceAfterStep();
      }
    }, 80);
    return () => {
      advanced = true;
      window.clearInterval(tick);
    };
  }, [
    open,
    minimized,
    autoPlay,
    playbackSpeed,
    currentId,
    voiceEnabledDefault,
    isFullMode,
  ]);

  // Measure target rect continuously when step/view/scroll changes without redundant state churn
  const measureTarget = useCallback(() => {
    setViewport((prev) =>
      prev.width === window.innerWidth && prev.height === window.innerHeight
        ? prev
        : { width: window.innerWidth, height: window.innerHeight }
    );
    const step = currentRef.current;
    if (!open || minimized || !step?.targetSelector) {
      setTargetRect((prev) => (prev === null ? prev : null));
      return;
    }
    const el = findVisibleTarget(step.targetSelector);
    if (!el) {
      setTargetRect((prev) => (prev === null ? prev : null));
      return;
    }
    const r = el.getBoundingClientRect();
    const pad = 6;
    const isInHeader = Boolean(el.closest('header'));
    const minTop = isInHeader ? 0 : getHeaderBottom() + 2;
    const top = Math.round(Math.max(minTop, r.top - pad));
    const left = Math.round(Math.max(0, r.left - pad));
    const right = Math.round(Math.min(window.innerWidth, r.right + pad));
    const bottom = Math.round(Math.min(window.innerHeight, r.bottom + pad));
    const nextRect: SpotlightRect = {
      top,
      left,
      width: Math.max(0, right - left),
      height: Math.max(0, bottom - top),
    };
    setTargetRect((prev) => (hasSpotlightRectChanged(prev, nextRect) ? nextRect : prev));
  }, [open, minimized]);

  // Scroll target ONCE per step change into the safe visible band (not hidden under header or tour card)
  useLayoutEffect(() => {
    if (!open || minimized || !currentId) return;
    let observer: ResizeObserver | null = null;
    const scrollAndMeasure = (allowScroll: boolean, markMissing: boolean) => {
      const step = currentRef.current;
      if (!step) return;
      const el = findVisibleTarget(step.targetSelector);
      if (!el) {
        if (markMissing && step.targetSelector && step.targetSelector !== 'main') {
          setTargetMissing(true);
        }
        measureTarget();
        return;
      }
      setTargetMissing(false);
      if (
        allowScroll &&
        step.targetSelector !== 'main' &&
        lastScrolledStepKeyRef.current !== currentId
      ) {
        lastScrolledStepKeyRef.current = currentId;
        const headerBottom = getHeaderBottom();
        const r = el.getBoundingClientRect();
        const previewLayout = computeTourCardLayout({
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
          headerBottom,
          targetRect: {
            top: Math.max(headerBottom, r.top),
            left: Math.max(0, r.left),
            width: Math.min(window.innerWidth, r.width),
            height: r.height,
          },
          preferPlacement: step.preferPlacement,
          cardHeight: measuredCardHeight,
          isFullPageTarget: false,
        });
        const delta = computeSafeScrollDelta({
          targetTop: r.top,
          targetHeight: r.height,
          viewportHeight: window.innerHeight,
          headerBottom,
          reservedTop: previewLayout.reservedTop,
          reservedBottom: previewLayout.reservedBottom,
          align: step.scrollAlign,
        });
        if (Math.abs(delta) > 8 && !el.closest('header')) {
          window.scrollBy({ top: delta, behavior: 'auto' });
        }
      }
      if (typeof ResizeObserver !== 'undefined') {
        observer?.disconnect();
        observer = new ResizeObserver(() => measureTarget());
        observer.observe(el);
      }
      measureTarget();
    };
    const raf = window.requestAnimationFrame(() => scrollAndMeasure(true, false));
    const t1 = window.setTimeout(() => scrollAndMeasure(true, false), 110);
    const t2 = window.setTimeout(() => scrollAndMeasure(false, true), 380);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      observer?.disconnect();
    };
  }, [open, minimized, currentId, autoOpenFilterId, shouldOpenOffers, measureTarget, measuredCardHeight]);

  useEffect(() => {
    if (!open) return;
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [open, measureTarget]);

  if (!open || !current) return null;

  // Minimized floating pill
  if (minimized) {
    return (
      <div className="fixed bottom-4 left-4 z-[90] flex items-center gap-2 rounded-2xl border border-[#0f2342]/15 bg-[#06143d] px-3.5 py-2.5 text-white shadow-2xl">
        <Compass className="h-4 w-4 text-[#ff7b66]" aria-hidden="true" />
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="text-left text-xs font-bold hover:underline"
        >
          Ver ayuda · {current.badge}
        </button>
        <button
          type="button"
          onClick={() => goToIndex(safeIndex + 1)}
          className="rounded-lg bg-[#ff4d36] px-2 py-1 text-[11px] font-extrabold text-white hover:bg-[#e63e28]"
        >
          Siguiente
        </button>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Cerrar ayuda"
          className="rounded-md p-1 text-white/75 hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  const isLastStep = safeIndex === steps.length - 1;
  const currentMultiCount =
    current.signalKey &&
    filterSignals?.counts &&
    current.signalKey in filterSignals.counts
      ? filterSignals.counts[
          current.signalKey as keyof NonNullable<TourFilterSignals['counts']>
        ]
      : 0;

  const isFullPageTarget = current.targetSelector === 'main';
  const headerBottomSafe = getHeaderBottom();

  // Compute guaranteed zero-overlap layout across Desktop, Tablet, and Mobile
  const layout = computeTourCardLayout({
    viewportWidth: viewport.width,
    viewportHeight: viewport.height,
    headerBottom: headerBottomSafe,
    targetRect: isFullPageTarget ? null : targetRect,
    preferPlacement: current.preferPlacement,
    cardHeight: measuredCardHeight,
    isFullPageTarget,
  });

  const isCompactDock = layout.isCompactDock;
  const isSidePanel = !isCompactDock;
  const cardStyle: React.CSSProperties = {
    position: 'fixed',
    top: layout.top,
    bottom: layout.bottom,
    left: layout.left,
    width: layout.width,
    maxHeight: isCompactDock && detailsExpanded
      ? Math.max(240, viewport.height - headerBottomSafe - 24)
      : layout.maxHeight,
  };

  const nextTourIdx = roleOrder.indexOf(currentTourId);
  const hasNextTour =
    !isFullMode && nextTourIdx >= 0 && nextTourIdx < roleOrder.length - 1;
  const nextTourLabel = hasNextTour
    ? roleCatalog.find((t) => t.id === roleOrder[nextTourIdx + 1])?.shortLabel
    : null;

  const showExpandedBody = isSidePanel || detailsExpanded;

  // Build single seamless SVG cutout path so fractional DPR scaling never shows a hairline gap
  const holeX = targetRect ? Math.max(0, targetRect.left) : 0;
  const holeY = targetRect ? Math.max(0, targetRect.top) : 0;
  const holeW = targetRect
    ? Math.max(0, Math.min(viewport.width - holeX, targetRect.width))
    : 0;
  const holeH = targetRect
    ? Math.max(0, Math.min(viewport.height - holeY, targetRect.height))
    : 0;
  const holeR = Math.min(12, holeW / 2, holeH / 2);
  const cutoutPath =
    targetRect && !isFullPageTarget
      ? [
          `M 0 0 H ${viewport.width} V ${viewport.height} H 0 Z`,
          `M ${holeX + holeR} ${holeY}`,
          `H ${holeX + holeW - holeR}`,
          `Q ${holeX + holeW} ${holeY} ${holeX + holeW} ${holeY + holeR}`,
          `V ${holeY + holeH - holeR}`,
          `Q ${holeX + holeW} ${holeY + holeH} ${holeX + holeW - holeR} ${holeY + holeH}`,
          `H ${holeX + holeR}`,
          `Q ${holeX} ${holeY + holeH} ${holeX} ${holeY + holeH - holeR}`,
          `V ${holeY + holeR}`,
          `Q ${holeX} ${holeY} ${holeX + holeR} ${holeY}`,
          'Z',
        ].join(' ')
      : '';

  return (
    <div
      className="fixed inset-0 z-[80] pointer-events-none"
      role="region"
      aria-label="Ayuda interactiva paso a paso"
      data-tour-placement={layout.placement}
      data-tour-compact={isCompactDock ? 'true' : 'false'}
    >
      {/* Seamless single-path SVG spotlight backdrop (zero seams at any DPR / Windows scaling) */}
      {targetRect && !isFullPageTarget ? (
        <>
          <svg
            aria-hidden="true"
            width={viewport.width}
            height={viewport.height}
            viewBox={`0 0 ${viewport.width} ${viewport.height}`}
            className="pointer-events-none fixed inset-0 h-full w-full"
            shapeRendering="geometricPrecision"
          >
            <path
              d={cutoutPath}
              fill="rgba(6, 20, 61, 0.45)"
              fillRule="evenodd"
              style={{ pointerEvents: 'auto' }}
            />
          </svg>
          <div
            className="pointer-events-none fixed rounded-xl border-[3px] border-[#ff4d36] shadow-[0_0_0_4px_rgba(255,77,54,0.28)]"
            style={{
              top: holeY,
              left: holeX,
              width: holeW,
              height: holeH,
            }}
          />
        </>
      ) : null}

      {/* Floating / docked zero-overlap guide card */}
      <div
        ref={cardRef}
        style={cardStyle}
        data-testid="guided-tour-card"
        className="pointer-events-auto z-[90] flex flex-col overflow-hidden rounded-2xl border border-[#0f2342]/15 bg-white shadow-2xl"
      >
        {/* Top dark header bar */}
        <div
          className={`shrink-0 bg-[#06143d] text-white ${
            isCompactDock ? 'px-3 py-1.5' : 'px-3 py-2'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <Compass
                className="h-3.5 w-3.5 shrink-0 text-[#ff7b66]"
                aria-hidden="true"
              />
              <span className="truncate whitespace-nowrap text-[10.5px] font-extrabold tracking-wide text-[#ffb1a4] uppercase tabular-nums">
                {isCompactDock
                  ? isFullMode
                    ? `Todo · ${safeIndex + 1}/${steps.length}`
                    : `${safeIndex + 1}/${steps.length}`
                  : isFullMode
                  ? `Completo · ${current.badge}`
                  : current.badge}
              </span>
              {isCompactDock && (
                <select
                  aria-label="Cambiar sección del recorrido"
                  value={currentTourId}
                  onChange={(e) => {
                    setAutoPlay(false);
                    selectTour(e.target.value as TourId, false);
                  }}
                  className="ml-0.5 max-w-[108px] shrink-0 rounded-md border border-white/20 bg-white/10 px-1.5 py-0.5 text-[10.5px] font-bold text-white outline-none focus:border-[#ff7b66]"
                >
                  {roleCatalog.map((item) => (
                    <option
                      key={item.id}
                      value={item.id}
                      className="bg-[#06143d] text-white"
                    >
                      {item.shortLabel}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                data-testid="tour-voice-toggle"
                onClick={toggleVoiceDefault}
                aria-pressed={voiceEnabledDefault}
                aria-label={
                  voiceEnabledDefault
                    ? 'Silenciar voz por defecto'
                    : 'Activar voz de mujer por defecto'
                }
                title={
                  voiceEnabledDefault
                    ? `Voz activa por defecto${preferredFemaleVoice ? ` (${preferredFemaleVoice.name})` : ''} · Pulsa para silenciar`
                    : 'En silencio por defecto · Pulsa para activar voz de mujer'
                }
                className={`inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[10px] font-bold transition-colors ${
                  voiceEnabledDefault
                    ? 'bg-white/20 text-white hover:bg-white/30'
                    : 'bg-white/10 text-white/60 hover:bg-white/20 hover:text-white'
                }`}
              >
                {voiceEnabledDefault ? (
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {!isCompactDock && (
                  <span>{voiceEnabledDefault ? 'Voz' : 'Silencio'}</span>
                )}
              </button>
              <button
                type="button"
                data-testid="tour-play-btn"
                onClick={() => {
                  setAutoPlay((prev) => {
                    const next = !prev;
                    if (!next) {
                      stopSpeechRef.current();
                    }
                    return next;
                  });
                }}
                aria-pressed={autoPlay}
                aria-label={
                  autoPlay
                    ? 'Pausar reproducción y voz'
                    : 'Play: reproducir explicación paso a paso'
                }
                title={
                  autoPlay
                    ? 'Pausar recorrido'
                    : voiceEnabledDefault
                    ? 'Play: la voz te explica cada pantalla'
                    : 'Play: avanzar paso a paso en silencio'
                }
                className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[10.5px] font-extrabold transition-colors ${
                  autoPlay
                    ? 'bg-[#f59e0b] text-[#06143d] hover:bg-[#fbbf24]'
                    : 'bg-[#0b7a4b] text-white hover:bg-[#09623d]'
                }`}
              >
                {autoPlay ? (
                  <>
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    <span>Pausa</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" aria-hidden="true" />
                    <span>PLAY</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoPlay(false);
                  stopSpeechRef.current();
                  setMinimized(true);
                }}
                aria-label="Minimizar ayuda"
                title="Minimizar"
                className="flex h-6 w-6 items-center justify-center rounded-md text-white/75 hover:bg-white/10 hover:text-white"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Cerrar ayuda"
                title="Cerrar"
                className="flex h-6 w-6 items-center justify-center rounded-md text-white/75 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Role-ordered minirecorridos quick switcher (single compact row) */}
          {showExpandedBody && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1">
              {roleCatalog.map((item) => {
                const active = currentTourId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setAutoPlay(false);
                      selectTour(item.id, false);
                    }}
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-bold leading-none transition-colors ${
                      active
                        ? item.id === 'verificador' || item.id === 'crm'
                          ? 'bg-[#0b7a4b] text-white'
                          : 'bg-[#ff4d36] text-white'
                        : 'bg-white/10 text-white/80 hover:bg-white/20 hover:text-white'
                    }`}
                  >
                    {item.shortLabel}
                  </button>
                );
              })}
            </div>
          )}

          {/* Voice default status + Playback speed selector */}
          {showExpandedBody && (
            <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-white/10 pt-1">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="shrink-0 rounded bg-white/15 px-1.5 py-0.5 text-[9px] font-bold text-white/90 leading-none">
                  {TOUR_ROLE_LABELS[effectiveRole]}
                </span>
                <span className="truncate text-[9.5px] font-bold text-white/80">
                  {autoPlay
                    ? isSpeaking && voiceEnabledDefault
                      ? 'Explicando con voz...'
                      : 'Reproduciendo...'
                    : voiceEnabledDefault
                    ? 'Voz: ON'
                    : 'Voz: OFF'}
                </span>
              </div>
              <div
                role="group"
                aria-label="Velocidad de reproducción"
                className="flex shrink-0 items-center gap-1"
              >
                {TOUR_SPEED_OPTIONS.map((opt) => {
                  const selected = playbackSpeed === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      title={opt.title}
                      aria-pressed={selected}
                      onClick={() => setPlaybackSpeed(opt.id)}
                      className={`rounded px-1.5 py-0.5 text-[9.5px] font-extrabold leading-none tabular-nums transition-colors ${
                        selected
                          ? 'bg-[#fbbf24] text-[#06143d]'
                          : 'bg-white/10 text-white/80 hover:bg-white/20 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Auto-play progress bar */}
          {autoPlay && (
            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full bg-[#fbbf24] transition-all duration-75"
                style={{ width: `${autoPlayProgress}%` }}
              />
            </div>
          )}
        </div>

        {/* Scrollable body — always starts at title/summary so instructions are readable */}
        <div
          ref={bodyRef}
          className={`min-h-0 flex-1 overflow-y-auto ${
            isCompactDock ? 'space-y-1 px-3 py-1.5' : 'space-y-1.5 px-3 py-2'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <h3
              className={`font-display font-extrabold leading-snug text-[#06143d] ${
                isCompactDock ? 'text-sm' : 'text-[14.5px]'
              }`}
            >
              {current.title}
            </h3>
            {currentMultiCount > 0 && (
              <span className="shrink-0 rounded-md bg-[#ecfdf5] px-1.5 py-0.5 text-[10px] font-extrabold text-[#065f46] tabular-nums">
                {currentMultiCount} {currentMultiCount === 1 ? 'elegido' : 'elegidos'}
              </span>
            )}
          </div>

          <p
            className={`leading-snug text-[#334155] ${
              isCompactDock && !detailsExpanded ? 'text-[11.5px] line-clamp-2' : 'text-[11.5px]'
            }`}
          >
            {current.summary}
          </p>

          {showExpandedBody && (
            <div className="rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-2 py-1 text-[11px] font-semibold leading-snug text-[#1e3a8a]">
              {current.howTo}
            </div>
          )}

          {showExpandedBody && current.bullets.length > 0 && (
            <ul className="space-y-0.5">
              {current.bullets.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-start gap-1.5 text-[10.5px] font-medium leading-snug text-[#475569]"
                >
                  <CheckCircle2
                    className="mt-0.5 h-3 w-3 shrink-0 text-[#0b7a4b]"
                    aria-hidden="true"
                  />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          )}

          {targetMissing && (
            <p className="rounded-md border border-[#fde68a] bg-[#fffbeb] px-2 py-1 text-[10.5px] font-semibold text-[#92400e]">
              Este elemento aparece cuando un anuncio o vista cumple esa condición. Pulsa «Siguiente» para continuar.
            </p>
          )}

          {advanceNotice && (
            <div className="rounded-md border border-[#a7f3d0] bg-[#ecfdf5] px-2 py-1 text-[10.5px] font-extrabold text-[#065f46]">
              {advanceNotice}
            </div>
          )}

          {!advanceNotice && !targetMissing && showExpandedBody && current.advanceHint && (
            <p className="text-[10.5px] font-semibold text-[#0073b7]">
              {current.advanceHint}
            </p>
          )}
        </div>

        {/* Dedicated compact step mini-buttons bar (pinned above footer, never hides title/summary) */}
        {steps.length > 1 && (
          <div
            className={`shrink-0 border-t border-[#e2e8f0] bg-[#f8fafc]/80 px-3 ${
              isCompactDock && !detailsExpanded ? 'py-1' : 'py-1.5'
            }`}
          >
            {(!isCompactDock || detailsExpanded || hoveredStepIdx !== null) && (
              <p
                data-testid="tour-step-hover-legend"
                className={`mb-1 min-h-[15px] truncate rounded px-1.5 py-0.5 text-[9.5px] font-bold leading-tight transition-colors ${
                  hoveredStepIdx !== null && steps[hoveredStepIdx]
                    ? 'bg-[#eff6ff] text-[#1e3a8a]'
                    : 'text-[#64748b]'
                }`}
              >
                {hoveredStepIdx !== null && steps[hoveredStepIdx]
                  ? `Paso ${hoveredStepIdx + 1}: ${steps[hoveredStepIdx].title}`
                  : 'Pasa el cursor por un número para ver a dónde te lleva:'}
              </p>
            )}
            <div
              ref={stepStripRef}
              role="group"
              aria-label="Ir directamente a cualquier paso del recorrido"
              onMouseLeave={() => setHoveredStepIdx(null)}
              className={
                (isCompactDock && !detailsExpanded) ||
                (steps.length > 35 && viewport.height < 720)
                  ? 'flex flex-nowrap items-center gap-0.5 overflow-x-auto pb-0.5'
                  : 'flex flex-wrap items-center gap-0.5'
              }
            >
              {steps.map((s, idx) => {
                const isActive = idx === safeIndex;
                const isPast = idx < safeIndex;
                const legend = `Paso ${idx + 1}: ${s.title}`;
                return (
                  <button
                    key={s.id}
                    type="button"
                    data-tour-step-btn={idx}
                    data-testid={`tour-step-mini-${idx + 1}`}
                    title={legend}
                    aria-label={`Ir al ${legend}`}
                    aria-current={isActive ? 'step' : undefined}
                    onMouseEnter={() => setHoveredStepIdx(idx)}
                    onFocus={() => setHoveredStepIdx(idx)}
                    onBlur={() => setHoveredStepIdx((prev) => (prev === idx ? null : prev))}
                    onClick={() => goToIndex(idx)}
                    className={`inline-flex h-5 min-w-[21px] shrink-0 items-center justify-center rounded px-0.5 text-[9.5px] font-extrabold leading-none tabular-nums transition-colors ${
                      isActive
                        ? 'bg-[#ff4d36] text-white shadow-xs ring-1 ring-[#ff4d36]/40'
                        : isPast
                        ? 'bg-[#dbeafe] text-[#005a91] hover:bg-[#bfdbfe]'
                        : 'bg-white text-[#475569] ring-1 ring-[#cbd5e1]/60 hover:bg-[#e2e8f0] hover:text-[#06143d]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Pinned footer navigation — always visible on every screen size */}
        <div
          className={`shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] bg-white ${
            isCompactDock ? 'px-3 py-1.5' : 'px-3 py-2'
          }`}
        >
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleClose}
                className="text-[11px] font-semibold text-[#64748b] hover:text-[#0f2342]"
              >
                Salir
              </button>
              <span className="text-[10.5px] font-bold text-[#94a3b8] tabular-nums">
                {safeIndex + 1} / {steps.length}
              </span>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const targetIdx = parseTourStepJump(jumpInput, steps.length);
                  if (targetIdx !== null) {
                    goToIndex(targetIdx);
                    setJumpInput('');
                  }
                }}
                className="flex items-center gap-1"
              >
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  data-testid="tour-jump-input"
                  value={jumpInput}
                  onChange={(e) => setJumpInput(e.target.value.replace(/[^\d]/g, '').slice(0, 4))}
                  placeholder="#"
                  title={`Escribe un número del 1 al ${steps.length} y pulsa Enter`}
                  aria-label={`Ir al paso número (1 a ${steps.length})`}
                  className="h-6 w-9 rounded-md border border-[#cbd5e1] bg-white px-1 text-center text-[11px] font-bold text-[#06143d] tabular-nums outline-none focus:border-[#0073b7]"
                />
                <button
                  type="submit"
                  data-testid="tour-jump-btn"
                  aria-label="Ir al paso escrito"
                  className="h-6 rounded-md bg-[#0f2342] px-1.5 text-[10px] font-extrabold text-white transition-colors hover:bg-[#005a91]"
                >
                  Ir
                </button>
              </form>
              {isCompactDock && (
                <button
                  type="button"
                  onClick={() => setDetailsExpanded((prev) => !prev)}
                  className="rounded-md border border-[#cbd5e1] bg-[#f8fafc] px-2 py-0.5 text-[10.5px] font-bold text-[#005a91] hover:bg-[#eff6ff]"
                >
                  {detailsExpanded ? 'Compacto' : 'Más info'}
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {safeIndex > 0 && (
                <button
                  type="button"
                  onClick={() => goToIndex(safeIndex - 1)}
                  className={`inline-flex items-center gap-1 rounded-lg border border-[#cbd5e1] bg-white font-bold text-[#0f2342] hover:bg-[#f8fafc] ${
                    isCompactDock ? 'h-8 px-2.5 text-[11px]' : 'h-8 px-3 text-xs'
                  }`}
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Anterior</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => goToIndex(safeIndex + 1)}
                className={`inline-flex items-center gap-1 rounded-lg bg-[#ff4d36] font-extrabold text-white transition-colors hover:bg-[#e63e28] ${
                  isCompactDock ? 'h-8 px-3 text-[11px]' : 'h-8 px-3.5 text-xs'
                }`}
              >
                <span>
                  {isLastStep
                    ? nextTourLabel
                      ? `Ir a ${nextTourLabel}`
                      : 'Terminar'
                    : 'Siguiente'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
      </div>
    </div>
  );
}
