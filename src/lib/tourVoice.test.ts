import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTourNarrationText,
  estimateNarrationDurationMs,
  loadTourVoiceDefault,
  parseTourStepJump,
  pickPreferredFemaleSpanishVoice,
  saveTourVoiceDefault,
  speedToSpeechRate,
  TOUR_VOICE_STORAGE_KEY,
} from './tourVoice';

test('pickPreferredFemaleSpanishVoice prefers Spanish female voices over male and foreign voices', () => {
  const voices = [
    { name: 'Alex', lang: 'en-US' },
    { name: 'Microsoft Pablo - Spanish (Spain)', lang: 'es-ES' },
    { name: 'Microsoft Elvira Online (Natural) - Spanish (Spain)', lang: 'es-ES' },
    { name: 'Jorge', lang: 'es-MX' },
  ];
  const picked = pickPreferredFemaleSpanishVoice(voices, 'es-ES');
  assert.equal(
    picked?.name,
    'Microsoft Elvira Online (Natural) - Spanish (Spain)'
  );
});

test('pickPreferredFemaleSpanishVoice handles es-MX female fallback and avoids matching male inside female', () => {
  const voices = [
    { name: 'Spanish Male Voice', lang: 'es-ES' },
    { name: 'Paulina', lang: 'es-MX' },
    { name: 'English Female Voice', lang: 'en-GB' },
  ];
  const picked = pickPreferredFemaleSpanishVoice(voices, 'es-ES');
  assert.equal(picked?.name, 'Paulina');

  assert.equal(pickPreferredFemaleSpanishVoice([]), null);
});

test('pickPreferredFemaleSpanishVoice matches active translated language when provided', () => {
  const voices = [
    { name: 'Microsoft Elvira', lang: 'es-ES' },
    { name: 'Samantha', lang: 'en-US' },
  ];
  const picked = pickPreferredFemaleSpanishVoice(voices, 'en-US');
  assert.equal(picked?.name, 'Samantha');
});

test('buildTourNarrationText cleans symbols, units, and currencies into natural spoken Spanish', () => {
  const text = buildTourNarrationText({
    title: 'Check: Ya he contactado → Fondo NEGRO',
    summary: 'Solo 0,99 € / mes y 65 m².',
    howTo: 'Pulsa «Ver ofertas» para ahorrar un 23 %',
    bullets: ['Referencia ej.: RP-0001'],
  });

  assert.match(text, /Fondo NEGRO\./);
  assert.match(text, /0,99 euros al mes/);
  assert.match(text, /65 metros cuadrados/);
  assert.match(text, /23 por ciento/);
  assert.doesNotMatch(text, /→|«|»|€|m²/);
});

test('speedToSpeechRate and estimateNarrationDurationMs scale properly', () => {
  assert.ok(speedToSpeechRate('slow') < speedToSpeechRate('normal'));
  assert.ok(speedToSpeechRate('normal') < speedToSpeechRate('fast'));

  const sample = 'Hola, esta pantalla te explica el precio y los detalles del anuncio.';
  const slow = estimateNarrationDurationMs(sample, 'slow');
  const normal = estimateNarrationDurationMs(sample, 'normal');
  const fast = estimateNarrationDurationMs(sample, 'fast');
  assert.ok(slow > normal && normal > fast);
  assert.ok(normal >= 3000 && normal <= 28000);
});

test('loadTourVoiceDefault returns false by default and respects explicit opt-in', () => {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    },
  };
  try {
    assert.equal(loadTourVoiceDefault(), false);
    saveTourVoiceDefault(true);
    assert.equal(store.get(TOUR_VOICE_STORAGE_KEY), '1');
    assert.equal(loadTourVoiceDefault(), true);
    saveTourVoiceDefault(false);
    assert.equal(store.get(TOUR_VOICE_STORAGE_KEY), '0');
    assert.equal(loadTourVoiceDefault(), false);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('parseTourStepJump parses 1-based step numbers cleanly and rejects invalid input', () => {
  assert.equal(parseTourStepJump('1', 22), 0);
  assert.equal(parseTourStepJump('5', 22), 4);
  assert.equal(parseTourStepJump(' 22 ', 22), 21);
  assert.equal(parseTourStepJump('99', 22), 21);
  assert.equal(parseTourStepJump('0', 22), null);
  assert.equal(parseTourStepJump('-3', 22), null);
  assert.equal(parseTourStepJump('abc', 22), null);
  assert.equal(parseTourStepJump('', 22), null);
  assert.equal(parseTourStepJump('5', 0), null);
});
