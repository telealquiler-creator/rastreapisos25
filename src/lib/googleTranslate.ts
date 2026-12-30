export interface LanguageMeta {
  nameEs: string;
  flagCode: string | null;
  nativeName?: string;
}

export interface LanguageItem {
  code: string;
  label: string;
  nativeName?: string;
  flagCode: string | null;
  popular?: boolean;
}

export const POPULAR_LANGUAGE_CODES: readonly string[] = [
  'es',
  'en',
  'fr',
  'de',
  'it',
  'pt',
  'ca',
  'eu',
  'gl',
  'ro',
  'ar',
  'zh-CN',
  'ru',
  'uk',
  'nl',
  'pl',
  'ja',
  'ko',
];

export const RARE_LANGUAGE_CODES: readonly string[] = [
  'tlh',
  'sjn',
  'vul',
  'x-navi',
  'x-belter',
  'x-mandoa',
  'x-valyrian',
  'x-dothraki',
  'x-yoda',
  'x-gungan',
  'eo',
  'la',
  'grc',
  'x-egyptian',
  'x-maya',
];

const CODE_ALIASES: Record<string, string> = {
  iw: 'he',
  jw: 'jv',
  fil: 'tl',
  zh: 'zh-CN',
  'zh-hans': 'zh-CN',
  'zh-hant': 'zh-TW',
  nb: 'no',
  nn: 'no',
  'pt-br': 'pt',
  'pt-pt': 'pt-PT',
  'en-us': 'en',
  'en-gb': 'en',
  'fr-ca': 'fr-CA',
  'pa-arab': 'pa-Arab',
  'ms-arab': 'ms-Arab',
  'iu-latn': 'iu-Latn',
  'mni-mtei': 'mni-Mtei',
  'ndc-zw': 'ndc-ZW',
  'bm-nkoo': 'bm-Nkoo',
  'ber-latn': 'ber-Latn',
  'crh-latn': 'crh',
  'zh-cn': 'zh-CN',
  'zh-tw': 'zh-TW',
  'tlh-latn': 'tlh',
  klingon: 'tlh',
  elfico: 'sjn',
  'élfico': 'sjn',
  elvish: 'sjn',
  sindarin: 'sjn',
  edhellen: 'sjn',
  quenya: 'sjn',
  qya: 'sjn',
  vulcano: 'vul',
  vulcan: 'vul',
  vuhlkansu: 'vul',
  vulcaniano: 'vul',
  navi: 'x-navi',
  "na'vi": 'x-navi',
  'na’vi': 'x-navi',
  pandora: 'x-navi',
  belter: 'x-belter',
  'belter creole': 'x-belter',
  'lang belta': 'x-belter',
  beltalowda: 'x-belter',
  expanse: 'x-belter',
  mandoa: 'x-mandoa',
  "mando'a": 'x-mandoa',
  'mando’a': 'x-mandoa',
  mandaloriano: 'x-mandoa',
  mandalorian: 'x-mandoa',
  valyrio: 'x-valyrian',
  'alto valyrio': 'x-valyrian',
  'high valyrian': 'x-valyrian',
  valyrian: 'x-valyrian',
  dothraki: 'x-dothraki',
  khalasar: 'x-dothraki',
  esperanto: 'eo',
  yoda: 'x-yoda',
  yodish: 'x-yoda',
  'maestro yoda': 'x-yoda',
  'dialecto yoda': 'x-yoda',
  'dialecto de yoda': 'x-yoda',
  gungan: 'x-gungan',
  'jar jar': 'x-gungan',
  jarjar: 'x-gungan',
  'jar jar binks': 'x-gungan',
  binks: 'x-gungan',
  latin: 'la',
  latín: 'la',
  'griego antiguo': 'grc',
  'ancient greek': 'grc',
  egipcio: 'x-egyptian',
  jeroglificos: 'x-egyptian',
  'jeroglíficos': 'x-egyptian',
  'jeroglificos egipcios': 'x-egyptian',
  'jeroglíficos egipcios': 'x-egyptian',
  hieroglyphs: 'x-egyptian',
  maya: 'x-maya',
  mayan: 'x-maya',
  'jeroglificos mayas': 'x-maya',
  'jeroglíficos mayas': 'x-maya',
  'glifos mayas': 'x-maya',
};

/**
 * Curated dictionary mapping Google Translate language codes to Spanish names
 * and flag-icons codes (ISO 3166-1 alpha-2 + regional flags like es-ct, es-pv, es-ga, arab, un).
 */
