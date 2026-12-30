import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAPTACION_TEMPLATES,
  ICEBREAKER_TEMPLATES,
  buildTopRankedCaptacionPreviews,
  buildTopRankedIcebreakerPreviews,
  getCaptacionTemplatesForOperation,
} from './whatsappTemplates.ts';

test('buildTopRankedIcebreakerPreviews returns top 3 ranked messages personalized with user and owner names', () => {
  const previews = buildTopRankedIcebreakerPreviews({
    userDisplayName: 'Laura Gómez',
    ownerRawName: 'Carlos',
    neighborhood: 'Benimaclet',
    street: 'calle de Cuenca',
    city: 'València',
    price: 1350,
    limit: 3,
  });

  assert.equal(previews.length, 3);
  assert.equal(previews[0].rankLabel, 'TOP 1');
  assert.equal(previews[0].scoreLabel, '9,8/10');
  assert.match(previews[0].text, /Carlos/);
  assert.match(previews[0].text, /Laura/);
  assert.match(previews[0].text, /Benimaclet/);

  assert.equal(previews[1].rankLabel, 'TOP 2');
  assert.match(previews[1].text, /Carlos/);
  assert.match(previews[1].text, /Laura/);

  assert.equal(previews[2].rankLabel, 'TOP 3');
  assert.match(previews[2].text, /Carlos/);
  assert.match(previews[2].text, /Laura/);
});

test('buildTopRankedIcebreakerPreviews handles generic owner and missing user gracefully', () => {
  const previews = buildTopRankedIcebreakerPreviews({
    userDisplayName: '',
    ownerRawName: 'Particular',
    neighborhood: 'Ruzafa',
    city: 'València',
    price: 450,
    limit: 2,
  });

  assert.equal(previews.length, 2);
  assert.doesNotMatch(previews[0].text, /Particular/);
  assert.match(previews[0].text, /tu nombre/);
});

test('CAPTACION_TEMPLATES exposes all 5 required real estate acquisition templates', () => {
  assert.equal(CAPTACION_TEMPLATES.length, 5);
  const ids = CAPTACION_TEMPLATES.map((t) => t.id);
  assert.ok(ids.includes('captacion-alquiler-sin-costo'));
  assert.ok(ids.includes('captacion-venta-sin-costo'));
  assert.ok(ids.includes('captacion-alquiler-habitaciones'));
  assert.ok(ids.includes('captacion-alquiler-1-mensualidad'));
  assert.ok(ids.includes('captacion-venta-3-por-ciento'));

  const saleOrder = getCaptacionTemplatesForOperation('Venta');
  assert.equal(saleOrder[0].targetOperation, 'Venta');
  assert.equal(saleOrder[1].targetOperation, 'Venta');

  const rentPreviews = buildTopRankedCaptacionPreviews({
    userDisplayName: 'Pepe Ruiz',
    ownerRawName: 'María',
    neighborhood: 'Patraix',
    city: 'València',
    price: 1000,
    operation: 'Alquiler',
    limit: 5,
  });
  assert.equal(rentPreviews.length, 5);
  assert.match(rentPreviews[0].text, /sin ningún coste ni comisión para ti/i);
  assert.match(rentPreviews[1].text, /alquilar por habitaciones/i);
  assert.match(rentPreviews[1].text, /1 y 3 años/i);
  assert.match(rentPreviews[2].text, /una mensualidad de renta/i);
  assert.match(rentPreviews[2].text, /1\.000 €|1000 €/);

  const salePreview = buildTopRankedCaptacionPreviews({
    userDisplayName: 'Pepe Ruiz',
    ownerRawName: 'Luis',
    neighborhood: 'Turis',
    city: 'Turis',
    price: 200000,
    operation: 'Venta',
    limit: 2,
  });
  assert.match(salePreview[0].text, /0 € para ti/i);
  assert.match(salePreview[1].text, /3%/);
  assert.match(salePreview[1].text, /6\.000 €|6000 €/);
});

test('temporary room buyer templates render short and complete variants with dynamic months and income', () => {
  const shortTpl = ICEBREAKER_TEMPLATES.find((t) => t.id === 'temp-room-buyer-short');
  const fullTpl = ICEBREAKER_TEMPLATES.find((t) => t.id === 'temp-room-buyer-full');
  assert.ok(shortTpl, 'Expected short temp-room template');
  assert.ok(fullTpl, 'Expected full temp-room template');

  const shortMsg = shortTpl.build({
    firstName: 'Marta',
    ownerFirstName: 'Elena',
    neighborhood: 'Ruzafa',
    city: 'València',
    price: 480,
    stayMonths: '2 a 5',
    monthlyIncome: '1950',
  });
  assert.match(shortMsg, /Elena/);
  assert.match(shortMsg, /Marta/);
  assert.match(shortMsg, /2 a 5 meses/);
  assert.match(shortMsg, /1950 €\/mes/);
  assert.match(shortMsg, /piso en compra/i);

  const fullMsg = fullTpl.build({
    firstName: 'Marta',
    ownerFirstName: 'Elena',
    neighborhood: 'Ruzafa',
    city: 'València',
    price: 480,
    stayMonths: '1 a 6',
    monthlyIncome: '',
  });
  assert.match(fullMsg, /1 a 6 meses/);
  assert.match(fullMsg, /\[X\] €\/mes/);
  assert.match(fullMsg, /aseguradoras/i);
  assert.match(fullMsg, /inversión muy alta/i);
  assert.ok(fullMsg.length > shortMsg.length);
});

