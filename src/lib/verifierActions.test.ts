import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VERIFIER_DEFAULT_WHATSAPP_MESSAGE,
  VERIFIER_SECOND_TAB_DELAY_MS,
  buildVerifierLaunchTargets,
  buildVerifierReportStatements,
  buildVerifierWhatsAppUrl,
  extractPastedImageSource,
  formatWhatsAppReplyCaption,
  isFullPageScreenshotProof,
  isWhatsAppReplyProof,
  isWhatsAppSentProof,
  normalizeSpanishWaDigits,
  openVerifierTabs,
  stripProofInternalPrefix,
} from './verifierActions';

test('default verifier WhatsApp message asks about visits and particular status', () => {
  assert.equal(
    VERIFIER_DEFAULT_WHATSAPP_MESSAGE,
    'Hola, ¿se puede visitar? ¿Es particular?'
  );
});

test('normalizeSpanishWaDigits formats Spanish and international phone numbers', () => {
  assert.equal(normalizeSpanishWaDigits('612 345 678'), '34612345678');
  assert.equal(normalizeSpanishWaDigits('+34 612-345-678'), '34612345678');
  assert.equal(normalizeSpanishWaDigits('0034 963 000 111'), '34963000111');
  assert.equal(normalizeSpanishWaDigits('447911123456'), '447911123456');
  assert.equal(normalizeSpanishWaDigits(''), '');
  assert.equal(normalizeSpanishWaDigits('sin telefono'), '');
});

test('buildVerifierWhatsAppUrl encodes default message and rejects empty phone', () => {
  assert.equal(buildVerifierWhatsAppUrl(''), '');
  const url = buildVerifierWhatsAppUrl('612 345 678');
  assert.equal(
    url,
    `https://web.whatsapp.com/send?phone=34612345678&text=${encodeURIComponent(
      VERIFIER_DEFAULT_WHATSAPP_MESSAGE
    )}`
  );
});

test('buildVerifierLaunchTargets sanitizes unsafe URLs and preserves valid ones', () => {
  const safe = buildVerifierLaunchTargets({
    listingUrl: 'https://www.idealista.com/inmueble/123456/',
    phoneFull: '699 111 222',
  });
  assert.equal(safe.adUrl, 'https://www.idealista.com/inmueble/123456/');
  assert.match(safe.waUrl, /^https:\/\/web\.whatsapp\.com\/send\?phone=34699111222&text=/);
  assert.equal(safe.message, VERIFIER_DEFAULT_WHATSAPP_MESSAGE);

  const unsafe = buildVerifierLaunchTargets({
    listingUrl: 'javascript:alert(1)',
    phoneFull: '699111222',
  });
  assert.equal(unsafe.adUrl, '');
  assert.ok(unsafe.waUrl.length > 0);
});

test('isFullPageScreenshotProof matches PNG full-page, retired, and PDF proofs', () => {
  assert.equal(
    isFullPageScreenshotProof({ kind: 'completa', dataUrl: 'data:image/png;base64,abc' }),
    true
  );
  assert.equal(
    isFullPageScreenshotProof({ kind: 'anuncio_retirado', dataUrl: 'data:image/png;base64,abc' }),
    true
  );
  assert.equal(
    isFullPageScreenshotProof({
      kind: 'pagina_completa_pdf',
      dataUrl: 'data:application/pdf;base64,abc',
    }),
    true
  );
  assert.equal(
    isFullPageScreenshotProof({
      kind: 'whatsapp_conversacion',
      dataUrl: 'data:image/png;base64,abc',
    }),
    false
  );
  assert.equal(
    isFullPageScreenshotProof({ kind: 'foto_inmueble', dataUrl: 'data:image/jpeg;base64,abc' }),
    false
  );
});

test('openVerifierTabs opens listing webpage and WhatsApp simultaneously', () => {
  assert.equal(VERIFIER_SECOND_TAB_DELAY_MS, 0);
  const opened: string[] = [];
  let reportedBlocked: boolean | null = null;
  const origWindow = (globalThis as { window?: unknown }).window;

  (globalThis as { window?: unknown }).window = {
    open(url: string) {
      opened.push(url);
      if (url.includes('web.whatsapp.com')) return null; // simulate blocked 2nd tab
      return { opener: {} };
    },
    setTimeout() {
      throw new Error('Should not schedule a delay when launching simultaneously');
    },
  };

  try {
    const res = openVerifierTabs(
      {
        adUrl: 'https://www.idealista.com/inmueble/123456/',
        waUrl: 'https://web.whatsapp.com/send?phone=34699111222&text=Hola',
        message: 'Hola',
      },
      {
        onWaResult: (blocked) => {
          reportedBlocked = blocked;
        },
      }
    );

    assert.equal(res.adOpened, true);
    assert.equal(res.waScheduled, false);
    assert.equal(res.waBlocked, true);
    assert.deepEqual(opened, [
      'https://www.idealista.com/inmueble/123456/',
      'https://web.whatsapp.com/send?phone=34699111222&text=Hola',
    ]);
    assert.equal(reportedBlocked, true);
  } finally {
    (globalThis as { window?: unknown }).window = origWindow;
  }
});

