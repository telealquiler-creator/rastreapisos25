import express, { type Request, type Response } from 'express';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const MAX_REDIRECTS = 5;
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const FETCH_TIMEOUT_MS = 12_000;

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isPrivateOrReservedIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === '::' || normalized === '::1') return true;
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // ULA
  if (
    normalized.startsWith('fe8') ||
    normalized.startsWith('fe9') ||
    normalized.startsWith('fea') ||
    normalized.startsWith('feb')
  ) {
    return true; // link-local
  }
  if (normalized.startsWith('::ffff:')) {
    const v4 = normalized.slice(7);
    if (net.isIPv4(v4)) return isPrivateOrReservedIpv4(v4);
  }
  return false;
}

function isBlockedIp(ip: string): boolean {
  const ipVersion = net.isIP(ip);
  if (ipVersion === 4) return isPrivateOrReservedIpv4(ip);
  if (ipVersion === 6) return isPrivateOrReservedIpv6(ip);
  return true;
}

async function assertSafePublicHttpsUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('La URL no tiene un formato válido.');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Por seguridad, solo se permiten enlaces HTTPS.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('No se permiten credenciales incrustadas en la URL.');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    throw new Error('El destino indicado no está permitido.');
  }

  // Literal IP check
  if (net.isIP(host)) {
    if (isBlockedIp(host)) {
      throw new Error('No se permiten direcciones IP privadas o locales.');
    }
    return parsed;
  }

  // Resolve DNS records and reject if any resolved IP is private/reserved
  const records = await dns.lookup(host, { all: true, verbatim: true });
  if (!records.length) {
    throw new Error('No se pudo resolver el dominio indicado.');
  }
  for (const record of records) {
    if (isBlockedIp(record.address)) {
      throw new Error('El dominio apunta a una dirección no permitida.');
    }
  }

  return parsed;
}

function normalizeGoogleCsvUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();

  // Google Sheets published link -> /pub?output=csv
  const pubMatch = trimmed.match(
    /^https:\/\/docs\.google\.com\/spreadsheets\/d\/e\/([A-Za-z0-9_-]+)\/pub(?:html)?(.*)$/
  );
  if (pubMatch) {
    const id = pubMatch[1];
    const tail = pubMatch[2] || '';
    const gidMatch = tail.match(/[?&#]gid=(\d+)/);
    const gidPart = gidMatch ? `&gid=${gidMatch[1]}` : '';
    return `https://docs.google.com/spreadsheets/d/e/${id}/pub?output=csv${gidPart}`;
  }

  // Google Sheets edit/view link -> /export?format=csv
  const sheetMatch = trimmed.match(
    /^https:\/\/docs\.google\.com\/spreadsheets\/d\/([A-Za-z0-9_-]+)(?:\/[^?#]*)?(.*)$/
  );
  if (sheetMatch) {
    const id = sheetMatch[1];
    const tail = sheetMatch[2] || '';
    const gidMatch = tail.match(/[?&#]gid=(\d+)/);
    const gidPart = gidMatch ? `&gid=${gidMatch[1]}` : '';
    return `https://docs.google.com/spreadsheets/d/${id}/export?format=csv${gidPart}`;
  }

  // Google Drive shared file link -> uc?export=download
  const driveMatch = trimmed.match(
    /^https:\/\/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)(?:\/.*)?$/
  );
  if (driveMatch) {
    return `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`;
  }

  return trimmed;
}

function getGoogleSheetXlsxUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  const sheetMatch = trimmed.match(
    /^https:\/\/docs\.google\.com\/spreadsheets\/d\/([A-Za-z0-9_-]+)(?:\/[^?#]*)?(.*)$/
  );
  if (!sheetMatch) return null;
  if (trimmed.includes('/d/e/')) return null;
  return `https://docs.google.com/spreadsheets/d/${sheetMatch[1]}/export?format=xlsx`;
}

function unescapeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function readZipTextEntries(
  zipBuf: Buffer,
  wantedNames: Set<string>
): Map<string, string> {
  const out = new Map<string, string>();
  // Locate End of Central Directory (EOCD)
  let eocdOffset = -1;
  const minOffset = Math.max(0, zipBuf.length - 65558);
  for (let i = zipBuf.length - 22; i >= minOffset; i -= 1) {
    if (zipBuf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return out;

  const cdOffset = zipBuf.readUInt32LE(eocdOffset + 16);
  const cdEntries = zipBuf.readUInt16LE(eocdOffset + 10);
  let pos = cdOffset;

  for (let i = 0; i < cdEntries && pos + 46 <= zipBuf.length; i += 1) {
    if (zipBuf.readUInt32LE(pos) !== 0x02014b50) break;
    const method = zipBuf.readUInt16LE(pos + 10);
    const compSize = zipBuf.readUInt32LE(pos + 20);
    const nameLen = zipBuf.readUInt16LE(pos + 28);
    const extraLen = zipBuf.readUInt16LE(pos + 30);
    const commentLen = zipBuf.readUInt16LE(pos + 32);
    const localHeaderOffset = zipBuf.readUInt32LE(pos + 42);
    const entryName = zipBuf
      .subarray(pos + 46, pos + 46 + nameLen)
      .toString('utf8');
    pos += 46 + nameLen + extraLen + commentLen;

    if (!wantedNames.has(entryName)) continue;
    if (localHeaderOffset + 30 > zipBuf.length) continue;
    if (zipBuf.readUInt32LE(localHeaderOffset) !== 0x04034b50) continue;

    const localNameLen = zipBuf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const compressed = zipBuf.subarray(dataStart, dataStart + compSize);

    let uncompressed: Buffer;
    if (method === 0) {
      uncompressed = compressed;
    } else if (method === 8) {
      uncompressed = zlib.inflateRawSync(compressed);
    } else {
      continue;
    }
    out.set(entryName, uncompressed.toString('utf8'));
  }

  return out;
}

async function fetchGoogleSheetRowHyperlinks(
  xlsxUrl: string
): Promise<Record<string, string>> {
  let currentUrl = await assertSafePublicHttpsUrl(xlsxUrl);
  let buf: Buffer | null = null;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    let upstream: globalThis.Response;
    try {
      upstream = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'RastreaPisos-CSV-Sync/1.0',
        },
      });
    } finally {
      clearTimeout(timer);
    }

    if (upstream.status >= 300 && upstream.status < 400) {
      const location = upstream.headers.get('location');
      if (!location || hop === MAX_REDIRECTS) return {};
      currentUrl = await assertSafePublicHttpsUrl(
        new URL(location, currentUrl).toString()
      );
      continue;
    }

    if (!upstream.ok) return {};
    const arrayBuf = await upstream.arrayBuffer();
    if (arrayBuf.byteLength > MAX_BYTES) return {};
    buf = Buffer.from(arrayBuf);
    break;
  }

  if (!buf) return {};

  const entries = readZipTextEntries(
    buf,
    new Set(['xl/worksheets/sheet1.xml', 'xl/worksheets/_rels/sheet1.xml.rels'])
  );
  const relsXml = entries.get('xl/worksheets/_rels/sheet1.xml.rels');
  const sheetXml = entries.get('xl/worksheets/sheet1.xml');
  if (!relsXml || !sheetXml) return {};

  const relMap = new Map<string, string>();
  const relRegex = /<Relationship\b([^>]+)>/g;
  let relMatch: RegExpExecArray | null;
  while ((relMatch = relRegex.exec(relsXml)) !== null) {
    const attrs = relMatch[1];
    const idMatch = attrs.match(/\bId="([^"]+)"/);
    const targetMatch = attrs.match(/\bTarget="([^"]+)"/);
    if (idMatch && targetMatch) {
      const target = unescapeXmlEntities(targetMatch[1]).trim();
      if (/^https?:\/\//i.test(target)) {
        relMap.set(idMatch[1], target);
      }
    }
  }

  const rowHyperlinks: Record<string, string> = {};
  const fallbackHyperlinks: Record<string, string> = {};
  const linkRegex = /<hyperlink\b([^>]+)>/g;
  let linkMatch: RegExpExecArray | null;
  while ((linkMatch = linkRegex.exec(sheetXml)) !== null) {
    const attrs = linkMatch[1];
    const refMatch = attrs.match(/\bref="([A-Z]+)(\d+)"/);
    const ridMatch = attrs.match(/\br:id="([^"]+)"/);
    if (!refMatch || !ridMatch) continue;
    const url = relMap.get(ridMatch[1]);
    if (!url) continue;
    const col = refMatch[1];
    const rowNum = refMatch[2];
    if (col === 'C') {
      rowHyperlinks[rowNum] = url;
    } else if (!/wa\.me|whatsapp\.com/i.test(url) && !fallbackHyperlinks[rowNum]) {
      fallbackHyperlinks[rowNum] = url;
    }
  }

  for (const [rowNum, url] of Object.entries(fallbackHyperlinks)) {
    if (!rowHyperlinks[rowNum]) {
      rowHyperlinks[rowNum] = url;
    }
  }

  return rowHyperlinks;
}

