import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FAQ_BLOCKS,
  FAQ_ITEMS,
  REAL_ESTATE_BLOGS,
  filterFaqItems,
  filterRealEstateBlogs,
  formatFaqCopyText,
} from './faqAndBlogs';

test('contains all 44 FAQs across the 3 blocks with sequential numbering', () => {
  assert.equal(FAQ_BLOCKS.length, 3);
  assert.equal(FAQ_ITEMS.length, 44);
  FAQ_ITEMS.forEach((item, index) => {
    assert.equal(item.number, index + 1);
  });
  assert.equal(filterFaqItems('vivienda-habitual', '').length, 20);
  assert.equal(filterFaqItems('habitacion', '').length, 11);
  assert.equal(filterFaqItems('compra', '').length, 13);
});

test('contains all 5 real estate blogs with valid https URLs', () => {
  assert.equal(REAL_ESTATE_BLOGS.length, 5);
  for (const blog of REAL_ESTATE_BLOGS) {
    assert.ok(blog.url.startsWith('https://'), `Invalid URL for ${blog.name}`);
  }
});

test('filters FAQs case- and accent-insensitively across blocks and keywords', () => {
  const tasacion = filterFaqItems('todos', 'tasacion');
  assert.ok(tasacion.some((i) => i.number === 38));

  const habitacionOnly = filterFaqItems('habitacion', 'empadronar');
  assert.equal(habitacionOnly.length, 1);
  assert.equal(habitacionOnly[0].number, 25);

  const compraArras = filterFaqItems('compra', 'arras hipoteca');
  assert.ok(compraArras.some((i) => i.number === 37));
  assert.ok(compraArras.every((i) => i.blockId === 'compra'));
});

test('filters real estate blogs and formats FAQ copy text', () => {
  const suministros = filterRealEstateBlogs('suministros');
  assert.ok(suministros.some((b) => b.id === 'idealista-news'));
  assert.ok(suministros.some((b) => b.id === 'alquiler-seguro'));

  const copied = formatFaqCopyText(FAQ_ITEMS[42]); // #43 orderedSteps
  assert.ok(copied.includes('43. ¿Qué trámites'));
  assert.ok(copied.includes('1. Liquidar el ITP'));
  assert.ok(copied.includes('5. Comprobar que se ha actualizado el Catastro'));
});
