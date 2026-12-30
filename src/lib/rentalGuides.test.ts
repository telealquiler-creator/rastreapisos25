import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RENTAL_GUIDES,
  buildCombinedPrintableGuidesHtml,
  buildPrintableGuideHtml,
  calculateIncomeRequirement,
  getCombinedGuidesDownloadFilename,
  getGuideDownloadFilename,
  getGuideProgress,
  getRentalGuideById,
  getTailoredRentalGuide,
  getTailoredRentalGuides,
  toggleGuideCheck,
} from './rentalGuides';

test('exposes all 5 practical rental guides with unique IDs, sections, scripts, and checklists', () => {
  assert.equal(RENTAL_GUIDES.length, 5);
  const ids = new Set(RENTAL_GUIDES.map((g) => g.id));
  assert.equal(ids.size, 5);
  for (const guide of RENTAL_GUIDES) {
    assert.ok(guide.title.length > 10);
    assert.ok(guide.sections.length > 0);
    assert.ok(guide.scripts.length > 0);
    assert.ok(guide.checklist.length >= 4);
    assert.ok(!guide.buttonLabel.includes('INTERNTO'));
  }
});

test('getRentalGuideById returns the requested guide cleanly', () => {
  assert.equal(getRentalGuideById('anti-estafa').id, 'anti-estafa');
  assert.equal(getRentalGuideById('documentos').id, 'documentos');
  assert.equal(getRentalGuideById('encontrar-habitacion').id, 'encontrar-habitacion');
  assert.equal(getRentalGuideById('motivos-rechazo').id, 'motivos-rechazo');
  assert.equal(getRentalGuideById('cuanto-ganar').id, 'cuanto-ganar');
});

test('calculateIncomeRequirement computes 35% and 40% thresholds and status accurately', () => {
  assert.deepEqual(calculateIncomeRequirement(500, null), {
    rentMonthly: 500,
    strictMinNet: Math.ceil(500 / 0.35),
    flexibleMinNet: 1250,
    ratioPercent: null,
    status: 'none',
  });
  assert.equal(calculateIncomeRequirement(500, 1500).status, 'ideal');
  assert.equal(calculateIncomeRequirement(500, 1500).ratioPercent, 33);
  assert.equal(calculateIncomeRequirement(500, 1300).status, 'acceptable');
  assert.equal(calculateIncomeRequirement(500, 1100).status, 'tight');
  assert.equal(calculateIncomeRequirement(0, 1500).strictMinNet, 0);
});

test('toggleGuideCheck and getGuideProgress track completion accurately', () => {
  const guide = getRentalGuideById('documentos');
  const firstId = guide.checklist[0].id;
  const secondId = guide.checklist[1].id;

  let checks = {};
  assert.deepEqual(getGuideProgress(guide, checks), {
    completed: 0,
    total: guide.checklist.length,
    percent: 0,
  });

  checks = toggleGuideCheck(checks, firstId);
  checks = toggleGuideCheck(checks, secondId);
  const mid = getGuideProgress(guide, checks);
  assert.equal(mid.completed, 2);
  assert.equal(mid.percent, Math.round((2 / guide.checklist.length) * 100));

  checks = toggleGuideCheck(checks, firstId);
  assert.equal(getGuideProgress(guide, checks).completed, 1);
});

test('buildPrintableGuideHtml embeds RastreaPisos branding, watermark, logo, and escapes attributes', () => {
  const guide = getRentalGuideById('anti-estafa');
  assert.equal(getGuideDownloadFilename(guide), 'RastreaPisos-Guia-anti-estafa.html');
  const html = buildPrintableGuideHtml(
    guide,
    { [guide.checklist[0].id]: true },
    'data:image/png;base64,TESTLOGO"onclick="bad()'
  );
  assert.ok(html.includes('watermark-layer'));
  assert.ok(html.includes('RASTREAPISOS'));
  assert.ok(html.includes('Exclusivo Usuarios Premium · RastreaPisos'));
  assert.ok(html.includes(guide.title));
  assert.ok(html.includes('checked'));
  assert.ok(!html.includes('"onclick="bad()'));
  assert.ok(html.includes('&quot;onclick=&quot;bad()'));
});