export const LANGUAGE_CATALOG: Record<string, LanguageMeta> = {
  es: { nameEs: 'Español', nativeName: 'Español', flagCode: 'es' },
  en: { nameEs: 'Inglés', nativeName: 'English', flagCode: 'gb' },
  fr: { nameEs: 'Francés', nativeName: 'Français', flagCode: 'fr' },
  'fr-CA': { nameEs: 'Francés (Canadá)', nativeName: 'Français (CA)', flagCode: 'ca' },
  de: { nameEs: 'Alemán', nativeName: 'Deutsch', flagCode: 'de' },
  it: { nameEs: 'Italiano', nativeName: 'Italiano', flagCode: 'it' },
  pt: { nameEs: 'Portugués', nativeName: 'Português', flagCode: 'pt' },
  'pt-PT': { nameEs: 'Portugués (Portugal)', nativeName: 'Português (PT)', flagCode: 'pt' },
  ca: { nameEs: 'Catalán / Valenciano', nativeName: 'Català / Valencià', flagCode: 'es-ct' },
  eu: { nameEs: 'Euskera', nativeName: 'Euskara', flagCode: 'es-pv' },
  gl: { nameEs: 'Gallego', nativeName: 'Galego', flagCode: 'es-ga' },
  ro: { nameEs: 'Rumano', nativeName: 'Română', flagCode: 'ro' },
  ar: { nameEs: 'Árabe', nativeName: 'العربية', flagCode: 'arab' },
  'zh-CN': { nameEs: 'Chino (simplificado)', nativeName: '简体中文', flagCode: 'cn' },
  'zh-TW': { nameEs: 'Chino (tradicional)', nativeName: '繁體中文', flagCode: 'tw' },
  yue: { nameEs: 'Cantonés', nativeName: '粵語', flagCode: 'hk' },
  ru: { nameEs: 'Ruso', nativeName: 'Русский', flagCode: 'ru' },
  uk: { nameEs: 'Ucraniano', nativeName: 'Українська', flagCode: 'ua' },
  nl: { nameEs: 'Neerlandés', nativeName: 'Nederlands', flagCode: 'nl' },
  pl: { nameEs: 'Polaco', nativeName: 'Polski', flagCode: 'pl' },
  ja: { nameEs: 'Japonés', nativeName: '日本語', flagCode: 'jp' },
  ko: { nameEs: 'Coreano', nativeName: '한국어', flagCode: 'kr' },
  hi: { nameEs: 'Hindi', nativeName: 'हिन्दी', flagCode: 'in' },
  tr: { nameEs: 'Turco', nativeName: 'Türkçe', flagCode: 'tr' },
  sv: { nameEs: 'Sueco', nativeName: 'Svenska', flagCode: 'se' },
  no: { nameEs: 'Noruego', nativeName: 'Norsk', flagCode: 'no' },
  da: { nameEs: 'Danés', nativeName: 'Dansk', flagCode: 'dk' },
  fi: { nameEs: 'Finlandés', nativeName: 'Suomi', flagCode: 'fi' },
  el: { nameEs: 'Griego', nativeName: 'Ελληνικά', flagCode: 'gr' },
  he: { nameEs: 'Hebreo', nativeName: 'עברית', flagCode: 'il' },
  th: { nameEs: 'Tailandés', nativeName: 'ไทย', flagCode: 'th' },
  vi: { nameEs: 'Vietnamita', nativeName: 'Tiếng Việt', flagCode: 'vn' },
  id: { nameEs: 'Indonesio', nativeName: 'Bahasa Indonesia', flagCode: 'id' },
  ms: { nameEs: 'Malayo', nativeName: 'Bahasa Melayu', flagCode: 'my' },
  'ms-Arab': { nameEs: 'Malayo (Jawi)', nativeName: 'بهاس ملايو', flagCode: 'my' },
  tl: { nameEs: 'Filipino / Tagalo', nativeName: 'Tagalog', flagCode: 'ph' },
  cs: { nameEs: 'Checo', nativeName: 'Čeština', flagCode: 'cz' },
  sk: { nameEs: 'Eslovaco', nativeName: 'Slovenčina', flagCode: 'sk' },
  hu: { nameEs: 'Húngaro', nativeName: 'Magyar', flagCode: 'hu' },
  bg: { nameEs: 'Búlgaro', nativeName: 'Български', flagCode: 'bg' },
  hr: { nameEs: 'Croata', nativeName: 'Hrvatski', flagCode: 'hr' },
  sr: { nameEs: 'Serbio', nativeName: 'Српски', flagCode: 'rs' },
  sl: { nameEs: 'Esloveno', nativeName: 'Slovenščina', flagCode: 'si' },
  bs: { nameEs: 'Bosnio', nativeName: 'Bosanski', flagCode: 'ba' },
  mk: { nameEs: 'Macedonio', nativeName: 'Македонски', flagCode: 'mk' },
  sq: { nameEs: 'Albanés', nativeName: 'Shqip', flagCode: 'al' },
  et: { nameEs: 'Estonio', nativeName: 'Eesti', flagCode: 'ee' },
  lv: { nameEs: 'Letón', nativeName: 'Latviešu', flagCode: 'lv' },
  lt: { nameEs: 'Lituano', nativeName: 'Lietuvių', flagCode: 'lt' },
  ltg: { nameEs: 'Latgaliano', flagCode: 'lv' },
  is: { nameEs: 'Islandés', nativeName: 'Íslenska', flagCode: 'is' },
  fo: { nameEs: 'Feroés', nativeName: 'Føroyskt', flagCode: 'fo' },
  ga: { nameEs: 'Irlandés', nativeName: 'Gaeilge', flagCode: 'ie' },
  cy: { nameEs: 'Galés', nativeName: 'Cymraeg', flagCode: 'gb-wls' },
  gd: { nameEs: 'Gaélico escocés', nativeName: 'Gàidhlig', flagCode: 'gb-sct' },
  gv: { nameEs: 'Manés', flagCode: 'im' },
  br: { nameEs: 'Bretón', nativeName: 'Brezhoneg', flagCode: 'fr' },
  oc: { nameEs: 'Occitano', nativeName: 'Occitan', flagCode: 'fr' },
  co: { nameEs: 'Corso', nativeName: 'Corsu', flagCode: 'fr' },
  be: { nameEs: 'Bielorruso', nativeName: 'Беларуская', flagCode: 'by' },
  lb: { nameEs: 'Luxemburgués', nativeName: 'Lëtzebuergesch', flagCode: 'lu' },
  fy: { nameEs: 'Frisio', nativeName: 'Frysk', flagCode: 'nl' },
  li: { nameEs: 'Limburgués', flagCode: 'nl' },
  mt: { nameEs: 'Maltés', nativeName: 'Malti', flagCode: 'mt' },
  fa: { nameEs: 'Persa (Farsi)', nativeName: 'فارسی', flagCode: 'ir' },
  prs: { nameEs: 'Darí', nativeName: 'دری', flagCode: 'af' },
  ps: { nameEs: 'Pastún', nativeName: 'پښتو', flagCode: 'af' },
  ur: { nameEs: 'Urdu', nativeName: 'اردو', flagCode: 'pk' },
  sd: { nameEs: 'Sindhi', nativeName: 'سنڌي', flagCode: 'pk' },
  pa: { nameEs: 'Panyabí', nativeName: 'ਪੰਜਾਬੀ', flagCode: 'in' },
  'pa-Arab': { nameEs: 'Panyabí (Shahmukhi)', nativeName: 'پنجابی', flagCode: 'pk' },
  bn: { nameEs: 'Bengalí', nativeName: 'বাংলা', flagCode: 'bd' },
  ta: { nameEs: 'Tamil', nativeName: 'தமிழ்', flagCode: 'in' },
  te: { nameEs: 'Telugu', nativeName: 'తెలుగు', flagCode: 'in' },
  ml: { nameEs: 'Malayalam', nativeName: 'മലയാളം', flagCode: 'in' },
  kn: { nameEs: 'Canarés', nativeName: 'ಕನ್ನಡ', flagCode: 'in' },
  gu: { nameEs: 'Gujarati', nativeName: 'ગુજરાતી', flagCode: 'in' },
  mr: { nameEs: 'Maratí', nativeName: 'मराठी', flagCode: 'in' },
  as: { nameEs: 'Asamés', nativeName: 'অসমীয়া', flagCode: 'in' },
  awa: { nameEs: 'Avadhi', flagCode: 'in' },
  bho: { nameEs: 'Bhoyapurí', flagCode: 'in' },
  doi: { nameEs: 'Dogri', flagCode: 'in' },
  gom: { nameEs: 'Konkaní', flagCode: 'in' },
  kha: { nameEs: 'Khasi', flagCode: 'in' },
  lus: { nameEs: 'Mizo', flagCode: 'in' },
  mai: { nameEs: 'Maithili', flagCode: 'in' },
  'mni-Mtei': { nameEs: 'Meiteilon (Manipuri)', flagCode: 'in' },
  or: { nameEs: 'Oriya', flagCode: 'in' },
  sa: { nameEs: 'Sánscrito', flagCode: 'in' },
  tcy: { nameEs: 'Tulu', flagCode: 'in' },
  trp: { nameEs: 'Kokborok', flagCode: 'in' },
  ne: { nameEs: 'Nepalí', nativeName: 'नेपाली', flagCode: 'np' },
  new: { nameEs: 'Newari', flagCode: 'np' },
  si: { nameEs: 'Cingalés', nativeName: 'සිංහල', flagCode: 'lk' },
  dv: { nameEs: 'Divehi', flagCode: 'mv' },
  dz: { nameEs: 'Dzongkha', flagCode: 'bt' },
  my: { nameEs: 'Birmano', nativeName: 'မြန်မာ', flagCode: 'mm' },
  shn: { nameEs: 'Shan', flagCode: 'mm' },
  kac: { nameEs: 'Jingpo', flagCode: 'mm' },
  cnh: { nameEs: 'Hakha Chin', flagCode: 'mm' },
  km: { nameEs: 'Camboyano (Jemer)', nativeName: 'ខ្មែរ', flagCode: 'kh' },
  lo: { nameEs: 'Lao', nativeName: 'ລາວ', flagCode: 'la' },
  hmn: { nameEs: 'Hmong', flagCode: 'la' },
  ka: { nameEs: 'Georgiano', nativeName: 'ქართული', flagCode: 'ge' },
  xmf: { nameEs: 'Mingreliano', flagCode: 'ge' },
  ab: { nameEs: 'Abjasio', flagCode: 'ge' },
  os: { nameEs: 'Osetio', flagCode: 'ge' },
  hy: { nameEs: 'Armenio', nativeName: 'Հայերեն', flagCode: 'am' },
  az: { nameEs: 'Azerí', nativeName: 'Azərbaycan', flagCode: 'az' },
  kk: { nameEs: 'Kazajo', nativeName: 'Қазақ', flagCode: 'kz' },
  uz: { nameEs: 'Uzbeko', nativeName: 'Oʻzbek', flagCode: 'uz' },
  ky: { nameEs: 'Kirguís', nativeName: 'Кыргызча', flagCode: 'kg' },
  tg: { nameEs: 'Tayiko', nativeName: 'Тоҷикӣ', flagCode: 'tj' },
  tk: { nameEs: 'Turcomano', nativeName: 'Türkmen', flagCode: 'tm' },
  mn: { nameEs: 'Mongol', nativeName: 'Монгол', flagCode: 'mn' },
  ug: { nameEs: 'Uigur', nativeName: 'ئۇيغۇرچە', flagCode: 'cn' },
  bo: { nameEs: 'Tibetano', flagCode: 'cn' },
  tt: { nameEs: 'Tártaro', flagCode: 'ru' },
  ba: { nameEs: 'Baskir', flagCode: 'ru' },
  ce: { nameEs: 'Checheno', flagCode: 'ru' },
  cv: { nameEs: 'Chuvasio', flagCode: 'ru' },
  av: { nameEs: 'Avar', flagCode: 'ru' },
  bua: { nameEs: 'Buriato', flagCode: 'ru' },
  kv: { nameEs: 'Komi', flagCode: 'ru' },
  chm: { nameEs: 'Mari de las praderas', flagCode: 'ru' },
  sah: { nameEs: 'Yakuto', flagCode: 'ru' },
  tyv: { nameEs: 'Tuvano', flagCode: 'ru' },
  udm: { nameEs: 'Udmurto', flagCode: 'ru' },
  crh: { nameEs: 'Tártaro de Crimea', flagCode: 'ua' },
  ku: { nameEs: 'Kurdo (kurmanyi)', flagCode: 'iq' },
  ckb: { nameEs: 'Kurdo (sorani)', flagCode: 'iq' },
  bal: { nameEs: 'Baluchí', flagCode: 'pk' },
  af: { nameEs: 'Afrikáans', nativeName: 'Afrikaans', flagCode: 'za' },
  zu: { nameEs: 'Zulú', flagCode: 'za' },
  xh: { nameEs: 'Xhosa', flagCode: 'za' },
  ts: { nameEs: 'Tsonga', flagCode: 'za' },
  ve: { nameEs: 'Venda', flagCode: 'za' },
  nr: { nameEs: 'Ndebele del sur', flagCode: 'za' },
  nso: { nameEs: 'Sepedi', flagCode: 'za' },
  st: { nameEs: 'Sesotho', flagCode: 'ls' },
  tn: { nameEs: 'Setswana', flagCode: 'bw' },
  ss: { nameEs: 'Swati', flagCode: 'sz' },
  sw: { nameEs: 'Suajili', nativeName: 'Kiswahili', flagCode: 'ke' },
  luo: { nameEs: 'Luo', flagCode: 'ke' },
  am: { nameEs: 'Amhárico', nativeName: 'አማርኛ', flagCode: 'et' },
  om: { nameEs: 'Oromo', flagCode: 'et' },
  aa: { nameEs: 'Afar', flagCode: 'et' },
  ti: { nameEs: 'Tigriña', flagCode: 'er' },
  so: { nameEs: 'Somalí', flagCode: 'so' },
  ha: { nameEs: 'Hausa', flagCode: 'ng' },
  yo: { nameEs: 'Yoruba', flagCode: 'ng' },
  ig: { nameEs: 'Igbo', flagCode: 'ng' },
  kr: { nameEs: 'Kanuri', flagCode: 'ng' },
  tiv: { nameEs: 'Tiv', flagCode: 'ng' },
  ff: { nameEs: 'Fulani', flagCode: 'sn' },
  wo: { nameEs: 'Wolof', flagCode: 'sn' },
  bm: { nameEs: 'Bambara', flagCode: 'ml' },
  'bm-Nkoo': { nameEs: 'N’Ko', flagCode: 'gn' },
  sus: { nameEs: 'Susu', flagCode: 'gn' },
  kri: { nameEs: 'Krio', flagCode: 'sl' },
  dyu: { nameEs: 'Diula', flagCode: 'ci' },
  bci: { nameEs: 'Baoulé', flagCode: 'ci' },
  ee: { nameEs: 'Ewé', flagCode: 'gh' },
  ak: { nameEs: 'Twi / Akan', flagCode: 'gh' },
  gaa: { nameEs: 'Ga', flagCode: 'gh' },
  fon: { nameEs: 'Fon', flagCode: 'bj' },
  ln: { nameEs: 'Lingala', flagCode: 'cd' },
  kg: { nameEs: 'Kikongo', flagCode: 'cd' },
  ktu: { nameEs: 'Kituba', flagCode: 'cd' },
  lua: { nameEs: 'Chiluba', flagCode: 'cd' },
  rw: { nameEs: 'Kinyarwanda', flagCode: 'rw' },
  rn: { nameEs: 'Kirundi', flagCode: 'bi' },
  cgg: { nameEs: 'Kiga', flagCode: 'ug' },
  lg: { nameEs: 'Luganda', flagCode: 'ug' },
  ach: { nameEs: 'Acholi', flagCode: 'ug' },
  alz: { nameEs: 'Alur', flagCode: 'ug' },
  din: { nameEs: 'Dinka', flagCode: 'ss' },
  nus: { nameEs: 'Nuer', flagCode: 'ss' },
  ny: { nameEs: 'Chichewa', flagCode: 'mw' },
  tum: { nameEs: 'Tumbuka', flagCode: 'mw' },
  bem: { nameEs: 'Bemba', flagCode: 'zm' },
  sn: { nameEs: 'Shona', flagCode: 'zw' },
  'ndc-ZW': { nameEs: 'Ndau', flagCode: 'zw' },
  sg: { nameEs: 'Sango', flagCode: 'cf' },
  mg: { nameEs: 'Malgache', flagCode: 'mg' },
  crs: { nameEs: 'Criollo seychellense', flagCode: 'sc' },
  mfe: { nameEs: 'Criollo mauriciano', flagCode: 'mu' },
  ber: { nameEs: 'Tamazight (Tifinagh)', flagCode: 'ma' },
  'ber-Latn': { nameEs: 'Tamazight (Latino)', flagCode: 'ma' },
  fur: { nameEs: 'Friulano', flagCode: 'it' },
  lij: { nameEs: 'Ligur', flagCode: 'it' },
  lmo: { nameEs: 'Lombardo', flagCode: 'it' },
  scn: { nameEs: 'Siciliano', flagCode: 'it' },
  vec: { nameEs: 'Véneto', flagCode: 'it' },
  szl: { nameEs: 'Silesiano', flagCode: 'pl' },
  hrx: { nameEs: 'Hunsrik', flagCode: 'de' },
  hsb: { nameEs: 'Alto sorabo', flagCode: 'de' },
  rom: { nameEs: 'Romaní', flagCode: 'eu' },
  yi: { nameEs: 'Yidis', flagCode: 'il' },
  eo: { nameEs: 'Esperanto', nativeName: 'Esperanto', flagCode: 'esperanto' },
  la: { nameEs: 'Latín', nativeName: 'Latina', flagCode: 'roman' },
  ht: { nameEs: 'Criollo haitiano', nativeName: 'Kreyòl ayisyen', flagCode: 'ht' },
  jam: { nameEs: 'Patois jamaicano', flagCode: 'jm' },
  pap: { nameEs: 'Papiamento', flagCode: 'cw' },
  gn: { nameEs: 'Guaraní', nativeName: 'Avañe’ẽ', flagCode: 'py' },
  qu: { nameEs: 'Quechua', nativeName: 'Runasimi', flagCode: 'pe' },
  ay: { nameEs: 'Aimara', flagCode: 'bo' },
  nhe: { nameEs: 'Náhuatl', flagCode: 'mx' },
  zap: { nameEs: 'Zapoteco', flagCode: 'mx' },
  kl: { nameEs: 'Kalaallisut (Groenlandés)', flagCode: 'gl' },
  iu: { nameEs: 'Inuktut (silabario)', flagCode: 'ca' },
  'iu-Latn': { nameEs: 'Inuktut (latino)', flagCode: 'ca' },
  jv: { nameEs: 'Javanés', flagCode: 'id' },
  su: { nameEs: 'Sundanés', flagCode: 'id' },
  ace: { nameEs: 'Achenés', flagCode: 'id' },
  ban: { nameEs: 'Balinés', flagCode: 'id' },
  btx: { nameEs: 'Batak Karo', flagCode: 'id' },
  bts: { nameEs: 'Batak Simalungun', flagCode: 'id' },
  bbc: { nameEs: 'Batak Toba', flagCode: 'id' },
  bew: { nameEs: 'Betawi', flagCode: 'id' },
  bjn: { nameEs: 'Banjar', flagCode: 'id' },
  mad: { nameEs: 'Madurés', flagCode: 'id' },
  mak: { nameEs: 'Makassar', flagCode: 'id' },
  min: { nameEs: 'Minangkabau', flagCode: 'id' },
  iba: { nameEs: 'Iban', flagCode: 'my' },
  tet: { nameEs: 'Tetun', flagCode: 'tl' },
  ceb: { nameEs: 'Cebuano', flagCode: 'ph' },
  hil: { nameEs: 'Hiligaynon', flagCode: 'ph' },
  ilo: { nameEs: 'Ilocano', flagCode: 'ph' },
  bik: { nameEs: 'Bikol', flagCode: 'ph' },
  pag: { nameEs: 'Pangasinán', flagCode: 'ph' },
  pam: { nameEs: 'Kapampangan', flagCode: 'ph' },
  war: { nameEs: 'Waray', flagCode: 'ph' },
  haw: { nameEs: 'Hawaiano', flagCode: 'us' },
  sm: { nameEs: 'Samoano', flagCode: 'ws' },
  mi: { nameEs: 'Maorí', flagCode: 'nz' },
  fj: { nameEs: 'Fiyiano', flagCode: 'fj' },
  to: { nameEs: 'Tongano', flagCode: 'to' },
  ty: { nameEs: 'Tahitiano', flagCode: 'pf' },
  ch: { nameEs: 'Chamorro', flagCode: 'gu' },
  chk: { nameEs: 'Chuukés', flagCode: 'fm' },
  tpi: { nameEs: 'Tok Pisin', flagCode: 'pg' },
  mh: { nameEs: 'Marshalés', flagCode: 'mh' },
  hak: { nameEs: 'Hakka', flagCode: 'tw' },
  hsn: { nameEs: 'Xiang', flagCode: 'cn' },
  nan: { nameEs: 'Min Nan', flagCode: 'tw' },
  tlh: { nameEs: 'Klingon (tlhIngan Hol)', nativeName: 'tlhIngan Hol', flagCode: 'klingon' },
  sjn: { nameEs: 'Élfico (Sindarin)', nativeName: 'Edhellen', flagCode: 'elvish' },
  vul: { nameEs: 'Vulcano (Vuhlkansu)', nativeName: 'Vuhlkansu', flagCode: 'vulcan' },
  'x-navi': { nameEs: "Na'vi (Pandora)", nativeName: "Na'vi", flagCode: 'navi' },
  'x-belter': { nameEs: 'Belter Creole (Lang Belta)', nativeName: 'Lang Belta', flagCode: 'belter' },
  'x-mandoa': { nameEs: "Mando'a (Mandaloriano)", nativeName: "Mando'a", flagCode: 'mandoa' },
  'x-valyrian': { nameEs: 'Alto Valyrio', nativeName: 'Valyrio Māzis', flagCode: 'valyrian' },
  'x-dothraki': { nameEs: 'Dothraki', nativeName: 'Dothraki', flagCode: 'dothraki' },
  'x-yoda': { nameEs: 'Maestro Yoda (Yodish)', nativeName: 'Yodish', flagCode: 'yoda' },
  'x-gungan': { nameEs: 'Jar Jar Binks (Gungan)', nativeName: 'Gungan Basic', flagCode: 'gungan' },
  grc: { nameEs: 'Griego antiguo', nativeName: 'Ἀρχαία Ἑλληνική', flagCode: 'ancient-greek' },
  'x-egyptian': { nameEs: 'Jeroglíficos egipcios', nativeName: '𓂋𓏤𓈖𓆎𓅓𓏏𓊖', flagCode: 'egyptian' },
  'x-maya': { nameEs: 'Jeroglíficos mayas', nativeName: 'Maya Ts’íib', flagCode: 'maya' },
};

