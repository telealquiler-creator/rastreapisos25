import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeSpanishSearch,
  parseLocalLupaCommand,
  type LupaAssistantContext,
} from './lupaAssistant';

const CTX: LupaAssistantContext = {
  provinces: ['Valencia', 'Madrid', 'Alicante'],
  cities: ['València', 'Torrent', 'Paterna'],
  neighborhoods: ['Benimaclet', 'La Bega Baixa', 'Ruzafa', 'Benicalap', 'El Carmen'],
  totalListings: 910,
  filteredCount: 910,
};

describe('lupaAssistant', () => {
  it('normalizes Spanish accents and punctuation', () => {
    assert.equal(normalizeSpanishSearch('¿Ático en València, hasta 1.100 €?'), 'atico en valencia hasta 1.100 €');
  });

  it('parses room + max price + neighborhood together', () => {
    const res = parseLocalLupaCommand('búscame habitaciones en Benimaclet por menos de 500 €', CTX);
    assert.equal(res.matched, true);
    assert.equal(res.actions.length, 1);
    const action = res.actions[0];
    assert.equal(action.type, 'apply_filters');
    if (action.type === 'apply_filters') {
      assert.deepEqual(action.propertyTypes, ['Habitación']);
      assert.deepEqual(action.patch.neighborhoods, ['Benimaclet']);
      assert.equal(action.patch.maxPrice, '500');
    }
  });

  it('parses dotted euro amounts and price ranges', () => {
    const res = parseLocalLupaCommand('pisos entre 900 y 1.200 €', CTX);
    assert.equal(res.matched, true);
    const action = res.actions[0];
    assert.equal(action.type, 'apply_filters');
    if (action.type === 'apply_filters') {
      assert.deepEqual(action.propertyTypes, ['Piso']);
      assert.equal(action.patch.minPrice, '900');
      assert.equal(action.patch.maxPrice, '1200');
    }
  });

  it('combines filter + sort in one request', () => {
    const res = parseLocalLupaCommand('anuncios verificados más baratos', CTX);
    assert.equal(res.matched, true);
    assert.equal(res.actions.length, 2);
    assert.equal(res.actions[0].type, 'apply_filters');
    assert.equal(res.actions[1].type, 'set_sort');
    if (res.actions[1].type === 'set_sort') {
      assert.equal(res.actions[1].sortBy, 'price-asc');
    }
  });

  it('supports reference and phone direct lookups', () => {
    const byRef = parseLocalLupaCommand('busca RP-0610', CTX);
    assert.equal(byRef.matched, true);
    assert.equal(byRef.actions[0].type, 'apply_filters');
    if (byRef.actions[0].type === 'apply_filters') {
      assert.equal(byRef.actions[0].patch.referenceQuery, 'RP-0610');
    }

    const byPhone = parseLocalLupaCommand('teléfono 637 333 482', CTX);
    assert.equal(byPhone.matched, true);
    if (byPhone.actions[0].type === 'apply_filters') {
      assert.equal(byPhone.actions[0].patch.phoneQuery, '637333482');
    }
  });

  it('opens the 5th guide on solvency questions and resets filters', () => {
    const guide = parseLocalLupaCommand('¿cuánto tengo que ganar para que me acepten?', CTX);
    assert.equal(guide.matched, true);
    assert.equal(guide.actions[0].type, 'open_guide');
    if (guide.actions[0].type === 'open_guide') {
      assert.equal(guide.actions[0].guideId, 'cuanto-ganar');
    }

    const reset = parseLocalLupaCommand('quita los filtros', CTX);
    assert.equal(reset.matched, true);
    assert.equal(reset.actions[0].type, 'reset_filters');
  });

  it('leaves open-ended conversational questions unmatched for server-side AI', () => {
    const res = parseLocalLupaCommand('¿Qué consejo me das si voy con mascota pequeña a una entrevista?', CTX);
    assert.equal(res.matched, false);
  });
});
