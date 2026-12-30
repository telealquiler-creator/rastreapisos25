import assert from 'node:assert/strict';
import test from 'node:test';
import {
  RARE_LANGUAGE_CODES,
  buildGoogTransCookieValue,
  filterLanguages,
  getDefaultLanguageList,
  getLanguageMeta,
  mergeWithGoogleOptions,
  normalizeLanguageCode,
  parseGoogTransCookie,
} from './googleTranslate.ts';

test('normalizeLanguageCode maps legacy Google Translate codes and casing', () => {
  assert.equal(normalizeLanguageCode('iw'), 'he');
  assert.equal(normalizeLanguageCode('jw'), 'jv');
  assert.equal(normalizeLanguageCode('fil'), 'tl');
  assert.equal(normalizeLanguageCode('zh-cn'), 'zh-CN');
  assert.equal(normalizeLanguageCode('zh-hant'), 'zh-TW');
  assert.equal(normalizeLanguageCode('en-GB'), 'en');
  assert.equal(normalizeLanguageCode(''), 'es');
});

test('getLanguageMeta attaches crisp flag codes including Spain regional languages', () => {
  assert.equal(getLanguageMeta('es').flagCode, 'es');
  assert.equal(getLanguageMeta('en').flagCode, 'gb');
  assert.equal(getLanguageMeta('ca').flagCode, 'es-ct');
  assert.equal(getLanguageMeta('eu').flagCode, 'es-pv');
  assert.equal(getLanguageMeta('gl').flagCode, 'es-ga');
  assert.equal(getLanguageMeta('ar').flagCode, 'arab');
  assert.equal(getLanguageMeta('eo').flagCode, 'esperanto');
  assert.equal(getLanguageMeta('tlh').flagCode, 'klingon');
  assert.equal(getLanguageMeta('tlh').label, 'Klingon (tlhIngan Hol)');
  assert.equal(normalizeLanguageCode('klingon'), 'tlh');
  assert.equal(normalizeLanguageCode('tlh-Latn'), 'tlh');
  assert.equal(getLanguageMeta('sjn').flagCode, 'elvish');
  assert.equal(getLanguageMeta('sjn').label, 'Élfico (Sindarin)');
  assert.equal(normalizeLanguageCode('elfico'), 'sjn');
  assert.equal(normalizeLanguageCode('élfico'), 'sjn');
  assert.equal(normalizeLanguageCode('sindarin'), 'sjn');
  assert.equal(getLanguageMeta('vul').flagCode, 'vulcan');
  assert.equal(getLanguageMeta('vul').label, 'Vulcano (Vuhlkansu)');
  assert.equal(normalizeLanguageCode('vulcano'), 'vul');
  assert.equal(normalizeLanguageCode('vuhlkansu'), 'vul');
  assert.equal(getLanguageMeta('x-navi').flagCode, 'navi');
  assert.equal(normalizeLanguageCode("na'vi"), 'x-navi');
  assert.equal(getLanguageMeta('x-belter').flagCode, 'belter');
  assert.equal(normalizeLanguageCode('belter creole'), 'x-belter');
  assert.equal(getLanguageMeta('x-mandoa').flagCode, 'mandoa');
  assert.equal(normalizeLanguageCode("mando'a"), 'x-mandoa');
  assert.equal(getLanguageMeta('x-valyrian').flagCode, 'valyrian');
  assert.equal(normalizeLanguageCode('alto valyrio'), 'x-valyrian');
  assert.equal(getLanguageMeta('x-dothraki').flagCode, 'dothraki');
  assert.equal(normalizeLanguageCode('dothraki'), 'x-dothraki');
  assert.equal(getLanguageMeta('x-yoda').flagCode, 'yoda');
  assert.equal(normalizeLanguageCode('maestro yoda'), 'x-yoda');
  assert.equal(getLanguageMeta('x-gungan').flagCode, 'gungan');
  assert.equal(normalizeLanguageCode('jar jar binks'), 'x-gungan');
  assert.equal(getLanguageMeta('la').flagCode, 'roman');
  assert.equal(normalizeLanguageCode('latín'), 'la');
  assert.equal(getLanguageMeta('grc').flagCode, 'ancient-greek');
  assert.equal(normalizeLanguageCode('griego antiguo'), 'grc');
  assert.equal(getLanguageMeta('x-egyptian').flagCode, 'egyptian');
  assert.equal(normalizeLanguageCode('jeroglíficos egipcios'), 'x-egyptian');
  assert.equal(getLanguageMeta('x-maya').flagCode, 'maya');
  assert.equal(normalizeLanguageCode('jeroglíficos mayas'), 'x-maya');
  assert.equal(RARE_LANGUAGE_CODES.length, 15);
  assert.equal(getLanguageMeta('xx-unknown', 'Klingon').flagCode, null);
  assert.equal(getLanguageMeta('xx-unknown', 'klingon').label, 'Klingon');
});