test('extractPastedImageSource detects direct image URLs inside messy pasted text', () => {
  const messy =
    '29/12/26, 9:44 1.91 MB\ncaptura https://cdn.example.com/shots/piso-123.png?token=abc extra';
  assert.deepEqual(extractPastedImageSource(messy), {
    kind: 'image_url',
    url: 'https://cdn.example.com/shots/piso-123.png?token=abc',
  });

  const dataUri = 'data:image/png;base64,iVBORw0KGgo=';
  assert.deepEqual(
    extractPastedImageSource('', `<img src="${dataUri}" alt="capture" />`),
    { kind: 'data_url', url: dataUri }
  );
});

test('extractPastedImageSource recognizes GoFullPage metadata snippet as text, not image URL', () => {
  const snippet = [
    '29/12/26, 9:441.91 MB',
    'screencapture-fotocasa-es-es-alquiler-vivienda-valencia-capital-aire-acondicionado-calefaccion-parking-terraza-trastero-ascensor-amueblado-191729492-d-2026-12-29-09_44_23',
    'https://www.fotocasa.es/es/alquiler/vivienda/valencia-capital/aire-acondicionado-calefaccion-parking-terraza-trastero-ascensor-amueblado/191729492/d',
  ].join('\n');

  assert.deepEqual(extractPastedImageSource(snippet), {
    kind: 'gofullpage_text',
    fileName:
      'screencapture-fotocasa-es-es-alquiler-vivienda-valencia-capital-aire-acondicionado-calefaccion-parking-terraza-trastero-ascensor-amueblado-191729492-d-2026-12-29-09_44_23',
    listingUrl:
      'https://www.fotocasa.es/es/alquiler/vivienda/valencia-capital/aire-acondicionado-calefaccion-parking-terraza-trastero-ascensor-amueblado/191729492/d',
  });
});

test('buildVerifierReportStatements generates listing, WhatsApp sent, and owner reply statements', () => {
  // No relevant proofs -> null
  assert.equal(
    buildVerifierReportStatements([
      {
        kind: 'foto_inmueble',
        dataUrl: 'data:image/jpeg;base64,photo',
        uploadedAt: '2026-12-29T09:44:00.000Z',
        caption: 'salon.jpg',
      },
    ]),
    null
  );

  // Listing + WA sent + WA reply -> all three sections populated
  const replyCaption = formatWhatsAppReplyCaption('respuesta.png');
  assert.equal(stripProofInternalPrefix(replyCaption), 'respuesta.png');
  assert.equal(
    isWhatsAppReplyProof({ kind: 'whatsapp_conversacion', caption: replyCaption }),
    true
  );
  assert.equal(
    isWhatsAppSentProof({ kind: 'whatsapp_conversacion', caption: 'wa.png' }),
    true
  );

  const statements = buildVerifierReportStatements([
    {
      kind: 'completa',
      dataUrl: 'data:image/png;base64,ad',
      uploadedAt: '2026-12-29T09:44:00.000Z',
      caption: 'ad.png',
    },
    {
      kind: 'whatsapp_conversacion',
      dataUrl: 'data:image/png;base64,wa-sent',
      uploadedAt: '2026-12-29T09:46:00.000Z',
      caption: 'wa-enviado.png',
    },
    {
      kind: 'whatsapp_conversacion',
      dataUrl: 'data:image/png;base64,wa-reply',
      uploadedAt: '2026-12-29T10:15:00.000Z',
      caption: replyCaption,
    },
  ]);

  assert.ok(statements?.adSection);
  assert.equal(statements.adSection.proof.dataUrl, 'data:image/png;base64,ad');
  assert.match(statements.adSection.visitedLine, /^Un verificador visitó el anuncio el .+ a las .+\.$/);
  assert.equal(
    statements.adSection.particularLine,
    'Revisó que el anuncio lo había publicado el titular como PARTICULAR.'
  );
  assert.equal(
    statements.adSection.priceLine,
    'Comprobó que el precio que mostramos en el anuncio nosotros ES EL MISMO que el que publicó el propietario en el anuncio.'
  );

  assert.ok(statements?.waSent);
  assert.match(
    statements.waSent.line,
    /^Además, envió un mensaje de saludo, preguntando si era particular y si se podía visitar el .+ a las .+\.$/
  );
  assert.equal(statements.waSent.proof.dataUrl, 'data:image/png;base64,wa-sent');

  assert.ok(statements?.waReply);
  assert.match(
    statements.waReply.line,
    /^Y el .+ a las .+ el propietario respondió\.$/
  );
  assert.equal(statements.waReply.proof.dataUrl, 'data:image/png;base64,wa-reply');

  // Only WhatsApp sent (no reply yet, no ad image)
  const onlyWaSent = buildVerifierReportStatements([
    {
      kind: 'whatsapp_conversacion',
      dataUrl: 'data:image/png;base64,wa-sent',
      uploadedAt: '2026-12-29T09:46:00.000Z',
      caption: 'wa.png',
    },
  ]);
  assert.ok(onlyWaSent);
  assert.equal(onlyWaSent.adSection, null);
  assert.ok(onlyWaSent.waSent);
  assert.equal(onlyWaSent.waReply, null);

  // Price mismatch -> reports real mismatch honestly
  const mismatch = buildVerifierReportStatements(
    [
      {
        kind: 'completa',
        dataUrl: 'data:image/png;base64,ad',
        uploadedAt: '2026-12-29T09:44:00.000Z',
        caption: 'ad.png',
      },
    ],
    { priceMatchesListing: false, listingPriceAtCheck: 1200, newPriceSeen: 1250 }
  );
  assert.ok(mismatch?.adSection);
  assert.match(mismatch.adSection.priceLine, /1250 €\/mes/);
});
