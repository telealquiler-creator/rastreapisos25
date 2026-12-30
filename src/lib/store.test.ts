import test from 'node:test';
import assert from 'node:assert/strict';
import type { PropertyListing } from '../types';
import {
  STORE_CATALOG_LIST,
  STORE_PRODUCTS,
  addItemToCart,
  createProductCartItem,
  resolveRoomsForSolvencyBundle,
  summarizeCartPurchase,
} from './store';

function makeListing(
  overrides: Partial<PropertyListing> & { id: string }
): PropertyListing {
  return {
    reference: 1,
    operation: 'Alquiler',
    type: 'Habitación',
    neighborhood: 'Benimaclet',
    city: 'València',
    province: 'Valencia',
    price: 420,
    areaM2: 14,
    bedrooms: 1,
    bathrooms: 1,
    daysAgo: 5,
    status: 'active',
    ...overrides,
  } as PropertyListing;
}

test('pack_certificado_10_habs is configured at 14.90 EUR with savings in catalog', () => {
  const pack = STORE_PRODUCTS.pack_certificado_10_habs;
  assert.ok(pack, 'Missing pack_certificado_10_habs product');
  assert.equal(pack.price, 14.9);
  assert.equal(pack.originalPrice, 19.8);
  assert.equal(pack.stackable, false);
  assert.ok(
    STORE_CATALOG_LIST.some((p) => p.id === 'pack_certificado_10_habs'),
    'Bundle must appear in STORE_CATALOG_LIST'
  );
});

test('resolveRoomsForSolvencyBundle prioritizes today-verified rooms, excludes non-rooms, deduplicates, and caps at 10', () => {
  const today = '2026-12-29';
  const listings: PropertyListing[] = [
    makeListing({ id: 'piso-1', type: 'Piso', daysAgo: 0 }),
    makeListing({ id: 'fresh-old', daysAgo: 12 }),
    makeListing({ id: 'fresh-new', daysAgo: 1 }),
    makeListing({ id: 'verif-yesterday', daysAgo: 2 }),
    makeListing({ id: 'verif-last-week', daysAgo: 7 }),
    makeListing({ id: 'verif-today-1', daysAgo: 3 }),
    makeListing({ id: 'verif-today-2', daysAgo: 4 }),
    // duplicate id should not be picked twice
    makeListing({ id: 'verif-today-1', daysAgo: 3 }),
    // extra rooms to test cap at 10
    makeListing({ id: 'extra-1', daysAgo: 2 }),
    makeListing({ id: 'extra-2', daysAgo: 3 }),
    makeListing({ id: 'extra-3', daysAgo: 4 }),
    makeListing({ id: 'extra-4', daysAgo: 5 }),
    makeListing({ id: 'extra-5', daysAgo: 6 }),
    makeListing({ id: 'extra-6', daysAgo: 8 }),
  ];

  const verifications = {
    'verif-today-1': { status: 'publicado', verifiedAt: `${today}T09:15:00.000Z` },
    'verif-today-2': { status: 'publicado', verifiedAt: `${today}T10:30:00.000Z` },
    'verif-yesterday': { status: 'publicado', verifiedAt: '2026-12-28T18:00:00.000Z' },
    'verif-last-week': { status: 'publicado', verifiedAt: '2026-12-22T12:00:00.000Z' },
    'piso-1': { status: 'publicado', verifiedAt: `${today}T11:00:00.000Z` },
    'fresh-old': { status: 'rechazado', verifiedAt: `${today}T11:00:00.000Z` },
  };

  const result = resolveRoomsForSolvencyBundle(listings, verifications, 10, today);

  assert.equal(result.listingIds.length, 10, 'Must cap bundle at 10 rooms');
  assert.equal(new Set(result.listingIds).size, 10, 'Must not contain duplicates');
  assert.ok(!result.listingIds.includes('piso-1'), 'Must exclude non-room listings');
  // Because of duplicate verif-today-1 entry in listings array, note verifiedTodayCount counts array entries
  assert.ok(result.verifiedTodayCount >= 2);
  assert.equal(result.listingIds[0], 'verif-today-1');
  assert.equal(result.listingIds[1], 'verif-today-2');
  assert.equal(result.listingIds[2], 'verif-yesterday');
  assert.equal(result.listingIds[3], 'verif-last-week');
  assert.equal(result.listingIds[4], 'fresh-new');
});

test('summarizeCartPurchase unlocks packListingIds from pack_certificado_10_habs', () => {
  const item = {
    ...createProductCartItem('pack_certificado_10_habs'),
    packListingIds: ['r1', 'r2', 'r3', 'r2'],
  };
  const cart = addItemToCart([], item);
  const summary = summarizeCartPurchase(cart);

  assert.equal(summary.total, 14.9);
  assert.deepEqual(summary.listingIds, ['r1', 'r2', 'r3']);
  assert.equal(summary.grantsPremium, false);
});
