import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NON_RESIDENTIAL_PROPERTY_FILTER_OPTIONS,
  OPERATION_TYPE_FILTER_OPTIONS,
  PROPERTY_TYPE_FILTER_OPTIONS,
  RESIDENTIAL_PROPERTY_FILTER_OPTIONS,
  calculateAveragePrice,
  calculateCategoryPriceStats,
  formatListingPrice,
  formatRastreaReference,
  getListingOperationLabel,
  getListingSubTypeLabel,
  getOwnerDisplayName,
  getPriceTone,
  isResidentialPropertySubType,
  isSaleListing,
  matchesPropertyTypeFilter,
  matchesReferenceQuery,
  normalizeHideStatusFilters,
  normalizeSafeListingUrl,
  shouldShowListingByStatus,
  togglePropertyTypeSelection,
} from './listingFilters';

const DEFAULT_STATUS_FILTERS = {
  onlyFavorites: false,
  hideContacted: false,
  hideDiscarded: false,
  hideUnavailable: false,
};

test('defaults all hide-status filters and onlyFavorites to false', () => {
  assert.deepEqual(normalizeHideStatusFilters({}), DEFAULT_STATUS_FILTERS);
  assert.deepEqual(normalizeHideStatusFilters({ showContacted: 'no' }), {
    ...DEFAULT_STATUS_FILTERS,
    hideContacted: true,
  });
});

test('migrates legacy showContacted=yes to hideContacted=false while keeping others unchecked', () => {
  assert.deepEqual(normalizeHideStatusFilters({ showContacted: 'yes' }), {
    onlyFavorites: false,
    hideContacted: false,
    hideDiscarded: false,
    hideUnavailable: false,
  });
});

test('preserves explicit boolean preferences including onlyFavorites', () => {
  assert.deepEqual(
    normalizeHideStatusFilters({
      onlyFavorites: true,
      hideContacted: false,
      hideDiscarded: false,
      hideUnavailable: true,
    }),
    {
      onlyFavorites: true,
      hideContacted: false,
      hideDiscarded: false,
      hideUnavailable: true,
    }
  );
});

test('shouldShowListingByStatus hides each category when its checkbox is checked except WhatsApp-messaged listings', () => {
  assert.equal(
    shouldShowListingByStatus(
      { isFavorite: false, isContacted: true, isDiscarded: false, isUnavailable: false, isRented: false },
      { ...DEFAULT_STATUS_FILTERS, hideContacted: true }
    ),
    false
  );
  assert.equal(
    shouldShowListingByStatus(
      { isFavorite: false, isContacted: true, hasWhatsAppMessage: true, isDiscarded: false, isUnavailable: false, isRented: false },
      { ...DEFAULT_STATUS_FILTERS, hideContacted: true }
    ),
    true
  );
  assert.equal(
    shouldShowListingByStatus(
      { isFavorite: false, isContacted: false, isDiscarded: true, isUnavailable: false, isRented: false },
      { ...DEFAULT_STATUS_FILTERS, hideDiscarded: true }
    ),
    false
  );
  assert.equal(
    shouldShowListingByStatus(
      { isFavorite: false, isContacted: false, isDiscarded: false, isUnavailable: true, isRented: false },
      { ...DEFAULT_STATUS_FILTERS, hideUnavailable: true }
    ),
    false
  );
  assert.equal(
    shouldShowListingByStatus(
      { isFavorite: false, isContacted: false, isDiscarded: false, isUnavailable: false, isRented: false },
      DEFAULT_STATUS_FILTERS
    ),
    true
  );
});

test('shouldShowListingByStatus reveals each category when its checkbox is unchecked', () => {
  assert.equal(
    shouldShowListingByStatus(
      { isContacted: true, isDiscarded: false, isUnavailable: false, isRented: false },
      { ...DEFAULT_STATUS_FILTERS, hideContacted: false }
    ),
    true
  );
  assert.equal(
    shouldShowListingByStatus(
      { isContacted: false, isDiscarded: true, isUnavailable: false, isRented: false },
      { ...DEFAULT_STATUS_FILTERS, hideDiscarded: false }
    ),
    true
  );
  assert.equal(
    shouldShowListingByStatus(
      { isContacted: false, isDiscarded: false, isUnavailable: true, isRented: false },
      { ...DEFAULT_STATUS_FILTERS, hideUnavailable: false }
    ),
    true
  );
});