test('mergeWithGoogleOptions preserves all Google options with Spanish pinned first and conlangs retained', () => {
  const merged = mergeWithGoogleOptions([
    { code: 'zu', label: 'zulú' },
    { code: 'en', label: 'inglés' },
    { code: 'iw', label: 'hebreo' },
    { code: 'ca', label: 'catalán' },
    { code: 'new-lang', label: 'idioma nuevo' },
  ]);

  assert.equal(merged[0].code, 'es');
  assert.equal(merged[0].flagCode, 'es');
  assert.ok(merged.some((l) => l.code === 'en' && l.flagCode === 'gb'));
  assert.ok(merged.some((l) => l.code === 'iw' && l.flagCode === 'il'));
  assert.ok(merged.some((l) => l.code === 'ca' && l.flagCode === 'es-ct'));
  assert.ok(merged.some((l) => l.code === 'tlh' && l.flagCode === 'klingon'));
  assert.ok(merged.some((l) => l.code === 'sjn' && l.flagCode === 'elvish'));
  assert.ok(merged.some((l) => l.code === 'vul' && l.flagCode === 'vulcan'));
  assert.ok(merged.some((l) => l.code === 'x-navi' && l.flagCode === 'navi'));
  assert.ok(merged.some((l) => l.code === 'x-belter' && l.flagCode === 'belter'));
  assert.ok(merged.some((l) => l.code === 'x-mandoa' && l.flagCode === 'mandoa'));
  assert.ok(merged.some((l) => l.code === 'x-valyrian' && l.flagCode === 'valyrian'));
  assert.ok(merged.some((l) => l.code === 'x-dothraki' && l.flagCode === 'dothraki'));
  assert.ok(merged.some((l) => l.code === 'x-yoda' && l.flagCode === 'yoda'));
  assert.ok(merged.some((l) => l.code === 'x-gungan' && l.flagCode === 'gungan'));
  assert.ok(merged.some((l) => l.code === 'la' && l.flagCode === 'roman'));
  assert.ok(merged.some((l) => l.code === 'grc' && l.flagCode === 'ancient-greek'));
  assert.ok(merged.some((l) => l.code === 'x-egyptian' && l.flagCode === 'egyptian'));
  assert.ok(merged.some((l) => l.code === 'x-maya' && l.flagCode === 'maya'));
  assert.ok(merged.some((l) => l.code === 'eo' && l.flagCode === 'esperanto'));
  assert.ok(merged.some((l) => l.code === 'new-lang' && l.label === 'Idioma nuevo'));
});

test('filterLanguages searches without accents across Spanish name, native name, and code', () => {
  const list = getDefaultLanguageList();
  assert.ok(filterLanguages(list, 'arabe').some((l) => l.code === 'ar'));
  assert.ok(filterLanguages(list, 'ingles').some((l) => l.code === 'en'));
  assert.ok(filterLanguages(list, 'deutsch').some((l) => l.code === 'de'));
  assert.ok(filterLanguages(list, 'elfico').some((l) => l.code === 'sjn'));
  assert.ok(filterLanguages(list, 'vulcano').some((l) => l.code === 'vul'));
  assert.ok(filterLanguages(list, "na'vi").some((l) => l.code === 'x-navi'));
  assert.ok(filterLanguages(list, 'belter').some((l) => l.code === 'x-belter'));
  assert.ok(filterLanguages(list, 'mando').some((l) => l.code === 'x-mandoa'));
  assert.ok(filterLanguages(list, 'valyrio').some((l) => l.code === 'x-valyrian'));
  assert.ok(filterLanguages(list, 'dothraki').some((l) => l.code === 'x-dothraki'));
  assert.ok(filterLanguages(list, 'yoda').some((l) => l.code === 'x-yoda'));
  assert.ok(filterLanguages(list, 'jar jar').some((l) => l.code === 'x-gungan'));
  assert.ok(filterLanguages(list, 'latin').some((l) => l.code === 'la'));
  assert.ok(filterLanguages(list, 'griego antiguo').some((l) => l.code === 'grc'));
  assert.ok(filterLanguages(list, 'egipcio').some((l) => l.code === 'x-egyptian'));
  assert.ok(filterLanguages(list, 'maya').some((l) => l.code === 'x-maya'));
  assert.ok(filterLanguages(list, 'esperanto').some((l) => l.code === 'eo'));
  assert.ok(filterLanguages(list, 'ja').some((l) => l.code === 'ja'));
  assert.equal(filterLanguages(list, '   ').length, list.length);
});

test('googtrans cookie parsing and building handle Spanish reset cleanly', () => {
  assert.equal(buildGoogTransCookieValue('en'), '/es/en');
  assert.equal(buildGoogTransCookieValue('zh-CN'), '/es/zh-CN');
  assert.equal(buildGoogTransCookieValue('es'), '');
  assert.equal(parseGoogTransCookie('foo=bar; googtrans=/es/fr; baz=1'), 'fr');
  assert.equal(parseGoogTransCookie('googtrans=%2Fes%2Fzh-CN'), 'zh-CN');
  assert.equal(parseGoogTransCookie('foo=bar'), 'es');
});
