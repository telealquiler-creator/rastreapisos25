import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOG_BLOCKS,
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

test('contains 17 real estate blogs and guides across alquiler, portales, and compradores blocks', () => {
  assert.equal(BLOG_BLOCKS.length, 3);
  assert.equal(REAL_ESTATE_BLOGS.length, 17);
  assert.equal(filterRealEstateBlogs('', 'alquiler').length, 5);
  assert.equal(filterRealEstateBlogs('', 'portales').length, 4);
  assert.equal(filterRealEstateBlogs('', 'compradores').length, 8);

  for (const blog of REAL_ESTATE_BLOGS) {
    if (blog.url) {
      assert.ok(blog.url.startsWith('https://'), `Invalid URL for ${blog.name}`);
    } else {
      assert.ok(
        blog.checklist && blog.checklist.length >= 3,
        `Buyer guide ${blog.name} should include an actionable checklist`
      );
    }
  }

  for (const expectedId of [
    'fotocasa-life',
    'pisos-al-dia',
    'yaencontre-noticias',
    'habitaclia-blog',
    'compradores-viviendas',
    'compradores-garajes',
    'compradores-terrenos',
    'compradores-edificios',
    'compradores-hoteles',
    'compradores-casas',
    'compradores-casas-campo',
    'compradores-chalets',
  ]) {
    assert.ok(
      REAL_ESTATE_BLOGS.some((b) => b.id === expectedId),
      `Missing expected blog/guide ${expectedId}`
    );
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
