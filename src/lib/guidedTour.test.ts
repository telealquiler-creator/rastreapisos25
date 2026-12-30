import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FULL_TOUR_ORDER,
  computeSafeScrollDelta,
  computeStepDurationMs,
  computeTourCardLayout,
  extractTourFilterId,
  formatTourPrice,
  getFullTourOrderForRole,
  getFullTourSteps,
  getGuidedTourStepsForId,
  getTourCatalogForRole,
  getTourStateStorageKey,
  getTourStorageKey,
  hasSpotlightRectChanged,
  parseSavedTourState,
  resolveContextualTourId,
  resolveTourRole,
} from './guidedTour';

test('getTourStorageKey scopes keys cleanly per user', () => {
  assert.equal(getTourStorageKey('abc123'), 'rastreapisos_tour_seen_v2:abc123');
  assert.equal(getTourStorageKey('  '), 'rastreapisos_tour_seen_v2:guest');
});

test('saved tour state key and parser handle valid, tourId, negative, and corrupt values', () => {
  assert.equal(
    getTourStateStorageKey('user42'),
    'rastreapisos_tour_state_v1:user42'
  );
  assert.deepEqual(
    parseSavedTourState(JSON.stringify({ tourId: 'pago', stepIndex: 2, minimized: true })),
    { tourId: 'pago', stepIndex: 2, minimized: true }
  );
  assert.deepEqual(
    parseSavedTourState(JSON.stringify({ tourId: 'crm', stepIndex: 0, minimized: false })),
    { tourId: 'crm', stepIndex: 0, minimized: false }
  );
  assert.deepEqual(
    parseSavedTourState(JSON.stringify({ stepIndex: -4.7, minimized: false })),
    { tourId: undefined, stepIndex: 0, minimized: false }
  );
  assert.equal(parseSavedTourState('not-json'), null);
  assert.equal(parseSavedTourState('{"stepIndex":1}'), null);
  assert.equal(parseSavedTourState(null), null);
});

test('resolveContextualTourId picks the exact minirecorrido for views and overlays', () => {
  assert.equal(resolveContextualTourId('buscar'), 'filtros');
  assert.equal(resolveContextualTourId('buscar', { cartDrawerOpen: true }), 'carrito');
  assert.equal(
    resolveContextualTourId('tienda', { cartDrawerOpen: true, checkoutModalOpen: true }),
    'pago'
  );
  assert.equal(resolveContextualTourId('tienda'), 'tienda');
  assert.equal(resolveContextualTourId('visitas'), 'agenda');
  assert.equal(resolveContextualTourId('perfil'), 'cuenta');
  assert.equal(resolveContextualTourId('facturas'), 'cuenta');
  assert.equal(resolveContextualTourId('favoritos'), 'cuenta');
  assert.equal(resolveContextualTourId('contactar'), 'cuenta');
  assert.equal(resolveContextualTourId('verificador'), 'verificador');
  assert.equal(resolveContextualTourId('crm'), 'crm');
});

test('resolveTourRole and role-based orders differentiate guest, freemium, premium, verifier, partner, and admin', () => {
  assert.equal(resolveTourRole({ isAuthenticated: false }), 'guest');
  assert.equal(resolveTourRole({ isAuthenticated: true, isEffectiveAdmin: true, role: 'central' }), 'admin');
  assert.equal(resolveTourRole({ isAuthenticated: true, role: 'verificador' }), 'verificador');
  assert.equal(resolveTourRole({ isAuthenticated: true, role: 'distribuidor' }), 'distribuidor');
  assert.equal(resolveTourRole({ isAuthenticated: true, role: 'afiliado' }), 'afiliado');
  assert.equal(resolveTourRole({ isAuthenticated: true, role: 'cliente', isFreemiumRestricted: true }), 'freemium');
  assert.equal(resolveTourRole({ isAuthenticated: true, role: 'cliente', plan: 'premium' }), 'premium');

  assert.deepEqual(getFullTourOrderForRole('freemium'), [
    'filtros',
    'anuncio',
    'agenda',
    'tienda',
    'carrito',
    'pago',
    'cuenta',
  ]);
  assert.deepEqual(getFullTourOrderForRole('verificador'), [
    'filtros',
    'anuncio',
    'verificador',
    'agenda',
    'cuenta',
  ]);
  assert.deepEqual(getFullTourOrderForRole('distribuidor'), [
    'filtros',
    'anuncio',
    'agenda',
    'crm',
    'cuenta',
  ]);
  assert.deepEqual(getFullTourOrderForRole('admin'), [
    'filtros',
    'anuncio',
    'agenda',
    'tienda',
    'carrito',
    'pago',
    'cuenta',
    'verificador',
    'crm',
  ]);

  const partnerCatalog = getTourCatalogForRole('verificador');
  assert.match(
    partnerCatalog.find((t) => t.id === 'cuenta')?.description || '',
    /cobros/i
  );
});

