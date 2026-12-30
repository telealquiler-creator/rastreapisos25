import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLACE_HISTORY_ENTRIES,
  resolveListingPlaceHistory,
  searchPlaceHistory,
} from './placeHistory';

test('place history catalog covers province, localities, and key Valencia districts', () => {
  assert.ok(PLACE_HISTORY_ENTRIES.length >= 25);
  assert.ok(PLACE_HISTORY_ENTRIES.some((e) => e.level === 'provincia'));
  assert.ok(PLACE_HISTORY_ENTRIES.some((e) => e.level === 'localidad'));
  assert.ok(PLACE_HISTORY_ENTRIES.some((e) => e.level === 'barrio'));
});

test('resolveListingPlaceHistory returns unified province, city, and neighborhood history', () => {
  const russafa = resolveListingPlaceHistory({
    province: 'Valencia',
    city: 'València',
    neighborhood: 'Russafa',
  });
  assert.equal(russafa.provinceEntry.id, 'prov:valencia');
  assert.equal(russafa.cityEntry.id, 'city:valencia');
  assert.equal(russafa.districtEntry?.id, 'barrio:russafa');
  assert.equal(russafa.districtEntry?.isCurated, true);

  const turis = resolveListingPlaceHistory({
    province: 'Valencia',
    city: 'Turis',
    neighborhood: 'Turis',
  });
  assert.equal(turis.cityEntry.id, 'city:turis');
  assert.equal(turis.districtEntry, null, 'Same neighborhood as city should not duplicate card');

  const unknown = resolveListingPlaceHistory({
    province: 'Valencia',
    city: 'PuebloPequeñoTest',
    neighborhood: 'Centro Test',
  });
  assert.equal(unknown.provinceEntry.id, 'prov:valencia');
  assert.equal(unknown.cityEntry.isCurated, false);
  assert.equal(unknown.districtEntry?.isCurated, false);
});

test('searchPlaceHistory supports accent-insensitive queries and level filters', () => {
  const found = searchPlaceHistory('carmen', 'barrio');
  assert.ok(found.length >= 1);
  assert.equal(found[0].id, 'barrio:carmen');

  const gandia = searchPlaceHistory('gandia', 'localidad');
  assert.ok(gandia.length === 1 && gandia[0].id === 'city:gandia');
});