export function normalizeLanguageCode(rawCode: string): string {
  const trimmed = rawCode.trim();
  if (!trimmed) return 'es';
  const lower = trimmed.toLowerCase();
  if (CODE_ALIASES[lower]) return CODE_ALIASES[lower];
  if (LANGUAGE_CATALOG[trimmed]) return trimmed;
  // Try exact lowercase lookup
  const exactKey = Object.keys(LANGUAGE_CATALOG).find((k) => k.toLowerCase() === lower);
  return exactKey ?? trimmed;
}

export function getLanguageMeta(code: string, fallbackName?: string): LanguageItem {
  const normalized = normalizeLanguageCode(code);
  const catalog = LANGUAGE_CATALOG[normalized];
  const label = catalog?.nameEs ?? (fallbackName ? capitalizeFirst(fallbackName) : normalized);
  return {
    code: normalized,
    label,
    nativeName: catalog?.nativeName,
    flagCode: catalog?.flagCode ?? null,
    popular: POPULAR_LANGUAGE_CODES.includes(normalized),
  };
}

function capitalizeFirst(text: string): string {
  const clean = text.trim();
  if (!clean) return clean;
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export function getDefaultLanguageList(): LanguageItem[] {
  const popularSet = new Set(POPULAR_LANGUAGE_CODES);
  const items = Object.keys(LANGUAGE_CATALOG).map((code) => ({
    ...getLanguageMeta(code),
    popular: popularSet.has(code),
  }));
  return sortLanguages(items);
}

/**
 * Merges live options discovered from Google Translate's hidden `.goog-te-combo`
 * `<select>` element with our flag/name catalog so every world language Google
 * supports appears with a flag in front of its name.
 */
export function mergeWithGoogleOptions(
  domOptions: Array<{ code: string; label: string }>
): LanguageItem[] {
  const map = new Map<string, LanguageItem>();
  // Always keep Spanish first as the native reset language
  map.set('es', getLanguageMeta('es'));

  for (const opt of domOptions) {
    const raw = opt.code.trim();
    if (!raw || raw.toLowerCase() === 'auto') continue;
    const normalized = normalizeLanguageCode(raw);
    const meta = getLanguageMeta(normalized, opt.label);
    const existing = map.get(normalized);
    if (!existing) {
      map.set(normalized, {
        ...meta,
        code: raw, // preserve exact value expected by Google's <select>
        popular: POPULAR_LANGUAGE_CODES.includes(normalized),
      });
    }
  }

  // Always keep constructed, fictional, and ancient rare languages available
  const pinnedConlangs = RARE_LANGUAGE_CODES;
  for (const conlangCode of pinnedConlangs) {
    if (!map.has(conlangCode)) {
      map.set(conlangCode, getLanguageMeta(conlangCode));
    }
  }

  // If Google hasn't injected options yet, fall back to our full catalog
  if (map.size <= pinnedConlangs.length + 1) {
    return getDefaultLanguageList();
  }

  return sortLanguages(Array.from(map.values()));
}

function sortLanguages(items: LanguageItem[]): LanguageItem[] {
  return [...items].sort((a, b) => {
    if (a.code === 'es') return -1;
    if (b.code === 'es') return 1;
    return a.label.localeCompare(b.label, 'es', { sensitivity: 'base' });
  });
}

function stripDiacritics(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function filterLanguages(items: LanguageItem[], query: string): LanguageItem[] {
  const clean = stripDiacritics(query.trim());
  if (!clean) return items;
  return items.filter((item) => {
    const label = stripDiacritics(item.label);
    const native = item.nativeName ? stripDiacritics(item.nativeName) : '';
    const code = item.code.toLowerCase();
    return label.includes(clean) || native.includes(clean) || code.includes(clean);
  });
}

export function parseGoogTransCookie(cookieStr: string): string {
  if (!cookieStr) return 'es';
  const match = cookieStr.match(/(?:^|;\s*)googtrans=([^;]+)/);
  if (!match) return 'es';
  const decoded = decodeURIComponent(match[1]);
  const parts = decoded.split('/').filter(Boolean);
  if (parts.length >= 2) {
    return normalizeLanguageCode(parts[1]);
  }
  return 'es';
}

export function buildGoogTransCookieValue(targetCode: string, sourceCode = 'es'): string {
  const normalized = normalizeLanguageCode(targetCode);
  if (!targetCode || normalized === sourceCode) return '';
  return `/${sourceCode}/${targetCode.trim()}`;
}

/* -------------------------------------------------------------------------- */
/* Browser-only Google Translate controller                                    */
/* -------------------------------------------------------------------------- */

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    __rpGoogleTranslatePatched?: boolean;
    google?: {
      translate?: {
        TranslateElement?: new (
          options: {
            pageLanguage: string;
            autoDisplay?: boolean;
            multilanguagePage?: boolean;
            layout?: number;
          },
          elementId: string
        ) => unknown;
      };
    };
  }
}