test('full client tour includes Referencia, Informe, Pago, Mi cuenta sections, and dynamic prices without credits leak', () => {
  assert.deepEqual(FULL_TOUR_ORDER, [
    'filtros',
    'anuncio',
    'agenda',
    'tienda',
    'carrito',
    'pago',
    'cuenta',
  ]);

  assert.equal(formatTourPrice(0.99), '0,99 €');
  assert.equal(formatTourPrice(7), '7 €');

  const freemiumAnuncio = getGuidedTourStepsForId('anuncio', {
    plan: 'freemium',
    role: 'freemium',
    creditsEnabled: false,
    prices: { singleListing: 1.49, access1d: 4, access7d: 8 },
  });
  assert.ok(freemiumAnuncio.some((s) => s.id === 'anuncio-referencia'));
  assert.ok(freemiumAnuncio.some((s) => s.id === 'anuncio-informe'));
  const buyStep = freemiumAnuncio.find((s) => s.id === 'anuncio-desbloqueo');
  assert.ok(buyStep, 'Freemium tour should include the sales unlock step');
  assert.match(buyStep.title, /1,49 €/);
  assert.match(buyStep.howTo, /4 €/);
  assert.match(buyStep.howTo, /8 €/);

  const premiumAnuncio = getGuidedTourStepsForId('anuncio', {
    plan: 'premium',
    role: 'premium',
    creditsEnabled: false,
  });
  assert.ok(!premiumAnuncio.some((s) => s.id === 'anuncio-desbloqueo'));

  const guideStepIds = [
    'anuncio-guia-anti-estafa',
    'anuncio-guia-documentos',
    'anuncio-guia-encontrar-habitacion',
    'anuncio-guia-motivos-rechazo',
    'anuncio-guia-cuanto-ganar',
  ];
  for (const id of guideStepIds) {
    assert.ok(premiumAnuncio.some((s) => s.id === id), `Premium should see ${id}`);
  }
  const adminAnuncio = getGuidedTourStepsForId('anuncio', {
    plan: 'premium',
    role: 'admin',
    creditsEnabled: false,
  });
  for (const id of guideStepIds) {
    assert.ok(adminAnuncio.some((s) => s.id === id), `Admin should see ${id}`);
  }
  for (const nonPremiumRole of ['guest', 'freemium', 'verificador', 'distribuidor', 'afiliado'] as const) {
    const roleAnuncio = getGuidedTourStepsForId('anuncio', {
      plan: 'freemium',
      role: nonPremiumRole,
      creditsEnabled: false,
    });
    for (const id of guideStepIds) {
      assert.ok(!roleAnuncio.some((s) => s.id === id), `${nonPremiumRole} must not see ${id}`);
    }
  }

  const cuentaClient = getGuidedTourStepsForId('cuenta', {
    plan: 'premium',
    role: 'premium',
    isAuthenticated: true,
    creditsEnabled: false,
  });
  assert.deepEqual(
    cuentaClient.map((s) => s.ensureView),
    ['buscar', 'perfil', 'facturas', 'favoritos', 'contactar']
  );

  const cuentaPartner = getGuidedTourStepsForId('cuenta', {
    plan: 'premium',
    role: 'verificador',
    isAuthenticated: true,
    creditsEnabled: false,
  });
  assert.match(
    cuentaPartner.find((s) => s.id === 'cuenta-facturas')?.title || '',
    /Cobros/
  );

  const fullClient = getFullTourSteps({
    plan: 'freemium',
    role: 'freemium',
    creditsEnabled: false,
    isAuthenticated: true,
  });
  for (const step of fullClient) {
    const allText = [step.badge, step.title, step.summary, step.howTo, ...step.bullets].join(' ');
    assert.doesNotMatch(allText, /cr[eé]dito|bono/i);
  }

  // Admin CRM step mentions the credits toggle only for admin
  const adminCrm = getGuidedTourStepsForId('crm', {
    plan: 'premium',
    role: 'admin',
    canAccessCrm: true,
    creditsEnabled: false,
  });
  assert.ok(adminCrm.some((s) => s.id === 'crm-ajustes-creditos'));
});