test('shouldShowListingByStatus filters to favorites when onlyFavorites is enabled', () => {
  const favOnly = { ...DEFAULT_STATUS_FILTERS, onlyFavorites: true };
  assert.equal(
    shouldShowListingByStatus(
      { isFavorite: true, isContacted: false, isDiscarded: false, isUnavailable: false, isRented: false },
      favOnly
    ),
    true
  );
  assert.equal(
    shouldShowListingByStatus(
      { isFavorite: false, isContacted: false, isDiscarded: false, isUnavailable: false, isRented: false },
      favOnly
    ),
    false
  );
});

test('shouldShowListingByStatus always hides rented listings', () => {
  assert.equal(
    shouldShowListingByStatus(
      { isFavorite: true, isContacted: false, isDiscarded: false, isUnavailable: false, isRented: true },
      { onlyFavorites: true, hideContacted: false, hideDiscarded: false, hideUnavailable: false }
    ),
    false
  );
});

test('getOwnerDisplayName returns only the owner given name and falls back to Propietario', () => {
  assert.equal(getOwnerDisplayName(''), 'Propietario');
  assert.equal(getOwnerDisplayName('   '), 'Propietario');
  assert.equal(getOwnerDisplayName('Particular'), 'Propietario');
  assert.equal(getOwnerDisplayName('Propietario'), 'Propietario');
  assert.equal(getOwnerDisplayName('Belen'), 'Belen');
  assert.equal(getOwnerDisplayName('  Marcos Ortega  '), 'Marcos');
  assert.equal(getOwnerDisplayName('Marcos Ortega Nicu'), 'Marcos');
  assert.equal(getOwnerDisplayName('Jose Luis Sánchez Espinosa'), 'Jose Luis');
  assert.equal(getOwnerDisplayName('JOSE ANTONIO MARTINEZ'), 'Jose Antonio');
  assert.equal(getOwnerDisplayName('ELISETH HERES'), 'Eliseth');
  assert.equal(getOwnerDisplayName('Maria Angeles Guillem'), 'Maria Angeles');
  assert.equal(getOwnerDisplayName('Maria del Carmen Pérez'), 'Maria del Carmen');
  assert.equal(getOwnerDisplayName('María de los Ángeles García'), 'María de los Ángeles');
  assert.equal(getOwnerDisplayName('Mª Carmen López'), 'Mª Carmen');
  assert.equal(getOwnerDisplayName('Oscar y Ana'), 'Oscar y Ana');
  assert.equal(getOwnerDisplayName('Elizabeth M'), 'Elizabeth');
  assert.equal(getOwnerDisplayName('amparo'), 'Amparo');
  assert.equal(getOwnerDisplayName('JF'), 'JF');
});

test('formatRastreaReference and matchesReferenceQuery handle numeric, RP-0001, and custom refs', () => {
  const item = { reference: 12 };
  assert.equal(formatRastreaReference(item), 'RP-0012');
  assert.equal(matchesReferenceQuery(item, ''), true);
  assert.equal(matchesReferenceQuery(item, '12'), true);
  assert.equal(matchesReferenceQuery(item, 'RP-0012'), true);
  assert.equal(matchesReferenceQuery(item, 'rp12'), true);
  assert.equal(matchesReferenceQuery(item, '0012'), true);
  assert.equal(matchesReferenceQuery(item, '99'), false);

  const customItem = { reference: 5, rastreaReference: 'RP-VAL-88' };
  assert.equal(formatRastreaReference(customItem), 'RP-VAL-88');
  assert.equal(matchesReferenceQuery(customItem, 'rpval88'), true);
  assert.equal(matchesReferenceQuery(customItem, 'RP-VAL-88'), true);
});