const GT_CONTAINER_ID = 'google_translate_element';
const GT_SCRIPT_ID = 'rp-google-translate-script';
const GT_SOURCE_LANG = 'es';

/**
 * Guards React 19 DOM reconciliation against Google Translate wrapping text
 * nodes in `<font>` tags (prevents NotFoundError on removeChild/insertBefore).
 */
export function installGoogleTranslateReactPatch(): void {
  if (typeof window === 'undefined' || typeof Node === 'undefined') return;
  if (window.__rpGoogleTranslatePatched) return;
  window.__rpGoogleTranslatePatched = true;

  const originalRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(child: T): T {
    if (child && child.parentNode !== this) {
      return child;
    }
    return originalRemoveChild.call(this, child) as T;
  };

  const originalInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(
    newNode: T,
    referenceNode: Node | null
  ): T {
    if (referenceNode && referenceNode.parentNode !== this) {
      return originalInsertBefore.call(this, newNode, null) as T;
    }
    return originalInsertBefore.call(this, newNode, referenceNode) as T;
  };
}

function setGoogTransCookie(value: string): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const host = window.location.hostname;
  const expires = value ? '' : '; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  const cookieVal = value || '';

  document.cookie = `googtrans=${cookieVal}; path=/${expires}`;
  if (host && host !== 'localhost' && !/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    document.cookie = `googtrans=${cookieVal}; path=/; domain=${host}${expires}`;
    const parts = host.split('.');
    if (parts.length >= 2) {
      const rootDomain = '.' + parts.slice(-2).join('.');
      document.cookie = `googtrans=${cookieVal}; path=/; domain=${rootDomain}${expires}`;
    }
  }
}