test('credits copy appears in tienda only when creditsEnabled is explicitly true', () => {
  const withCredits = getGuidedTourStepsForId('tienda', {
    plan: 'freemium',
    creditsEnabled: true,
    unlockCredits: 5,
  });
  assert.match(withCredits.map((s) => s.summary).join(' '), /bono|cr[eé]dito/i);
});

test('computeStepDurationMs scales durations across slow, normal, and fast safely', () => {
  const slow = computeStepDurationMs(4000, 'slow');
  const normal = computeStepDurationMs(4000, 'normal');
  const fast = computeStepDurationMs(4000, 'fast');
  assert.ok(slow > normal && normal > fast);
  assert.equal(normal, 4000);
  assert.equal(slow, 6600);
  assert.equal(fast, 2500);
  assert.equal(computeStepDurationMs(NaN, 'normal'), 3800);
  assert.equal(computeStepDurationMs(-500, 'normal'), 3800);
  assert.equal(computeStepDurationMs(100, 'normal'), 1200);
  assert.equal(computeStepDurationMs(99999, 'normal'), 12000);
});

test('extractTourFilterId returns collapsible filter dropdown/accordion IDs only', () => {
  assert.equal(extractTourFilterId('[data-tour="filter-operation"]'), 'filter-operation');
  assert.equal(extractTourFilterId('[data-tour="filter-property-type"]'), 'filter-property-type');
  assert.equal(extractTourFilterId('[data-tour="filter-province"]'), 'filter-province');
  assert.equal(extractTourFilterId('[data-tour="filter-city"]'), 'filter-city');
  assert.equal(extractTourFilterId('[data-tour="filter-neighborhood"]'), 'filter-neighborhood');
  assert.equal(extractTourFilterId('[data-tour="filter-price"]'), 'filter-price');
  assert.equal(extractTourFilterId('[data-tour="filter-date"]'), 'filter-date');
  assert.equal(extractTourFilterId('[data-tour="filter-hide-contacted"]'), null);
  assert.equal(extractTourFilterId('[data-tour="filter-only-verified"]'), null);
  assert.equal(extractTourFilterId('[data-tour="filter-owner-repeat"]'), null);
  assert.equal(extractTourFilterId('[data-tour="filter-direct-phone"]'), null);
  assert.equal(extractTourFilterId('[data-tour="filter-direct-ref"]'), null);
  assert.equal(extractTourFilterId('[data-tour="filters-hide-status"]'), null);
  assert.equal(extractTourFilterId('[data-tour="filters-action-bar"]'), null);
  assert.equal(extractTourFilterId('[data-tour="listing-card"]'), null);
  assert.equal(extractTourFilterId(undefined), null);
});