async function fetchCsvWithSafeRedirects(startUrl: string): Promise<{
  csv: string;
  resolvedUrl: string;
  bytes: number;
}> {
  let currentUrl = await assertSafePublicHttpsUrl(startUrl);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    let upstream: globalThis.Response;
    try {
      upstream = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          Accept: 'text/csv, text/plain, */*;q=0.5',
          'User-Agent': 'RastreaPisos-CSV-Sync/1.0',
          'Cache-Control': 'no-cache',
        },
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Tiempo de espera agotado al leer la URL de origen.');
      }
      throw new Error('No se pudo conectar con la URL del listado.');
    } finally {
      clearTimeout(timer);
    }

    if (upstream.status >= 300 && upstream.status < 400) {
      const location = upstream.headers.get('location');
      if (!location) {
        throw new Error('La URL redirigió sin indicar destino.');
      }
      if (hop === MAX_REDIRECTS) {
        throw new Error('Demasiadas redirecciones al leer el archivo CSV.');
      }
      const nextUrl = new URL(location, currentUrl).toString();
      currentUrl = await assertSafePublicHttpsUrl(nextUrl);
      continue;
    }

    if (!upstream.ok) {
      if (upstream.status === 401 || upstream.status === 403) {
        throw new Error(
          'No hay permiso para leer esa URL. Si es una hoja de Google Sheets, compártela como «Cualquier persona con el enlace» (lector) o usa «Publicar en la web → CSV».'
        );
      }
      throw new Error(`La URL devolvió un error HTTP ${upstream.status}.`);
    }

    const contentLength = Number(upstream.headers.get('content-length') || 0);
    if (contentLength > MAX_BYTES) {
      throw new Error('El archivo CSV supera el límite máximo permitido (5 MB).');
    }

    // Stream response safely with byte cap
    const reader = upstream.body?.getReader();
    if (!reader) {
      throw new Error('La respuesta del servidor remoto llegó vacía.');
    }
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BYTES) {
        await reader.cancel();
        throw new Error('El archivo CSV supera el límite máximo permitido (5 MB).');
      }
      chunks.push(value);
    }

    const merged = Buffer.concat(chunks);
    const csvText = merged.toString('utf8');
    const trimmedStart = csvText.trimStart().slice(0, 300).toLowerCase();
    const contentType = (upstream.headers.get('content-type') || '').toLowerCase();

    if (
      contentType.includes('text/html') ||
      trimmedStart.startsWith('<!doctype html') ||
      trimmedStart.startsWith('<html')
    ) {
      throw new Error(
        'La URL devolvió una página HTML en vez de un CSV. Si es Google Sheets o Drive, asegúrate de que sea público («Cualquier persona con el enlace») o usa el enlace de «Publicar en la web → CSV».'
      );
    }

    return {
      csv: csvText,
      resolvedUrl: currentUrl.toString(),
      bytes: totalBytes,
    };
  }

  throw new Error('No se pudo leer el archivo CSV.');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req: Request, res: Response, next) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  const SERVER_STORE_CATALOG: Record<
    string,
    {
      name: string;
      unitAmountCents: number;
      stackable: boolean;
      credits?: number;
      grantsPremium?: boolean;
    }
  > = {
    single_listing: {
      name: 'Desbloqueo individual de anuncio',
      unitAmountCents: 99,
      stackable: false,
    },
    verified_pack: {
      name: 'Pack de anuncios verificados hoy',
      unitAmountCents: 0,
      stackable: false,
    },
    access_1d: {
      name: 'Acceso a todos los contactos (1 día) RastreaPisos',
      unitAmountCents: 300,
      stackable: false,
      grantsPremium: true,
    },
    access_7d: {
      name: 'Acceso a todos los contactos (7 días) RastreaPisos',
      unitAmountCents: 500,
      stackable: false,
      grantsPremium: true,
    },
    access_15d: {
      name: 'Acceso a todos los contactos (15 días) RastreaPisos',
      unitAmountCents: 700,
      stackable: false,
      grantsPremium: true,
    },
    access_30d: {
      name: 'Acceso a todos los contactos (30 días) RastreaPisos',
      unitAmountCents: 900,
      stackable: false,
      grantsPremium: true,
    },
    access_60d: {
      name: 'Acceso a todos los contactos (60 días) RastreaPisos',
      unitAmountCents: 1000,
      stackable: false,
      grantsPremium: true,
    },
    pack_5: {
      name: 'Bono 5 contactos RastreaPisos',
      unitAmountCents: 400,
      stackable: true,
      credits: 5,
    },
    pack_15: {
      name: 'Bono 15 contactos RastreaPisos',
      unitAmountCents: 975,
      stackable: true,
      credits: 15,
    },
    premium_30d: {
      name: 'Acceso Premium 30 días RastreaPisos',
      unitAmountCents: 2900,
      stackable: false,
      grantsPremium: true,
    },
    visit_concierge: {
      name: 'Servicio: Contactamos por ti y te ponemos visitas',
      unitAmountCents: 9500,
      stackable: true,
    },
    visit_per_appointment: {
      name: 'Servicio: Cita concertada (por cita)',
      unitAmountCents: 1000,
      stackable: true,
    },
    whatsapp_priority: {
      name: 'Plantilla personalizada WhatsApp Pro',
      unitAmountCents: 490,
      stackable: true,
    },
    deferred_rent: {
      name: 'Abonar en diferido (1 mensualidad de renta)',
      unitAmountCents: 0,
      stackable: false,
    },
  };

  function resolveTrustedAppOrigin(req: Request): string {
    const envUrl = (process.env.APP_URL || '').trim();
    if (envUrl && envUrl !== 'MY_APP_URL') {
      try {
        const parsed = new URL(envUrl);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          return parsed.origin;
        }
      } catch {
        // fall through to host header
      }
    }
    const rawHost = (req.get('x-forwarded-host') || req.get('host') || '').trim();
    const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'https')
      .split(',')[0]
      .trim();
    const safeProto = rawProto === 'http' ? 'http' : 'https';
    if (/^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(rawHost)) {
      return `${safeProto}://${rawHost}`;
    }
    return `http://localhost:${PORT}`;
  }

  function getStripeKeyInfo(): {
    key: string;
    configured: boolean;
    mode: 'live' | 'test' | 'unconfigured';
  } {
    const key = (process.env.STRIPE_SECRET_KEY || '').trim();
    if (key.startsWith('sk_live_') || key.startsWith('rk_live_')) {
      return { key, configured: true, mode: 'live' };
    }
    if (key.startsWith('sk_test_') || key.startsWith('rk_test_')) {
      return { key, configured: true, mode: 'test' };
    }
    if (key.startsWith('sk_')) {
      return { key, configured: true, mode: 'live' };
    }
    return { key: '', configured: false, mode: 'unconfigured' };
  }

  function getStripePublishableKeyInfo(): {
    key: string;
    configured: boolean;
    mode: 'live' | 'test' | 'unconfigured';
  } {
    const raw = (
      process.env.STRIPE_PUBLISHABLE_KEY ||
      process.env.VITE_STRIPE_PUBLISHABLE_KEY ||
      ''
    ).trim();
    if (raw.startsWith('pk_live_')) {
      return { key: raw, configured: true, mode: 'live' };
    }
    if (raw.startsWith('pk_test_')) {
      return { key: raw, configured: true, mode: 'test' };
    }
    return { key: '', configured: false, mode: 'unconfigured' };
  }

  app.get('/api/payments/status', (_req: Request, res: Response) => {
    const stripe = getStripeKeyInfo();
    const pub = getStripePublishableKeyInfo();
    const elementsReady =
      stripe.configured && pub.configured && stripe.mode === pub.mode;
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      stripeConfigured: stripe.configured,
      stripeMode: stripe.mode,
      stripePublishableKey: pub.configured ? pub.key : '',
      stripeElementsReady: elementsReady,
    });
  });

  app.post(
    '/api/payments/create-checkout-session',
    async (req: Request, res: Response) => {
      const stripe = getStripeKeyInfo();
      if (!stripe.configured) {
        res.status(503).json({
          ok: false,
          mode: 'unconfigured',
          error:
            'Stripe no está configurado todavía. Añade STRIPE_SECRET_KEY en Settings → Secrets para activar cobros reales.',
        });
        return;
      }
      const stripeKey = stripe.key;

      const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
      if (rawItems.length === 0 || rawItems.length > 30) {
        res.status(400).json({
          ok: false,
          error: 'El carrito debe contener entre 1 y 30 artículos válidos.',
        });
        return;
      }

      const rawEmail =
        typeof req.body?.customerEmail === 'string'
          ? req.body.customerEmail.trim().slice(0, 160)
          : '';
      const validEmail =
        rawEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)
          ? rawEmail
          : undefined;

      const form = new URLSearchParams();
      form.set('mode', 'payment');
      form.set('currency', 'eur');
      form.set('payment_method_types[0]', 'card');

      const origin = resolveTrustedAppOrigin(req);
      form.set(
        'success_url',
        `${origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`
      );
      form.set('cancel_url', `${origin}/?checkout=cancel`);
      if (validEmail) {
        form.set('customer_email', validEmail);
      }

      const listingIds: string[] = [];
      let creditsToAdd = 0;
      let grantsPremium = false;

      for (let idx = 0; idx < rawItems.length; idx += 1) {
        const entry = rawItems[idx];
        const productId =
          typeof entry?.productId === 'string' ? entry.productId.trim() : '';
        const catalogProduct = SERVER_STORE_CATALOG[productId];
        if (!catalogProduct) {
          res.status(400).json({
            ok: false,
            error: 'Se recibió un artículo no reconocido en el carrito.',
          });
          return;
        }
        const rawQty = Number(entry?.quantity);
        if (!Number.isInteger(rawQty) || rawQty < 1 || rawQty > 20) {
          res.status(400).json({
            ok: false,
            error: 'Cantidad inválida en el carrito.',
          });
          return;
        }
        const safeQty = catalogProduct.stackable ? rawQty : 1;

        let lineName = catalogProduct.name;
        let lineUnitAmountCents = catalogProduct.unitAmountCents;
        if (productId === 'single_listing') {
          const listingId =
            typeof entry?.listingId === 'string'
              ? entry.listingId.trim().slice(0, 100)
              : '';
          const listingRef =
            typeof entry?.listingRef === 'string'
              ? entry.listingRef.trim().slice(0, 40)
              : '';
          if (!listingId) {
            res.status(400).json({
              ok: false,
              error: 'Falta el identificador del anuncio a desbloquear.',
            });
            return;
          }
          if (!listingIds.includes(listingId)) {
            listingIds.push(listingId);
          }
          if (listingRef) {
            lineName = `${catalogProduct.name} (${listingRef})`;
          }
        }
        if (productId === 'verified_pack') {
          const rawPackIds = Array.isArray(entry?.packListingIds)
            ? entry.packListingIds
            : [];
          const validPackIds = rawPackIds
            .filter((id: unknown): id is string => typeof id === 'string' && id.trim().length > 0)
            .map((id: string) => id.trim().slice(0, 100))
            .slice(0, 50);
          const rawUnitPrice = Number(entry?.unitPrice);
          const cents = Number.isFinite(rawUnitPrice) ? Math.round(rawUnitPrice * 100) : 0;
          if (validPackIds.length === 0 || cents < 50 || cents > 50000) {
            res.status(400).json({
              ok: false,
              error: 'El pack de anuncios verificados no es válido.',
            });
            return;
          }
          for (const id of validPackIds) {
            if (!listingIds.includes(id)) listingIds.push(id);
          }
          lineUnitAmountCents = cents;
          if (typeof entry?.title === 'string' && entry.title.trim()) {
            lineName = entry.title.trim().slice(0, 120);
          }
        }
        if (productId === 'deferred_rent') {
          const listingId =
            typeof entry?.listingId === 'string'
              ? entry.listingId.trim().slice(0, 100)
              : '';
          const rawUnitPrice = Number(entry?.unitPrice);
          const cents = Number.isFinite(rawUnitPrice)
            ? Math.round(rawUnitPrice * 100)
            : 0;
          if (!listingId || cents < 5000 || cents > 2000000) {
            res.status(400).json({
              ok: false,
              error: 'El importe de la mensualidad en diferido no es válido.',
            });
            return;
          }
          lineUnitAmountCents = cents;
          if (typeof entry?.title === 'string' && entry.title.trim()) {
            lineName = entry.title.trim().slice(0, 140);
          }
        }
        if (catalogProduct.credits) {
          creditsToAdd += catalogProduct.credits * safeQty;
        }
        if (catalogProduct.grantsPremium) {
          grantsPremium = true;
        }

        form.set(`line_items[${idx}][price_data][currency]`, 'eur');
        form.set(
          `line_items[${idx}][price_data][unit_amount]`,
          String(lineUnitAmountCents)
        );
        form.set(`line_items[${idx}][price_data][product_data][name]`, lineName);
        form.set(`line_items[${idx}][quantity]`, String(safeQty));
      }

      form.set('metadata[listingIds]', listingIds.slice(0, 20).join(','));
      form.set('metadata[creditsToAdd]', String(creditsToAdd));
      form.set('metadata[grantsPremium]', grantsPremium ? '1' : '0');

      try {
        const stripeRes = await fetch(
          'https://api.stripe.com/v1/checkout/sessions',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${stripeKey}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: form.toString(),
          }
        );
        const data = (await stripeRes.json()) as {
          id?: string;
          url?: string;
          error?: { message?: string };
        };
        if (!stripeRes.ok || !data.url || !data.id) {
          res.status(502).json({
            ok: false,
            error:
              data.error?.message ||
              'No se pudo iniciar la sesión de pago en Stripe.',
          });
          return;
        }
        res.setHeader('Cache-Control', 'no-store');
        res.json({
          ok: true,
          mode: 'stripe',
          stripeMode: stripe.mode,
          sessionId: data.id,
          url: data.url,
        });
      } catch {
        res.status(502).json({
          ok: false,
          error: 'No se pudo conectar con la pasarela de pago Stripe.',
        });
      }
    }
  );

  app.post(
    '/api/payments/create-invoice-session',
    async (req: Request, res: Response) => {
      const stripe = getStripeKeyInfo();
      if (!stripe.configured) {
        res.status(503).json({
          ok: false,
          mode: 'unconfigured',
          error:
            'Stripe no está configurado todavía. Añade STRIPE_SECRET_KEY en Settings → Secrets para activar cobros reales.',
        });
        return;
      }

      const invoiceId =
        typeof req.body?.invoiceId === 'string'
          ? req.body.invoiceId.trim().slice(0, 100)
          : '';
      const invoiceNumber =
        typeof req.body?.invoiceNumber === 'string'
          ? req.body.invoiceNumber.trim().slice(0, 60)
          : '';
      const rawConcept =
        typeof req.body?.concept === 'string'
          ? req.body.concept.trim().slice(0, 180)
          : '';
      const amountEur = Number(req.body?.amountEur);
      const unitAmountCents = Number.isFinite(amountEur)
        ? Math.round(amountEur * 100)
        : 0;

      if (!invoiceId || unitAmountCents < 50 || unitAmountCents > 2000000) {
        res.status(400).json({
          ok: false,
          error: 'Los datos de la factura no son válidos para el pago con Stripe.',
        });
        return;
      }

      const rawEmail =
        typeof req.body?.customerEmail === 'string'
          ? req.body.customerEmail.trim().slice(0, 160)
          : '';
      const validEmail =
        rawEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)
          ? rawEmail
          : undefined;

      const lineName = invoiceNumber
        ? `${rawConcept || 'Factura RastreaPisos'} (${invoiceNumber})`
        : rawConcept || 'Factura RastreaPisos';

      const form = new URLSearchParams();
      form.set('mode', 'payment');
      form.set('currency', 'eur');
      form.set('payment_method_types[0]', 'card');

      const origin = resolveTrustedAppOrigin(req);
      form.set(
        'success_url',
        `${origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`
      );
      form.set('cancel_url', `${origin}/?checkout=cancel`);
      if (validEmail) {
        form.set('customer_email', validEmail);
      }

      form.set('line_items[0][price_data][currency]', 'eur');
      form.set('line_items[0][price_data][unit_amount]', String(unitAmountCents));
      form.set('line_items[0][price_data][product_data][name]', lineName);
      form.set('line_items[0][quantity]', '1');

      form.set('metadata[invoiceId]', invoiceId);
      form.set('metadata[concept]', (rawConcept || 'Factura RastreaPisos').slice(0, 180));
      form.set('metadata[grantsPremium]', '1');

      try {
        const stripeRes = await fetch(
          'https://api.stripe.com/v1/checkout/sessions',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${stripe.key}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: form.toString(),
          }
        );
        const data = (await stripeRes.json()) as {
          id?: string;
          url?: string;
          error?: { message?: string };
        };
        if (!stripeRes.ok || !data.url || !data.id) {
          res.status(502).json({
            ok: false,
            error:
              data.error?.message ||
              'No se pudo iniciar la sesión de pago en Stripe.',
          });
          return;
        }
        res.setHeader('Cache-Control', 'no-store');
        res.json({
          ok: true,
          mode: 'stripe',
          stripeMode: stripe.mode,
          sessionId: data.id,
          url: data.url,
        });
      } catch {
        res.status(502).json({
          ok: false,
          error: 'No se pudo conectar con la pasarela de pago Stripe.',
        });
      }
    }
  );

  app.get('/api/payments/verify-session', async (req: Request, res: Response) => {
    const stripe = getStripeKeyInfo();
    const sessionId =
      typeof req.query.session_id === 'string' ? req.query.session_id.trim() : '';
    if (!stripe.configured) {
      res.status(503).json({ ok: false, error: 'Stripe no está configurado.' });
      return;
    }
    if (!/^cs_[a-zA-Z0-9_]{8,200}$/.test(sessionId)) {
      res.status(400).json({ ok: false, error: 'Identificador de sesión inválido.' });
      return;
    }
    try {
      const stripeRes = await fetch(
        `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
        {
          headers: { Authorization: `Bearer ${stripe.key}` },
        }
      );
      const data = (await stripeRes.json()) as {
        id?: string;
        payment_status?: string;
        amount_total?: number;
        metadata?: Record<string, string>;
      };
      if (!stripeRes.ok) {
        res.status(404).json({ ok: false, error: 'Sesión no encontrada.' });
        return;
      }
      if (data.payment_status !== 'paid') {
        res.json({ ok: true, paid: false, stripeMode: stripe.mode });
        return;
      }
      const listingIds = (data.metadata?.listingIds || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const creditsToAdd = Math.max(0, Number(data.metadata?.creditsToAdd || 0));
      const grantsPremium = data.metadata?.grantsPremium === '1';
      const invoiceId = (data.metadata?.invoiceId || '').trim();
      const concept = (data.metadata?.concept || '').trim();
      const amountTotalEur =
        typeof data.amount_total === 'number'
          ? Number((data.amount_total / 100).toFixed(2))
          : 0;
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ok: true,
        paid: true,
        stripeMode: stripe.mode,
        sessionId: data.id,
        invoiceId: invoiceId || undefined,
        concept: concept || undefined,
        listingIds,
        creditsToAdd,
        grantsPremium,
        amountTotalEur,
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: 'No se pudo verificar el estado del pago.',
      });
    }
  });

  app.post(
    '/api/payments/create-payment-intent',
    async (req: Request, res: Response) => {
      const stripe = getStripeKeyInfo();
      const pub = getStripePublishableKeyInfo();
      if (!stripe.configured || !pub.configured || stripe.mode !== pub.mode) {
        res.status(503).json({
          ok: false,
          error:
            'El formulario de tarjeta incrustado (Stripe Elements) requiere STRIPE_SECRET_KEY y STRIPE_PUBLISHABLE_KEY del mismo modo (live o test) en Settings → Secrets.',
        });
        return;
      }

      let amountCents = 0;
      let description = 'Pago RastreaPisos';
      const listingIds: string[] = [];
      let creditsToAdd = 0;
      let grantsPremium = false;
      let invoiceId = '';

      if (typeof req.body?.invoiceId === 'string' && req.body.invoiceId.trim()) {
        invoiceId = req.body.invoiceId.trim().slice(0, 100);
        const amountEur = Number(req.body?.amountEur);
        amountCents = Number.isFinite(amountEur) ? Math.round(amountEur * 100) : 0;
        if (amountCents < 50 || amountCents > 2000000) {
          res.status(400).json({
            ok: false,
            error: 'El importe de la factura no es válido.',
          });
          return;
        }
        const rawConcept =
          typeof req.body?.concept === 'string'
            ? req.body.concept.trim().slice(0, 180)
            : '';
        description = rawConcept || `Factura ${invoiceId}`;
        if (!/diferido/i.test(description)) {
          grantsPremium = true;
        }
      } else {
        const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
        if (rawItems.length === 0 || rawItems.length > 30) {
          res.status(400).json({
            ok: false,
            error: 'El carrito debe contener entre 1 y 30 artículos válidos.',
          });
          return;
        }
        for (const entry of rawItems) {
          const productId =
            typeof entry?.productId === 'string' ? entry.productId.trim() : '';
          const catalogProduct = SERVER_STORE_CATALOG[productId];
          if (!catalogProduct) {
            res.status(400).json({
              ok: false,
              error: 'Se recibió un artículo no reconocido en el carrito.',
            });
            return;
          }
          const rawQty = Number(entry?.quantity);
          if (!Number.isInteger(rawQty) || rawQty < 1 || rawQty > 20) {
            res.status(400).json({
              ok: false,
              error: 'Cantidad inválida en el carrito.',
            });
            return;
          }
          const safeQty = catalogProduct.stackable ? rawQty : 1;
          let lineUnitCents = catalogProduct.unitAmountCents;

          if (productId === 'single_listing') {
            const listingId =
              typeof entry?.listingId === 'string'
                ? entry.listingId.trim().slice(0, 100)
                : '';
            if (!listingId) {
              res.status(400).json({
                ok: false,
                error: 'Falta el identificador del anuncio.',
              });
              return;
            }
            if (!listingIds.includes(listingId)) listingIds.push(listingId);
          } else if (productId === 'verified_pack') {
            const rawPackIds = Array.isArray(entry?.packListingIds)
              ? entry.packListingIds
              : [];
            const validPackIds = rawPackIds
              .filter((id: unknown): id is string => typeof id === 'string' && id.trim().length > 0)
              .map((id: string) => id.trim().slice(0, 100))
              .slice(0, 50);
            const rawUnitPrice = Number(entry?.unitPrice);
            lineUnitCents = Number.isFinite(rawUnitPrice)
              ? Math.round(rawUnitPrice * 100)
              : 0;
            if (validPackIds.length === 0 || lineUnitCents < 50 || lineUnitCents > 50000) {
              res.status(400).json({
                ok: false,
                error: 'El pack verificado no es válido.',
              });
              return;
            }
            for (const id of validPackIds) {
              if (!listingIds.includes(id)) listingIds.push(id);
            }
          } else if (productId === 'deferred_rent') {
            const rawUnitPrice = Number(entry?.unitPrice);
            lineUnitCents = Number.isFinite(rawUnitPrice)
              ? Math.round(rawUnitPrice * 100)
              : 0;
            if (lineUnitCents < 5000 || lineUnitCents > 2000000) {
              res.status(400).json({
                ok: false,
                error: 'El importe de la mensualidad en diferido no es válido.',
              });
              return;
            }
          }

          if (catalogProduct.credits) {
            creditsToAdd += catalogProduct.credits * safeQty;
          }
          if (catalogProduct.grantsPremium) {
            grantsPremium = true;
          }
          amountCents += lineUnitCents * safeQty;
        }
        description =
          rawItems.length === 1 && typeof rawItems[0]?.title === 'string'
            ? rawItems[0].title.trim().slice(0, 180)
            : `Pedido RastreaPisos (${rawItems.length} artículos)`;
      }

      if (amountCents < 50 || amountCents > 2000000) {
        res.status(400).json({
          ok: false,
          error: 'El importe total no es válido para el pago con tarjeta.',
        });
        return;
      }

      const rawEmail =
        typeof req.body?.customerEmail === 'string'
          ? req.body.customerEmail.trim().slice(0, 160)
          : '';
      const validEmail =
        rawEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)
          ? rawEmail
          : undefined;

      const form = new URLSearchParams();
      form.set('amount', String(amountCents));
      form.set('currency', 'eur');
      form.set('payment_method_types[0]', 'card');
      form.set('description', description);
      if (validEmail) form.set('receipt_email', validEmail);
      form.set('metadata[listingIds]', listingIds.slice(0, 20).join(','));
      form.set('metadata[creditsToAdd]', String(creditsToAdd));
      form.set('metadata[grantsPremium]', grantsPremium ? '1' : '0');
      if (invoiceId) form.set('metadata[invoiceId]', invoiceId);

      try {
        const stripeRes = await fetch(
          'https://api.stripe.com/v1/payment_intents',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${stripe.key}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: form.toString(),
          }
        );
        const data = (await stripeRes.json()) as {
          id?: string;
          client_secret?: string;
          error?: { message?: string };
        };
        if (!stripeRes.ok || !data.client_secret || !data.id) {
          res.status(502).json({
            ok: false,
            error:
              data.error?.message ||
              'No se pudo preparar el pago incrustado con Stripe Elements.',
          });
          return;
        }
        res.setHeader('Cache-Control', 'no-store');
        res.json({
          ok: true,
          paymentIntentId: data.id,
          clientSecret: data.client_secret,
          amountCents,
          stripeMode: stripe.mode,
        });
      } catch {
        res.status(502).json({
          ok: false,
          error: 'Error de conexión al preparar Stripe Elements.',
        });
      }
    }
  );

  app.get(
    '/api/payments/verify-payment-intent',
    async (req: Request, res: Response) => {
      const stripe = getStripeKeyInfo();
      const paymentIntentId =
        typeof req.query.payment_intent_id === 'string'
          ? req.query.payment_intent_id.trim()
          : '';
      if (!stripe.configured) {
        res.status(503).json({ ok: false, error: 'Stripe no está configurado.' });
        return;
      }
      if (!/^pi_[a-zA-Z0-9_]{8,200}$/.test(paymentIntentId)) {
        res.status(400).json({ ok: false, error: 'Identificador inválido.' });
        return;
      }
      try {
        const stripeRes = await fetch(
          `https://api.stripe.com/v1/payment_intents/${encodeURIComponent(paymentIntentId)}`,
          {
            headers: { Authorization: `Bearer ${stripe.key}` },
          }
        );
        const data = (await stripeRes.json()) as {
          id?: string;
          status?: string;
          amount?: number;
        };
        if (!stripeRes.ok) {
          res.status(404).json({ ok: false, error: 'Pago no encontrado.' });
          return;
        }
        res.setHeader('Cache-Control', 'no-store');
        res.json({
          ok: true,
          paid: data.status === 'succeeded',
          paymentIntentId: data.id,
          amountTotalEur:
            typeof data.amount === 'number'
              ? Number((data.amount / 100).toFixed(2))
              : 0,
        });
      } catch {
        res.status(502).json({
          ok: false,
          error: 'No se pudo verificar el pago con Stripe.',
        });
      }
    }
  );

  app.post('/api/sync-csv', async (req: Request, res: Response) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!rawUrl || rawUrl.length > 2048) {
      res.status(400).json({
        ok: false,
        error: 'Introduce una URL HTTPS válida para el listado CSV.',
      });
      return;
    }

    try {
      const normalizedUrl = normalizeGoogleCsvUrl(rawUrl);
      const xlsxUrl = getGoogleSheetXlsxUrl(rawUrl);
      const [result, rowHyperlinks] = await Promise.all([
        fetchCsvWithSafeRedirects(normalizedUrl),
        xlsxUrl
          ? fetchGoogleSheetRowHyperlinks(xlsxUrl).catch(() => ({}))
          : Promise.resolve({}),
      ]);
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ok: true,
        csv: result.csv,
        rowHyperlinks,
        resolvedUrl: result.resolvedUrl,
        bytes: result.bytes,
        fetchedAt: new Date().toISOString(),
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'No se pudo descargar el listado desde la URL indicada.';
      res.status(400).json({ ok: false, error: message });
    }
  });

  const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
  const geminiClient = geminiApiKey
    ? new GoogleGenAI({
        apiKey: geminiApiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      })
    : null;

  app.post('/api/assistant', async (req: Request, res: Response) => {
    const message =
      typeof req.body?.message === 'string'
        ? req.body.message.trim().slice(0, 600)
        : '';
    if (!message) {
      res.status(400).json({
        ok: false,
        error: 'Escribe o dicta una pregunta para que Lupita te responda.',
      });
      return;
    }

    if (!geminiClient) {
      res.status(503).json({
        ok: false,
        error:
          'El chat libre con IA no está disponible ahora mismo porque falta la clave del servicio en Settings > Secrets. Los filtros por voz/texto, guías y dudas rápidas siguen funcionando.',
      });
      return;
    }

    const rawHistory: unknown[] = Array.isArray(req.body?.history)
      ? req.body.history
      : [];
    const safeHistory = rawHistory
      .slice(-6)
      .filter(
        (m: unknown): m is { role: 'user' | 'assistant'; text: string } =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as { role?: string }).role === 'user' ||
            (m as { role?: string }).role === 'assistant') &&
          typeof (m as { text?: unknown }).text === 'string'
      )
      .map((m: { role: 'user' | 'assistant'; text: string }) => ({
        role: m.role,
        text: m.text.trim().slice(0, 400),
      }));

    const ctxObj =
      req.body?.context && typeof req.body.context === 'object'
        ? (req.body.context as {
            totalListings?: unknown;
            filteredCount?: unknown;
            neighborhoods?: unknown;
          })
        : {};
    const totalListings = Number.isFinite(Number(ctxObj.totalListings))
      ? Math.max(0, Math.round(Number(ctxObj.totalListings)))
      : 0;
    const filteredCount = Number.isFinite(Number(ctxObj.filteredCount))
      ? Math.max(0, Math.round(Number(ctxObj.filteredCount)))
      : 0;
    const sampleNeighborhoods = Array.isArray(ctxObj.neighborhoods)
      ? ctxObj.neighborhoods
          .filter((x: unknown): x is string => typeof x === 'string')
          .slice(0, 20)
          .join(', ')
      : '';

    const historyText = safeHistory
      .map(
        (h: { role: 'user' | 'assistant'; text: string }) =>
          `${h.role === 'user' ? 'Usuario' : 'Lupita'}: ${h.text}`
      )
      .join('\n');

    const promptInput = historyText
      ? `Historial reciente:\n${historyText}\n\nPregunta actual del usuario: ${message}`
      : message;

    const systemInstruction = `Eres "Lupita", la simpática lupa en dibujo animado de RastreaPisos (buscador español de alquileres solo de particulares).
Responde siempre en español natural, cercano y muy breve (máximo 3 frases cortas).
Ayuda al usuario con dudas de alquiler, consejos prácticos, cómo usar filtros, qué significan los colores de precio (verde barato, azul en la media, naranja caro), cómo contactar por WhatsApp o qué incluyen las 5 guías Premium (anti-estafa, documentos, encontrar habitación, motivos de rechazo y cuánto hay que ganar).
Todos los pases de RastreaPisos son de pago único sin renovaciones automáticas.
Contexto actual: ${filteredCount} anuncios visibles de ${totalListings} totales.${sampleNeighborhoods ? ` Barrios disponibles: ${sampleNeighborhoods}.` : ''}
Si además encaja abrir una guía o vista concreta, puedes sugerir un actionHint válido.`;

    try {
      const interaction = await geminiClient.interactions.create({
        model: 'gemini-helium',
        input: promptInput,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: {
                type: 'string',
                description: 'Respuesta breve y amable en español (máximo 3 frases).',
              },
              actionHint: {
                type: 'string',
                enum: [
                  'none',
                  'open_tour',
                  'open_cart',
                  'open_filters',
                  'go_tienda',
                  'go_visitas',
                  'guide_anti_estafa',
                  'guide_documentos',
                  'guide_encontrar_habitacion',
                  'guide_motivos_rechazo',
                  'guide_cuanto_ganar',
                ],
              },
            },
            required: ['reply', 'actionHint'],
          },
        },
      });

      const rawJson = (interaction.output_text || '').trim();
      let reply = '¡Perdona! No te entendí bien. Prueba a pedírmelo de otra forma.';
      let actionHint = 'none';
      if (rawJson) {
        try {
          const parsed = JSON.parse(rawJson) as {
            reply?: unknown;
            actionHint?: unknown;
          };
          if (typeof parsed.reply === 'string' && parsed.reply.trim()) {
            reply = parsed.reply.trim().slice(0, 700);
          }
          if (typeof parsed.actionHint === 'string') {
            actionHint = parsed.actionHint;
          }
        } catch {
          reply = rawJson.slice(0, 700);
        }
      }

      res.setHeader('Cache-Control', 'no-store');
      res.json({ ok: true, reply, actionHint });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : '';
      const status = /RESOURCE_EXHAUSTED|429/i.test(errMsg)
        ? 429
        : /PERMISSION_DENIED|API_KEY_INVALID|403/i.test(errMsg)
        ? 403
        : 502;
      res.status(status).json({
        ok: false,
        error:
          status === 429
            ? 'Ahora mismo hay demasiadas consultas seguidas. Inténtalo en unos segundos o usa los filtros rápidos.'
            : status === 403
            ? 'No se pudo autenticar el servicio de IA. Revisa la clave en Settings > Secrets.'
            : 'No pude conectar con el asistente ahora mismo. Los filtros, guías y dudas rápidas siguen funcionando.',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RastreaPisos server listening on http://localhost:${PORT}`);
  });
}

void startServer();
