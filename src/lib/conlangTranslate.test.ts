import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ANCIENT_GREEK_CODE,
  BELTER_CODE,
  DOTHRAKI_CODE,
  EGYPTIAN_CODE,
  ELVISH_CODE,
  GUNGAN_CODE,
  MANDOA_CODE,
  MAYA_CODE,
  NAVI_CODE,
  VALYRIAN_CODE,
  VULCAN_CODE,
  YODA_CODE,
  isElvishCode,
  isExtraConlangCode,
  isVulcanCode,
  resolveExtraConlangCode,
  translateTextToAncientGreek,
  translateTextToBelter,
  translateTextToDothraki,
  translateTextToEgyptian,
  translateTextToElvish,
  translateTextToGungan,
  translateTextToMandoa,
  translateTextToMaya,
  translateTextToNavi,
  translateTextToValyrian,
  translateTextToVulcan,
  translateTextToYoda,
} from './conlangTranslate.ts';

test('resolveExtraConlangCode identifies all supported conlangs and aliases', () => {
  assert.equal(isElvishCode('sjn'), true);
  assert.equal(isElvishCode('élfico'), true);
  assert.equal(isVulcanCode('vul'), true);
  assert.equal(resolveExtraConlangCode('sindarin'), ELVISH_CODE);
  assert.equal(resolveExtraConlangCode('vuhlkansu'), VULCAN_CODE);
  assert.equal(resolveExtraConlangCode("Na'vi"), NAVI_CODE);
  assert.equal(resolveExtraConlangCode('beltalowda'), BELTER_CODE);
  assert.equal(resolveExtraConlangCode("Mando'a"), MANDOA_CODE);
  assert.equal(resolveExtraConlangCode('Alto Valyrio'), VALYRIAN_CODE);
  assert.equal(resolveExtraConlangCode('dothraki'), DOTHRAKI_CODE);
  assert.equal(resolveExtraConlangCode('maestro yoda'), YODA_CODE);
  assert.equal(resolveExtraConlangCode('jar jar binks'), GUNGAN_CODE);
  assert.equal(resolveExtraConlangCode('griego antiguo'), ANCIENT_GREEK_CODE);
  assert.equal(resolveExtraConlangCode('jeroglíficos egipcios'), EGYPTIAN_CODE);
  assert.equal(resolveExtraConlangCode('jeroglificos mayas'), MAYA_CODE);
  assert.equal(resolveExtraConlangCode('es'), null);
  assert.equal(isExtraConlangCode(YODA_CODE), true);
  assert.equal(isExtraConlangCode(GUNGAN_CODE), true);
  assert.equal(isExtraConlangCode(MAYA_CODE), true);
  assert.equal(isExtraConlangCode('es'), false);
});

test('all conlang translators translate RastreaPisos UI phrases cleanly', () => {
  assert.equal(translateTextToElvish('Buscar'), 'Cîro');
  assert.equal(translateTextToVulcan('Buscar'), 'Weh');
  assert.equal(translateTextToNavi('Hola'), 'Kaltxì');
  assert.equal(translateTextToNavi('Gracias'), 'Irayo');
  assert.equal(translateTextToBelter('Propietario'), 'bossmang');
  assert.equal(translateTextToBelter('Gracias'), 'Taki taki');
  assert.equal(translateTextToMandoa('Hola'), "Su cuy'gar");
  assert.equal(translateTextToMandoa('Gracias'), "Vor'e");
  assert.equal(translateTextToValyrian('Hola'), 'Rytsas');
  assert.equal(translateTextToValyrian('Gracias'), 'Kirimvose');
  assert.equal(translateTextToDothraki('Hola'), "M'athchomaroon");
  assert.equal(translateTextToDothraki('Propietario'), 'khal');
  assert.equal(translateTextToGungan('Hola'), 'Wesa! Exsqueeze me!');
  assert.equal(translateTextToGungan('Gracias'), 'Bombad gracias');
  assert.equal(translateTextToAncientGreek('Hola'), 'Χαῖρε');
  assert.equal(translateTextToAncientGreek('Buscar'), 'Ζητεῖν');
  assert.ok(translateTextToEgyptian('Casa').includes('𓉐'));
  assert.ok(translateTextToMaya('Hola').includes('Ba’ax'));
});

test('translateTextToYoda transforms exact UI phrases and inverts Spanish clauses', () => {
  assert.equal(translateTextToYoda('Buscar'), 'Buscar, debes');
  assert.equal(translateTextToYoda('Mi cuenta'), 'Cuenta mía');
  assert.equal(translateTextToYoda('Ya he contactado'), 'Contactado ya he, sí');
  const inverted = translateTextToYoda('Habitación amueblada con terraza en Benimaclet');
  assert.ok(inverted.startsWith('En Benimaclet,') || inverted.startsWith('Con terraza'), `unexpected: ${inverted}`);
  assert.ok(inverted.includes(','));
});

test('conlang translators preserve numbers, prices, whitespace, URLs, and brand names', () => {
  const fns = [
    translateTextToElvish,
    translateTextToVulcan,
    translateTextToNavi,
    translateTextToBelter,
    translateTextToMandoa,
    translateTextToValyrian,
    translateTextToDothraki,
    translateTextToYoda,
    translateTextToGungan,
    translateTextToAncientGreek,
    translateTextToEgyptian,
    translateTextToMaya,
  ];
  for (const fn of fns) {
    assert.equal(fn('450 €'), '450 €');
    assert.equal(fn('https://rastreapisos.es'), 'https://rastreapisos.es');
    assert.ok(fn('Contactar con RastreaPisos').includes('RastreaPisos'));
  }
});