test('buildCombinedPrintableGuidesHtml includes all 5 guides, table of contents, branding, and escapes logoSrc', () => {
  assert.equal(getCombinedGuidesDownloadFilename(), 'RastreaPisos-5-Guias-Premium.html');
  const html = buildCombinedPrintableGuidesHtml(
    { [RENTAL_GUIDES[0].checklist[0].id]: true },
    'data:image/png;base64,PACK"onerror="x()'
  );
  assert.ok(html.includes('watermark-layer'));
  assert.ok(html.includes('Pack completo: 5 guías prácticas de alquiler'));
  for (const guide of RENTAL_GUIDES) {
    assert.ok(html.includes(`id="guia-${guide.id}"`), `Missing chapter ${guide.id}`);
    assert.ok(html.includes(guide.title), `Missing title for ${guide.id}`);
  }
  assert.ok(!html.includes('"onerror="x()'));
  assert.ok(html.includes('&quot;onerror=&quot;x()'));
});

test('getTailoredRentalGuides adapts all 5 guides per property type (Habitación, Piso, Estudio, Ático)', () => {
  const cases = [
    { type: 'Habitación' as const, demoWord: 'esta habitación', buttonUpper: 'HABITACIÓN', slug: 'habitacion', rentRow: 'Habitación de 450 €/mes' },
    { type: 'Piso' as const, demoWord: 'este piso', buttonUpper: 'PISO', slug: 'piso', rentRow: 'Piso de 1.000 €/mes' },
    { type: 'Estudio' as const, demoWord: 'este estudio', buttonUpper: 'ESTUDIO', slug: 'estudio', rentRow: 'Estudio de 750 €/mes' },
    { type: 'Ático' as const, demoWord: 'este ático', buttonUpper: 'ÁTICO', slug: 'atico', rentRow: 'Ático de 1.200 €/mes' },
  ];

  for (const c of cases) {
    const guides = getTailoredRentalGuides(c.type);
    assert.equal(guides.length, 5);
    const cuantoGanar = getTailoredRentalGuide('cuanto-ganar', c.type);
    assert.ok(cuantoGanar.title.includes(c.demoWord), `${c.type}: title missing ${c.demoWord}`);
    assert.ok(cuantoGanar.buttonLabel.includes(c.buttonUpper), `${c.type}: buttonLabel missing ${c.buttonUpper}`);
    assert.ok(!cuantoGanar.title.toLowerCase().includes('inmueble'), `${c.type}: should replace inmueble`);
    assert.ok(
      cuantoGanar.sections[0].points.some((p) => p.title === c.rentRow),
      `${c.type}: missing rent row ${c.rentRow}`
    );

    const encontrar = getTailoredRentalGuide('encontrar-habitacion', c.type);
    assert.ok(encontrar.buttonLabel.includes(c.buttonUpper));
    if (c.type !== 'Habitación') {
      assert.ok(!encontrar.title.toLowerCase().includes('habitación'));
    }

    assert.equal(
      getGuideDownloadFilename(cuantoGanar, c.type),
      `RastreaPisos-Guia-cuanto-ganar-${c.slug}.html`
    );
    assert.equal(
      getCombinedGuidesDownloadFilename(c.type),
      `RastreaPisos-5-Guias-Premium-${c.slug}.html`
    );
    const packHtml = buildCombinedPrintableGuidesHtml({}, 'data:image/png;base64,ABC', c.type);
    assert.ok(packHtml.includes(cuantoGanar.title));
    assert.ok(packHtml.includes(`(${c.type})`) || packHtml.includes(`(${c.type.toLowerCase()})`) || packHtml.includes(`(${c.slug})`));
  }
});
