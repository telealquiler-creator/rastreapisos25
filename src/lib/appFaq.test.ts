import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_FAQ_CATEGORIES,
  APP_FAQ_ITEMS,
  filterAppFaqItems,
  formatAppFaqCopyText,
} from './appFaq.ts';

test('APP_FAQ_CATEGORIES covers all 8 core RastreaPisos blocks', () => {
  assert.equal(APP_FAQ_CATEGORIES.length, 8);
  const ids = APP_FAQ_CATEGORIES.map((c) => c.id);
  for (const required of [
    'filtros',
    'cuenta',
    'anuncio',
    'perfil-facturas-visitas',
    'tienda-contactar',
    'solvente-historia',
    'recursos',
    'listas',
  ]) {
    assert.ok(ids.includes(required as typeof ids[number]), `missing category ${required}`);
  }
});

test('APP_FAQ_ITEMS covers every section requested by the user with sequential numbers', () => {
  assert.equal(APP_FAQ_ITEMS.length, 33);
  APP_FAQ_ITEMS.forEach((item, idx) => {
    assert.equal(item.number, idx + 1);
    assert.ok(item.question.trim().length > 8);
    assert.ok(item.answer.trim().length > 20);
  });

  // Ensure every single personal list has its own dedicated FAQ
  const listViews = new Set(
    APP_FAQ_ITEMS.filter((i) => i.categoryId === 'listas').map((i) => i.relatedView)
  );
  for (const listView of [
    'favoritos',
    'contactados',
    'no-contesta',
    'descartados',
    'no-disponibles',
    'me-rechaza',
    'alquilados',
  ]) {
    assert.ok(listViews.has(listView as typeof listViews extends Set<infer T> ? T : never), `missing list FAQ for ${listView}`);
  }
});

test('filterAppFaqItems filters accurately by category and accent-insensitive keyword', () => {
  const filtros = filterAppFaqItems('filtros', '');
  assert.equal(filtros.length, 5);

  const byZone = filterAppFaqItems('todas', 'como es la zona');
  assert.ok(byZone.some((i) => i.id === 'app-faq-11'));

  const byTienda = filterAppFaqItems('tienda-contactar', 'carrito');
  assert.ok(byTienda.some((i) => i.id === 'app-faq-19'));
});

test('formatAppFaqCopyText outputs question, bullets and RastreaPisos source', () => {
  const copy = formatAppFaqCopyText(APP_FAQ_ITEMS[9]);
  assert.match(copy, /¿Qué puedo hacer dentro de cada tarjeta de anuncio\?/);
  assert.match(copy, /• Ver Descripción/);
  assert.match(copy, /RastreaPisos/);
});