test('exhaustive step-by-step coverage for filtros, anuncio, and tienda', () => {
  const filtros = getGuidedTourStepsForId('filtros', {
    plan: 'freemium',
    role: 'freemium',
    creditsEnabled: false,
  });
  assert.ok(filtros.length >= 22);
  for (const id of [
    'filtros-ocultar-contactados',
    'filtros-ocultar-no-contesta',
    'filtros-ocultar-descartados',
    'filtros-ocultar-no-disponible',
    'filtros-ocultar-me-rechaza',
    'filtros-solo-favoritos',
    'filtros-solo-verificados',
    'filtros-solo-whatsapp',
    'filtros-propietario-responde',
    'filtros-telefonos-repetidos',
    'filtros-busqueda-telefono',
    'filtros-busqueda-referencia',
    'filtros-boton-aplicar',
    'filtros-boton-ocultar',
    'filtros-boton-limpiar',
  ]) {
    assert.ok(filtros.some((s) => s.id === id), `Missing filtros step ${id}`);
  }

  const anuncio = getGuidedTourStepsForId('anuncio', {
    plan: 'freemium',
    role: 'freemium',
    creditsEnabled: false,
  });
  assert.ok(anuncio.length >= 30);
  const byId = (id: string) => anuncio.find((s) => s.id === id);
  assert.match(byId('anuncio-check-contactado')?.title || '', /NEGRO/);
  assert.match(byId('anuncio-check-no-contesta')?.title || '', /AMARILLO/);
  assert.match(byId('anuncio-check-descartar')?.title || '', /GRIS OSCURO/);
  assert.match(byId('anuncio-check-no-disponible')?.title || '', /MORADO/);
  assert.match(byId('anuncio-check-me-rechaza')?.title || '', /ROJO/);
  assert.match(byId('anuncio-check-alquilado')?.howTo || '', /oculta autom[aá]ticamente/i);
  assert.match(byId('anuncio-fotos')?.summary || '', /orientativa/i);
  assert.match(byId('anuncio-cuadrado-mensajes')?.summary || '', /NO tienes ningún mensaje enviado/i);
  assert.match(byId('anuncio-desbloqueo')?.summary || '', /más a cuenta/i);
  const offersStep = byId('anuncio-ofertas-desplegable');
  assert.ok(offersStep);
  assert.equal(offersStep.autoExpandOffers, true);

  const premiumAnuncio = getGuidedTourStepsForId('anuncio', {
    plan: 'premium',
    role: 'premium',
    creditsEnabled: false,
  });
  assert.ok(!premiumAnuncio.some((s) => s.id === 'anuncio-ofertas-desplegable'));

  const tiendaNoCredits = getGuidedTourStepsForId('tienda', {
    plan: 'freemium',
    role: 'freemium',
    creditsEnabled: false,
  });
  assert.ok(!tiendaNoCredits.some((s) => s.id === 'tienda-pack-5'));
  assert.ok(!tiendaNoCredits.some((s) => s.id === 'tienda-pack-15'));
  for (const id of [
    'tienda-pase-1d',
    'tienda-pase-7d',
    'tienda-pase-15d',
    'tienda-pase-30d',
    'tienda-pase-60d',
    'tienda-visitas-concierge',
    'tienda-visita-cita',
    'tienda-individuales',
    'tienda-diferido',
    'tienda-seguridad',
    'tienda-ver-carrito',
  ]) {
    assert.ok(tiendaNoCredits.some((s) => s.id === id), `Missing tienda step ${id}`);
  }

  const tiendaWithCredits = getGuidedTourStepsForId('tienda', {
    plan: 'freemium',
    role: 'freemium',
    creditsEnabled: true,
  });
  assert.ok(tiendaWithCredits.some((s) => s.id === 'tienda-pack-5'));
  assert.ok(tiendaWithCredits.some((s) => s.id === 'tienda-pack-15'));
});

test('pago guide hides 4242 test card when stripeMode is live or test, and anuncio highlights free welcome contact', () => {
  const pagoLive = getGuidedTourStepsForId('pago', {
    plan: 'freemium',
    role: 'freemium',
    stripeMode: 'live',
  });
  const liveText = pagoLive
    .map((s) => [s.title, s.summary, s.howTo, ...s.bullets].join(' '))
    .join(' ');
  assert.doesNotMatch(liveText, /4242|modo prueba/i);
  assert.match(liveText, /checkout\.stripe\.com|Abrir pasarela segura de Stripe/i);

  const pagoUnconfigured = getGuidedTourStepsForId('pago', {
    plan: 'freemium',
    role: 'freemium',
    stripeMode: 'unconfigured',
  });
  assert.match(
    pagoUnconfigured.map((s) => s.summary).join(' '),
    /4242/
  );

  const freemiumWelcome = getGuidedTourStepsForId('anuncio', {
    plan: 'freemium',
    role: 'freemium',
    freeWelcomeAvailable: true,
    creditsEnabled: false,
  });
  const welcomeStep = freemiumWelcome.find((s) => s.id === 'anuncio-desbloqueo');
  assert.ok(welcomeStep);
  assert.match(welcomeStep.title, /GRATIS/i);
  assert.match(welcomeStep.summary, /primer contacto GRATIS/i);
});

test('hasSpotlightRectChanged ignores sub-pixel jitter and detects real changes', () => {
  assert.equal(hasSpotlightRectChanged(null, null), false);
  assert.equal(
    hasSpotlightRectChanged(null, { top: 10, left: 20, width: 100, height: 40 }),
    true
  );
  assert.equal(
    hasSpotlightRectChanged({ top: 10, left: 20, width: 100, height: 40 }, null),
    true
  );
  assert.equal(
    hasSpotlightRectChanged(
      { top: 10.2, left: 20.4, width: 100.1, height: 40.3 },
      { top: 10.4, left: 19.7, width: 99.8, height: 40.1 }
    ),
    false
  );
  assert.equal(
    hasSpotlightRectChanged(
      { top: 10, left: 20, width: 100, height: 40 },
      { top: 12, left: 20, width: 100, height: 40 }
    ),
    true
  );
});

