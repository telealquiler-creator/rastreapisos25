import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GUIDE_CATEGORIES,
  PROPERTY_GUIDES_CATALOG,
  buildPrintableCatalogGuideHtml,
  searchPropertyGuides,
} from './propertyGuidesCatalog';

test('catalog contains 11 property/operation categories with 5 distinct guides each (55 total)', () => {
  assert.equal(GUIDE_CATEGORIES.length, 11);
  assert.equal(PROPERTY_GUIDES_CATALOG.length, 55);

  const ids = new Set(PROPERTY_GUIDES_CATALOG.map((g) => g.id));
  const titles = new Set(PROPERTY_GUIDES_CATALOG.map((g) => g.title));
  assert.equal(ids.size, 55, 'Every guide must have a unique ID');
  assert.equal(titles.size, 55, 'Every guide must have a distinct adapted title');

  for (const cat of GUIDE_CATEGORIES) {
    const items = PROPERTY_GUIDES_CATALOG.filter((g) => g.categoryId === cat.id);
    assert.equal(items.length, 5, `Category ${cat.id} must have 5 guides`);
  }
});

test('searchPropertyGuides matches accent-insensitive keywords, synonyms, and operations accurately', () => {
  const rustic = searchPropertyGuides('compra chale rustico');
  assert.ok(rustic.length >= 5, 'Should find rustic chalet purchase guides');
  assert.ok(rustic.some((g) => g.categoryId === 'compra_chalet_rustico'));

  const garage = searchPropertyGuides('parking');
  assert.ok(garage.length >= 5);
  assert.ok(
    garage.slice(0, 5).every((g) => g.categoryId === 'garaje_parking'),
    'Top 5 results for parking should be the garaje_parking guides'
  );

  const land = searchPropertyGuides('solar');
  assert.ok(land.length >= 5);
  assert.ok(land.some((g) => g.categoryId === 'terreno_parcela'));

  const rooms = searchPropertyGuides('alquiler habitacion');
  assert.ok(rooms.length >= 5);
  assert.equal(rooms[0].categoryId, 'alquiler_habitacion');

  const sale = searchPropertyGuides('vender chalet', { operation: 'venta' });
  assert.ok(sale.length >= 1);
  assert.ok(sale.every((g) => g.operation === 'venta'));

  const html = buildPrintableCatalogGuideHtml(PROPERTY_GUIDES_CATALOG[0], {});
  assert.ok(html.includes(PROPERTY_GUIDES_CATALOG[0].title));
  assert.ok(html.includes('Regla de oro'));
});