test('normalizeSafeListingUrl accepts http/https and HYPERLINK formulas, rejecting unsafe schemes', () => {
  assert.equal(
    normalizeSafeListingUrl('https://www.idealista.com/inmueble/123456/'),
    'https://www.idealista.com/inmueble/123456/'
  );
  assert.equal(
    normalizeSafeListingUrl('=HYPERLINK("https://www.fotocasa.es/es/alquiler/1", "FOTOCASA")'),
    'https://www.fotocasa.es/es/alquiler/1'
  );
  assert.equal(normalizeSafeListingUrl('javascript:alert(1)'), undefined);
  assert.equal(normalizeSafeListingUrl('IDEALISTA ↗'), undefined);
  assert.equal(normalizeSafeListingUrl(''), undefined);
});

test('calculateAveragePrice ignores invalid or zero prices and returns null when empty', () => {
  assert.equal(calculateAveragePrice([]), null);
  assert.equal(calculateAveragePrice([{ price: 0 }, { price: Number.NaN }]), null);
  assert.equal(
    calculateAveragePrice([{ price: 300 }, { price: 400 }, { price: 500 }, { price: 0 }]),
    400
  );
});

test('getPriceTone colors below average green, +100 or more orange, and the rest blue', () => {
  assert.equal(getPriceTone(350, null), 'blue');
  assert.equal(getPriceTone(399, 400), 'green');
  assert.equal(getPriceTone(400, 400), 'blue');
  assert.equal(getPriceTone(499, 400), 'blue');
  assert.equal(getPriceTone(500, 400), 'orange');
  assert.equal(getPriceTone(650, 400), 'orange');
});

test('getPriceTone uses proportional +15% threshold for sale listings', () => {
  assert.equal(getPriceTone(190000, 200000, true), 'green');
  assert.equal(getPriceTone(200500, 200000, true), 'blue');
  assert.equal(getPriceTone(229000, 200000, true), 'blue');
  assert.equal(getPriceTone(230000, 200000, true), 'orange');
});

test('supports Venta operation category and separates sale averages from rentals and rooms', () => {
  assert.deepEqual(OPERATION_TYPE_FILTER_OPTIONS, ['Alquiler', 'Venta']);
  assert.equal(getListingOperationLabel(undefined), 'Alquiler');
  assert.equal(getListingOperationLabel({}), 'Alquiler');
  assert.equal(getListingOperationLabel({ operation: 'Alquiler' }), 'Alquiler');
  assert.equal(getListingOperationLabel({ operation: 'Venta' }), 'Venta');
  assert.equal(isSaleListing({ operation: 'Venta' }), true);
  assert.equal(isSaleListing({ operation: 'Alquiler' }), false);

  assert.equal(formatListingPrice(450, { operation: 'Alquiler' }), '450 €/mes');
  assert.match(formatListingPrice(245000, { operation: 'Venta' }), /^245[.\s\u00a0]?000 €$/);

  const stats = calculateCategoryPriceStats([
    { type: 'Habitación', price: 400 },
    { type: 'Habitación', price: 500 },
    { type: 'Piso', price: 1100, operation: 'Alquiler' },
    { type: 'Ático', price: 1300 },
    { type: 'Piso', price: 200000, operation: 'Venta' },
    { type: 'Piso', price: 300000, operation: 'Venta' },
  ]);

  assert.deepEqual(stats, {
    roomsCount: 2,
    roomAveragePrice: 450,
    rentalsCount: 2,
    rentalAveragePrice: 1200,
    salesCount: 2,
    saleAveragePrice: 250000,
  });
});

