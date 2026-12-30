import assert from 'node:assert/strict';
import test from 'node:test';
import { isKlingonCode, translateTextToKlingon } from './klingonTranslate.ts';

test('isKlingonCode matches supported Klingon identifiers', () => {
  assert.equal(isKlingonCode('tlh'), true);
  assert.equal(isKlingonCode('tlh-Latn'), true);
  assert.equal(isKlingonCode('klingon'), true);
  assert.equal(isKlingonCode('es'), false);
  assert.equal(isKlingonCode('en'), false);
});

test('translateTextToKlingon translates RastreaPisos UI phrases into tlhIngan Hol', () => {
  assert.equal(translateTextToKlingon('Buscar'), 'yInej');
  assert.equal(translateTextToKlingon('Tienda'), 'ngevwI’');
  assert.equal(translateTextToKlingon('Ayuda'), 'QaH');
  assert.equal(translateTextToKlingon('Carrito'), 'ngaSwI’');
  assert.equal(translateTextToKlingon('Mi cuenta'), 'pongwIj');
  assert.equal(translateTextToKlingon('YA HE CONTACTADO'), 'JIJATLHPU’');
  assert.equal(translateTextToKlingon('Ver recorrido completo'), 'qaS Hoch yIlegh');
});

test('translateTextToKlingon preserves numbers, prices, whitespace, URLs, and brand names', () => {
  assert.equal(translateTextToKlingon('450 €'), '450 €');
  assert.equal(translateTextToKlingon('  Precio medio  '), '  Huch ’oH’a’  ');
  assert.equal(
    translateTextToKlingon('https://rastreapisos.es'),
    'https://rastreapisos.es'
  );
  assert.ok(translateTextToKlingon('Contactar con RastreaPisos').includes('RastreaPisos'));
  assert.ok(translateTextToKlingon('Contactar con RastreaPisos').includes('jatlh'));
});