test('computeTourCardLayout places card with zero overlap on desktop, tablet, and mobile', () => {
  // Desktop 1440x900 viewing a wide listing card (left sidebar gutter is 336px)
  const desktopListing = computeTourCardLayout({
    viewportWidth: 1440,
    viewportHeight: 900,
    headerBottom: 112,
    targetRect: { top: 200, left: 344, width: 1052, height: 520 },
    preferPlacement: 'bottom-bar',
    cardHeight: 360,
  });
  assert.equal(desktopListing.placement, 'left');
  assert.equal(desktopListing.isCompactDock, false);
  assert.ok((desktopListing.left ?? 0) + desktopListing.width <= 344);

  // Desktop 1440x900 viewing a left filter control
  const desktopFilter = computeTourCardLayout({
    viewportWidth: 1440,
    viewportHeight: 900,
    headerBottom: 112,
    targetRect: { top: 180, left: 24, width: 280, height: 64 },
    preferPlacement: 'right',
    cardHeight: 340,
  });
  assert.equal(desktopFilter.placement, 'right');
  assert.equal(desktopFilter.isCompactDock, false);
  assert.ok((desktopFilter.left ?? 0) >= 24 + 280);

  // Desktop 1100x700 where sidebar is hidden and listing spans full width -> compact dock
  const desktopWideFull = computeTourCardLayout({
    viewportWidth: 1100,
    viewportHeight: 700,
    headerBottom: 110,
    targetRect: { top: 140, left: 20, width: 1060, height: 460 },
    preferPlacement: 'bottom-bar',
  });
  assert.equal(desktopWideFull.isCompactDock, true);
  assert.ok(desktopWideFull.maxHeight <= 215);

  // Tablet 768x1024 with target in upper half -> compact bottom dock
  const tabletUpper = computeTourCardLayout({
    viewportWidth: 768,
    viewportHeight: 1024,
    headerBottom: 104,
    targetRect: { top: 160, left: 16, width: 736, height: 320 },
  });
  assert.equal(tabletUpper.isCompactDock, true);
  assert.equal(tabletUpper.placement, 'bottom');
  assert.ok(tabletUpper.maxHeight <= 240);

  // Mobile 390x844 with target in lower half -> flips to compact top dock
  const mobileLower = computeTourCardLayout({
    viewportWidth: 390,
    viewportHeight: 844,
    headerBottom: 88,
    targetRect: { top: 520, left: 12, width: 366, height: 220 },
  });
  assert.equal(mobileLower.isCompactDock, true);
  assert.equal(mobileLower.placement, 'top');
  assert.ok(mobileLower.width <= 390 - 16);
  assert.ok(mobileLower.maxHeight <= 250);

  // Missing target / full-page target -> safe compact bottom dock
  const missingTarget = computeTourCardLayout({
    viewportWidth: 1440,
    viewportHeight: 900,
    headerBottom: 112,
    targetRect: null,
  });
  assert.equal(missingTarget.isCompactDock, true);
  assert.equal(missingTarget.placement, 'bottom');
});

test('computeSafeScrollDelta keeps targets inside the unobstructed band', () => {
  // Already visible between header (112) and bottom tour dock (200 reserved)
  assert.equal(
    computeSafeScrollDelta({
      targetTop: 180,
      targetHeight: 200,
      viewportHeight: 900,
      headerBottom: 112,
      reservedTop: 0,
      reservedBottom: 200,
    }),
    0
  );

  // Covered by bottom tour dock -> scrolls downward (positive delta)
  const down = computeSafeScrollDelta({
    targetTop: 620,
    targetHeight: 160,
    viewportHeight: 900,
    headerBottom: 112,
    reservedTop: 0,
    reservedBottom: 220,
  });
  assert.ok(down > 0);

  // Covered by sticky header + top tour dock -> scrolls upward (negative delta)
  const up = computeSafeScrollDelta({
    targetTop: 100,
    targetHeight: 120,
    viewportHeight: 900,
    headerBottom: 112,
    reservedTop: 200,
    reservedBottom: 0,
  });
  assert.ok(up < 0);
});