test('supports Viviendas umbrella option and detects residential vs non-residential subtypes accurately', () => {
  assert.equal(PROPERTY_TYPE_FILTER_OPTIONS[0], 'Viviendas');
  for (const res of [
    'Habitación',
    'Piso',
    'Apartamento',
    'Estudio',
    'Ático',
    'Dúplex',
    'Casa / Chalet',
    'Casa adosada',
    'Casa de campo',
  ]) {
    assert.ok(RESIDENTIAL_PROPERTY_FILTER_OPTIONS.includes(res));
    assert.equal(isResidentialPropertySubType(res), true);
    assert.equal(matchesPropertyTypeFilter(res, ['Viviendas']), true);
  }

  for (const nonRes of ['Local comercial', 'Nave industrial', 'Garaje / Parking']) {
    assert.ok(NON_RESIDENTIAL_PROPERTY_FILTER_OPTIONS.includes(nonRes));
    assert.equal(isResidentialPropertySubType(nonRes), false);
    assert.equal(matchesPropertyTypeFilter(nonRes, ['Viviendas']), false);
    assert.equal(matchesPropertyTypeFilter(nonRes, [nonRes]), true);
  }

  assert.equal(
    getListingSubTypeLabel({
      type: 'Piso',
      description: 'Local comercial de 83 m2 esquinero. No es apto para vivienda.',
    }),
    'Local comercial'
  );
  assert.equal(
    getListingSubTypeLabel({
      type: 'Piso',
      rawPropertyType: 'Nave industrial en alquiler',
      description: 'Espacio diáfano con portón.',
    }),
    'Nave industrial'
  );
  assert.equal(
    getListingSubTypeLabel({
      type: 'Piso',
      description: 'Se alquila plaza de garaje en el centro.',
    }),
    'Garaje / Parking'
  );
  // Apartment mentioning garage included or building with elevator must remain residential
  assert.equal(
    getListingSubTypeLabel({
      type: 'Piso',
      description: 'Apartamento en primera línea de playa con plaza de garaje incluida.',
    }),
    'Apartamento'
  );
  assert.equal(
    getListingSubTypeLabel({
      type: 'Piso',
      description: 'Edificio con ascensor y conserjería. Ofrece un salón-comedor muy luminoso.',
    }),
    'Piso'
  );
  assert.equal(
    getListingSubTypeLabel({
      type: 'Piso',
      description: 'Casa adosada al lado de centros educativos.',
    }),
    'Casa adosada'
  );
  assert.equal(
    getListingSubTypeLabel({
      type: 'Piso',
      description: 'Casa de campo con terreno vallado en Llíria.',
    }),
    'Casa de campo'
  );
});

test('togglePropertyTypeSelection auto-selects and deselects all 9 residential sub-types with Viviendas', () => {
  // Checking Viviendas selects Viviendas + all 9 residential subtypes while preserving non-residential
  const withViviendas = togglePropertyTypeSelection(['Garaje / Parking'], 'Viviendas');
  assert.ok(withViviendas.includes('Viviendas'));
  assert.ok(withViviendas.includes('Garaje / Parking'));
  for (const res of RESIDENTIAL_PROPERTY_FILTER_OPTIONS) {
    assert.ok(withViviendas.includes(res), `Expected ${res} to be auto-selected`);
  }
  assert.equal(withViviendas.length, 1 + RESIDENTIAL_PROPERTY_FILTER_OPTIONS.length + 1);

  // Unchecking one residential subtype removes both that subtype and Viviendas
  const withoutCasaCampo = togglePropertyTypeSelection(withViviendas, 'Casa de campo');
  assert.equal(withoutCasaCampo.includes('Viviendas'), false);
  assert.equal(withoutCasaCampo.includes('Casa de campo'), false);
  assert.ok(withoutCasaCampo.includes('Piso'));
  assert.ok(withoutCasaCampo.includes('Garaje / Parking'));

  // Re-checking the 9th residential subtype automatically re-checks Viviendas
  const rechecked = togglePropertyTypeSelection(withoutCasaCampo, 'Casa de campo');
  assert.ok(rechecked.includes('Viviendas'));
  assert.ok(rechecked.includes('Casa de campo'));
  assert.ok(rechecked.includes('Garaje / Parking'));

  // Unchecking Viviendas clears Viviendas and all 9 residential subtypes while keeping non-residential
  const clearedViviendas = togglePropertyTypeSelection(rechecked, 'Viviendas');
  assert.deepEqual(clearedViviendas, ['Garaje / Parking']);

  // Toggling non-residential does not disturb Viviendas
  const addedLocal = togglePropertyTypeSelection(
    togglePropertyTypeSelection([], 'Viviendas'),
    'Local comercial'
  );
  assert.ok(addedLocal.includes('Viviendas'));
  assert.ok(addedLocal.includes('Local comercial'));
  assert.equal(addedLocal.length, 1 + RESIDENTIAL_PROPERTY_FILTER_OPTIONS.length + 1);
});