export function getActiveGoogleLanguage(): string {
  if (typeof document === 'undefined') return 'es';
  const combo = document.querySelector<HTMLSelectElement>('.goog-te-combo');
  if (combo && combo.value) {
    return normalizeLanguageCode(combo.value);
  }
  return parseGoogTransCookie(document.cookie);
}

export function readGoogleComboOptions(): Array<{ code: string; label: string }> {
  if (typeof document === 'undefined') return [];
  const combo = document.querySelector<HTMLSelectElement>('.goog-te-combo');
  if (!combo) return [];
  const opts: Array<{ code: string; label: string }> = [];
  for (let i = 0; i < combo.options.length; i += 1) {
    const o = combo.options[i];
    if (o.value) {
      opts.push({ code: o.value, label: o.textContent || o.value });
    }
  }
  return opts;
}

const LOCAL_CONLANG_CODES = new Set([
  'tlh',
  'sjn',
  'vul',
  'x-navi',
  'x-belter',
  'x-mandoa',
  'x-valyrian',
  'x-dothraki',
  'x-yoda',
  'x-gungan',
  'grc',
  'x-egyptian',
  'x-maya',
]);

export function applyGoogleTranslateLanguage(
  targetCode: string
):
  | 'applied'
  | 'queued'
  | 'reloading'
  | 'klingon-local'
  | 'elvish-local'
  | 'vulcan-local'
  | 'navi-local'
  | 'belter-local'
  | 'mandoa-local'
  | 'valyrian-local'
  | 'dothraki-local'
  | 'yoda-local'
  | 'gungan-local'
  | 'ancient-greek-local'
  | 'egyptian-local'
  | 'maya-local' {
  if (typeof document === 'undefined') return 'queued';
  installGoogleTranslateReactPatch();

  const normalized = normalizeLanguageCode(targetCode);
  if (LOCAL_CONLANG_CODES.has(normalized)) {
    const combo = document.querySelector<HTMLSelectElement>('.goog-te-combo');
    const googleHasLang = combo
      ? Array.from(combo.options).find(
          (opt) => normalizeLanguageCode(opt.value) === normalized
        )
      : null;
    if (combo && googleHasLang) {
      const cookieVal = buildGoogTransCookieValue(googleHasLang.value, GT_SOURCE_LANG);
      setGoogTransCookie(cookieVal);
      try {
        window.localStorage.setItem('rp_selected_lang', normalized);
      } catch {
        // ignore storage errors
      }
      combo.value = googleHasLang.value;
      combo.dispatchEvent(new Event('change', { bubbles: true }));
      return 'applied';
    }

    // Google Translate does not natively support these constructed languages: clear cookie and use local mode
    setGoogTransCookie('');
    try {
      window.localStorage.setItem('rp_selected_lang', normalized);
    } catch {
      // ignore storage errors
    }
    const isGoogleTranslated =
      document.documentElement.classList.contains('translated-ltr') ||
      document.documentElement.classList.contains('translated-rtl');
    if (isGoogleTranslated) {
      window.location.reload();
      return 'reloading';
    }
    if (normalized === 'sjn') return 'elvish-local';
    if (normalized === 'vul') return 'vulcan-local';
    if (normalized === 'x-navi') return 'navi-local';
    if (normalized === 'x-belter') return 'belter-local';
    if (normalized === 'x-mandoa') return 'mandoa-local';
    if (normalized === 'x-valyrian') return 'valyrian-local';
    if (normalized === 'x-dothraki') return 'dothraki-local';
    if (normalized === 'x-yoda') return 'yoda-local';
    if (normalized === 'x-gungan') return 'gungan-local';
    if (normalized === 'grc') return 'ancient-greek-local';
    if (normalized === 'x-egyptian') return 'egyptian-local';
    if (normalized === 'x-maya') return 'maya-local';
    return 'klingon-local';
  }

  if (normalized === GT_SOURCE_LANG) {
    setGoogTransCookie('');
    try {
      window.localStorage.removeItem('rp_selected_lang');
    } catch {
      // ignore storage errors
    }
    // Try Google's built-in "Show original" button inside its hidden banner iframe
    const bannerFrame = document.querySelector<HTMLIFrameElement>(
      'iframe.goog-te-banner-frame, iframe.skiptranslate'
    );
    const restoreBtn =
      bannerFrame?.contentDocument?.querySelector<HTMLButtonElement>('[id$=".restore"]') ||
      document.querySelector<HTMLButtonElement>('.goog-te-banner-frame [id$=".restore"]');
    if (restoreBtn) {
      restoreBtn.click();
      return 'applied';
    }
    // If Google already modified the DOM into another language, reload cleanly to restore Spanish
    const isTranslated =
      document.documentElement.classList.contains('translated-ltr') ||
      document.documentElement.classList.contains('translated-rtl');
    const combo = document.querySelector<HTMLSelectElement>('.goog-te-combo');
    if (combo) {
      combo.value = '';
      combo.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (isTranslated) {
      window.location.reload();
      return 'reloading';
    }
    return 'applied';
  }

  const cookieVal = buildGoogTransCookieValue(targetCode, GT_SOURCE_LANG);
  setGoogTransCookie(cookieVal);
  try {
    window.localStorage.setItem('rp_selected_lang', targetCode);
  } catch {
    // ignore storage errors
  }

  const combo = document.querySelector<HTMLSelectElement>('.goog-te-combo');
  if (combo) {
    // Match exact option value or alias
    const exactMatch = Array.from(combo.options).find(
      (opt) => opt.value === targetCode || normalizeLanguageCode(opt.value) === normalized
    );
    const valueToSet = exactMatch ? exactMatch.value : targetCode;
    combo.value = valueToSet;
    combo.dispatchEvent(new Event('change', { bubbles: true }));
    return 'applied';
  }
  return 'queued';
}

export function getSavedPreferredLanguage(): string {
  if (typeof window === 'undefined') return 'es';
  const fromCookie = parseGoogTransCookie(document.cookie);
  if (fromCookie !== 'es') return fromCookie;
  try {
    const saved = window.localStorage.getItem('rp_selected_lang');
    if (saved) return normalizeLanguageCode(saved);
  } catch {
    // ignore storage errors
  }
  return 'es';
}

export function loadGoogleTranslateElement(
  onOptionsReady: (options: Array<{ code: string; label: string }>) => void,
  onError?: () => void
): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }
  installGoogleTranslateReactPatch();

  let cancelled = false;
  let pollTimer: number | null = null;
  let attempts = 0;

  const startPolling = () => {
    const tick = () => {
      if (cancelled) return;
      const opts = readGoogleComboOptions();
      if (opts.length > 0) {
        onOptionsReady(opts);
        // Apply any saved preference if user selected before Google finished loading
        const saved = getSavedPreferredLanguage();
        if (saved !== 'es' && !LOCAL_CONLANG_CODES.has(saved)) {
          const combo = document.querySelector<HTMLSelectElement>('.goog-te-combo');
          if (combo && normalizeLanguageCode(combo.value) !== saved) {
            applyGoogleTranslateLanguage(saved);
          }
        }
        return;
      }
      attempts += 1;
      if (attempts < 40) {
        pollTimer = window.setTimeout(tick, 250);
      } else {
        onError?.();
      }
    };
    tick();
  };

  // Mount hidden container directly under body so React reconciliation never touches it
  let container = document.getElementById(GT_CONTAINER_ID);
  if (!container) {
    container = document.createElement('div');
    container.id = GT_CONTAINER_ID;
    container.setAttribute('aria-hidden', 'true');
    container.className = 'notranslate';
    document.body.appendChild(container);
  }

  // Already loaded?
  const existingOpts = readGoogleComboOptions();
  if (existingOpts.length > 0) {
    onOptionsReady(existingOpts);
    return () => {
      cancelled = true;
    };
  }

  const initWidget = () => {
    if (cancelled) return;
    if (window.google?.translate?.TranslateElement) {
      try {
        if (container && container.childElementCount === 0) {
          new window.google.translate.TranslateElement(
            {
              pageLanguage: GT_SOURCE_LANG,
              autoDisplay: false,
              multilanguagePage: true,
            },
            GT_CONTAINER_ID
          );
        }
        startPolling();
      } catch {
        onError?.();
      }
    }
  };

  window.googleTranslateElementInit = initWidget;

  const existingScript = document.getElementById(GT_SCRIPT_ID) as HTMLScriptElement | null;
  if (existingScript) {
    if (window.google?.translate?.TranslateElement) {
      initWidget();
    } else {
      startPolling();
    }
  } else {
    const script = document.createElement('script');
    script.id = GT_SCRIPT_ID;
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    script.onerror = () => {
      if (!cancelled) onError?.();
    };
    document.head.appendChild(script);
    startPolling();
  }

  return () => {
    cancelled = true;
    if (pollTimer !== null) {
      window.clearTimeout(pollTimer);
    }
  };
}
