import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VALENCIA_ACTIVITIES,
  ZONE_POI_CATEGORIES,
  buildGoogleMapsPlaceUrl,
  buildGoogleMapsStreetUrl,
  buildOverpassQuery,
  buildStreetZoneInsight,
  classifyOverpassElement,
  formatDistanceLabel,
  haversineDistanceMeters,
  parseOverpassResponse,
} from './zoneExplorer';

test('defines all 12 requested nearby POI categories and rich Valencia activities', () => {
  const ids = ZONE_POI_CATEGORIES.map((c) => c.id);
  for (const required of [
    'bus',
    'tram',
    'metro',
    'health',
    'park',
    'dog_park',
    'playground',
    'bank',
    'shopping_zone',
    'mall',
    'exit',
    'leisure',
  ]) {
    assert.ok(ids.includes(required as (typeof ids)[number]), `Missing category ${required}`);
  }
  assert.ok(VALENCIA_ACTIVITIES.length >= 6);
  assert.ok(VALENCIA_ACTIVITIES.some((a) => a.id === 'fallas'));
  assert.ok(VALENCIA_ACTIVITIES.some((a) => a.id === 'conciertos'));
});

test('computes Haversine distances and formats labels accurately', () => {
  const zero = haversineDistanceMeters(39.4699, -0.3763, 39.4699, -0.3763);
  assert.equal(zero, 0);
  const approx1km = haversineDistanceMeters(39.4699, -0.3763, 39.4789, -0.3763);
  assert.ok(approx1km > 900 && approx1km < 1100);
  assert.equal(formatDistanceLabel(420), '420 m');
  assert.equal(formatDistanceLabel(1350), '1,4 km');
});

test('classifies and parses Overpass elements into sorted deduplicated buckets', () => {
  assert.equal(classifyOverpassElement({ tags: { highway: 'bus_stop' } }), 'bus');
  assert.equal(classifyOverpassElement({ tags: { railway: 'tram_stop' } }), 'tram');
  assert.equal(classifyOverpassElement({ tags: { station: 'subway' } }), 'metro');
  assert.equal(classifyOverpassElement({ tags: { amenity: 'clinic' } }), 'health');
  assert.equal(classifyOverpassElement({ tags: { leisure: 'dog_park' } }), 'dog_park');
  assert.equal(classifyOverpassElement({ tags: { leisure: 'playground' } }), 'playground');
  assert.equal(classifyOverpassElement({ tags: { shop: 'mall' } }), 'mall');
  assert.equal(classifyOverpassElement({ tags: { highway: 'motorway_junction' } }), 'exit');

  const query = buildOverpassQuery(39.4699, -0.3763, 800);
  assert.ok(query.includes('bus_stop'));
  assert.ok(query.includes('tram_stop'));
  assert.ok(query.includes('dog_park'));
  assert.ok(query.includes('motorway_junction'));

  const parsed = parseOverpassResponse(
    {
      elements: [
        { type: 'node', id: 1, lat: 39.475, lon: -0.3763, tags: { highway: 'bus_stop', name: 'Parada lejana' } },
        { type: 'node', id: 2, lat: 39.4705, lon: -0.3763, tags: { highway: 'bus_stop', name: 'Parada cercana' } },
        { type: 'node', id: 3, lat: 39.4705, lon: -0.3763, tags: { highway: 'bus_stop', name: 'Parada cercana' } },
        { type: 'way', id: 4, center: { lat: 39.471, lon: -0.375 }, tags: { leisure: 'dog_park', name: 'Pipican Turia' } },
        { type: 'node', id: 5, lat: 39.48, lon: -0.39, tags: { highway: 'motorway_junction', ref: '12', name: 'Salida V-30' } },
      ],
    },
    39.4699,
    -0.3763
  );

  assert.equal(parsed.bus.length, 2, 'Duplicate bus stop should be deduplicated');
  assert.equal(parsed.bus[0].name, 'Parada cercana');
  assert.equal(parsed.dog_park[0].name, 'Pipican Turia');
  assert.equal(parsed.exit[0].name, 'Salida V-30');
});

test('builds street zone insights and valid Google Maps search URLs', () => {
  const insight = buildStreetZoneInsight({
    street: 'Avenida de Francia',
    neighborhood: 'Penya-Roja',
    city: 'València',
    province: 'Valencia',
    isSale: true,
  });
  assert.ok(insight.roadKindLabel.toLowerCase().includes('avenida'));
  assert.ok(insight.ctaCopy.toLowerCase().includes('comprar'));

  const gmapsStreet = buildGoogleMapsStreetUrl({
    street: 'Calle Colón',
    city: 'València',
    province: 'Valencia',
    lat: 39.4699,
    lng: -0.3763,
  });
  assert.ok(gmapsStreet.startsWith('https://www.google.com/maps/search/'));
  const gmapsPoi = buildGoogleMapsPlaceUrl('parque para perros', 39.4699, -0.3763);
  assert.ok(gmapsPoi.includes('39.46990,-0.37630'));
});
