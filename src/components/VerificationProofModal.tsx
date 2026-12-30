import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Phone,
  Printer,
  ShieldCheck,
  Timer,
  User,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import {
  ListingVerificationRecord,
  VERIFICATION_PROOF_KIND_LABELS,
  VERIFICATION_STATUS_LABELS,
  VerificationProofImage,
} from '../types';
import {
  dataUrlToBlob,
  fetchProofsForListingFromFirestore,
  formatDurationMs,
  formatExactTimestampEs,
  formatStopwatchMs,
  isPdfProofDataUrl,
  loadProofsForListingFromIdb,
} from '../lib/verifications';
import { normalizeSafeListingUrl } from '../lib/listingFilters';
import {
  buildVerifierReportStatements,
  isWhatsAppReplyProof,
  stripProofInternalPrefix,
} from '../lib/verifierActions';
import { splitObservationLines } from '../lib/verifierObservations';

interface VerificationProofModalProps {
  open: boolean;
  verification: ListingVerificationRecord | null;
  localProofs: VerificationProofImage[];
  listingTitle?: string;
  onClose: () => void;
}

function parseDateSafe(iso?: string): Date | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

function diffMsSafe(startIso?: string, endIso?: string): number | null {
  const s = parseDateSafe(startIso);
  const e = parseDateSafe(endIso);
  if (!s || !e) return null;
  const delta = e.getTime() - s.getTime();
  return delta >= 0 ? delta : null;
}

function InlinePdfPreview({
  proof,
  onZoom,
  onDownload,
}: {
  proof: VerificationProofImage;
  onZoom: () => void;
  onDownload: () => void;
}) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    const blob = dataUrlToBlob(proof.dataUrl);
    if (!blob) {
      setBlobUrl(null);
      return;
    }
    const url = URL.createObjectURL(blob);
    setBlobUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [proof.dataUrl]);

  return (
    <div className="overflow-hidden rounded-xl border border-[#fecaca] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#fee2e2] bg-[#fef2f2] px-3.5 py-2.5 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <FileText className="h-4 w-4 shrink-0 text-[#dc2626]" />
          <div className="min-w-0">
            <p className="truncate font-extrabold text-[#06143d]">
              {proof.caption || 'Página completa del anuncio.pdf'}
            </p>
            <p className="text-[11px] text-[#64748b] tabular-nums">
              PDF · {Math.round((proof.sizeBytes || 0) / 1024)} KB · Subido:{' '}
              {formatExactTimestampEs(proof.uploadedAt)}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 print:hidden">
          {blobUrl && (
            <a
              href={blobUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[#cbd5e1] bg-white px-2.5 text-[11px] font-bold text-[#06143d] hover:bg-[#f4f6f9]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Abrir pestaña</span>
            </a>
          )}
          <button
            type="button"
            onClick={onZoom}
            className="inline-flex h-8 items-center gap-1 rounded-md bg-[#06143d] px-2.5 text-[11px] font-bold text-white hover:bg-[#102766]"
          >
            <ZoomIn className="h-3.5 w-3.5" />
            <span>Ampliar</span>
          </button>
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex h-8 items-center gap-1 rounded-md bg-[#dc2626] px-2.5 text-[11px] font-bold text-white hover:bg-[#b91c1c]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Descargar PDF</span>
          </button>
        </div>
      </div>

      {blobUrl ? (
        <iframe
          src={`${blobUrl}#toolbar=1&navpanes=0`}
          title={proof.caption || 'Página completa en PDF'}
          className="h-[540px] w-full bg-white"
        />
      ) : (
        <div className="flex h-40 flex-col items-center justify-center gap-2 bg-slate-50 px-4 text-center text-xs text-[#475569]">
          <p>No se pudo previsualizar este PDF aquí. Usa «Descargar PDF» para abrirlo.</p>
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex h-8 items-center gap-1 rounded-md bg-[#dc2626] px-3 text-xs font-bold text-white hover:bg-[#b91c1c]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Descargar PDF</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function VerificationProofModal({
  open,
  verification,
  localProofs,
  listingTitle,
  onClose,
}: VerificationProofModalProps) {
  const [cloudProofs, setCloudProofs] = useState<VerificationProofImage[]>([]);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [zoomImage, setZoomImage] = useState<VerificationProofImage | null>(null);
  const [zoomPdfUrl, setZoomPdfUrl] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (!zoomImage || !isPdfProofDataUrl(zoomImage.dataUrl)) {
      setZoomPdfUrl(null);
      return;
    }
    const blob = dataUrlToBlob(zoomImage.dataUrl);
    if (!blob) {
      setZoomPdfUrl(null);
      return;
    }
    const url = URL.createObjectURL(blob);
    setZoomPdfUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [zoomImage]);

  const handleDownloadPdf = (proof: VerificationProofImage) => {
    const blob = dataUrlToBlob(proof.dataUrl);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const baseName = (proof.caption || `pagina-completa-${proof.listingId}`)
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80);
    a.href = url;
    a.download = baseName.toLowerCase().endsWith('.pdf') ? baseName : `${baseName || 'captura'}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  useEffect(() => {
    if (!open || !verification) {
      setCloudProofs([]);
      setZoomImage(null);
      setCopiedSummary(false);
      setCopiedUrl(false);
      return;
    }
    let cancelled = false;
    setLoadingCloud(true);
    void Promise.all([
      loadProofsForListingFromIdb(verification.listingId),
      fetchProofsForListingFromFirestore(verification.listingId),
    ])
      .then(([idbRows, cloudRows]) => {
        if (!cancelled) {
          const map = new Map<string, VerificationProofImage>();
          for (const p of idbRows) map.set(p.id, p);
          for (const p of cloudRows) map.set(p.id, p);
          setCloudProofs(Array.from(map.values()));
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingCloud(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, verification]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomImage) setZoomImage(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, zoomImage, onClose]);

  if (!open || !verification) return null;

  // Merge cloud + local proofs uniquely
  const mergedMap = new Map<string, VerificationProofImage>();
  for (const p of localProofs) mergedMap.set(p.id, p);
  for (const p of cloudProofs) mergedMap.set(p.id, p);
  const proofs = Array.from(mergedMap.values()).sort((a, b) =>
    b.uploadedAt.localeCompare(a.uploadedAt)
  );
  const pdfProofs = proofs.filter(
    (p) => p.kind === 'pagina_completa_pdf' || isPdfProofDataUrl(p.dataUrl)
  );
  const imageProofs = proofs.filter(
    (p) => p.kind !== 'pagina_completa_pdf' && !isPdfProofDataUrl(p.dataUrl)
  );
  const reportStatements = buildVerifierReportStatements(proofs, {
    priceMatchesListing: verification.priceMatchesListing,
    listingPriceAtCheck: verification.listingPriceAtCheck,
    newPriceSeen: verification.newPriceSeen,
  });

  // Pull unmasked phone only from protected proof records (never from public badge metadata)
  const verifiedPhone =
    proofs.find((p) => p.seenPhone && p.seenPhone.trim())?.seenPhone ||
    verification.seenPhoneMasked ||
    '';

  const safeUrl = normalizeSafeListingUrl(verification.checkedUrl);

  const verifiedDateObj = parseDateSafe(verification.verifiedAt);
  const dateLabel = verifiedDateObj
    ? verifiedDateObj.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : '—';
  const weekdayLabel = verifiedDateObj
    ? verifiedDateObj.toLocaleDateString('es-ES', { weekday: 'long' })
    : '';
  const timeLabel = verifiedDateObj
    ? verifiedDateObj.toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '—';

  const totalVerificationDurationMs =
    typeof verification.verificationDurationMs === 'number' &&
    verification.verificationDurationMs >= 0
      ? verification.verificationDurationMs
      : diffMsSafe(
          verification.verificationStartedAt || verification.clickedAdAt,
          verification.verifiedAt
        );

  const clickToSaveMs = diffMsSafe(verification.clickedAdAt, verification.verifiedAt);
  const sessionElapsedAtSaveMs = diffMsSafe(
    verification.sessionStartedAt,
    verification.verifiedAt
  );

  const statusConfig =
    verification.status === 'publicado'
      ? {
          bg: 'bg-[#e6f7ef] border-[#9ae0be] text-[#0b7a4b]',
          bannerBg: 'border-[#86efac] bg-[#f0fdf4]',
          icon: CheckCircle2,
        }
      : verification.status === 'no_disponible'
      ? {
          bg: 'bg-[#fef2f2] border-[#fecaca] text-[#b91c1c]',
          bannerBg: 'border-[#fecaca] bg-[#fef2f2]',
          icon: XCircle,
        }
      : {
          bg: 'bg-[#fffbeb] border-[#fde68a] text-[#b45309]',
          bannerBg: 'border-[#fde68a] bg-[#fffbeb]',
          icon: AlertTriangle,
        };
  const StatusIcon = statusConfig.icon;

  const auditItems: { label: string; value: boolean | undefined; yesLabel?: string; noLabel?: string }[] = [
    { label: 'URL del anuncio abierta visible arriba', value: verification.hasUrlVisible },
    { label: 'Fecha y hora del ordenador visibles', value: verification.hasDateTimeVisible },
    { label: 'Anunciante y teléfono visibles', value: verification.hasContactVisible },
    { label: 'PDF de página completa adjunto', value: pdfProofs.length > 0 ? true : undefined },
    { label: 'Conversación de WhatsApp Web', value: verification.whatsappChecked },
    { label: 'Confirmado: es particular', value: verification.confirmedParticular },
    { label: 'Confirmado: se puede visitar', value: verification.visitsAllowed },
    { label: '¿Existe / existió el anuncio?', value: verification.adExists },
    {
      label: '¿Tiene fotos el anuncio?',
      value: verification.hasPhotos,
      yesLabel: `SÍ (${verification.photosCount ?? 0})`,
    },
    { label: '¿Teléfono coincide con la ficha?', value: verification.phoneMatchesListing },
    { label: '¿Nombre del propietario coincide?', value: verification.advertiserNameMatchesListing },
    {
      label: '¿Precio coincide con la ficha?',
      value: verification.priceMatchesListing,
      noLabel: verification.newPriceSeen ? `NO (${verification.newPriceSeen} €/mes)` : 'NO',
    },
    { label: 'Plantilla «¿visita / particular?» enviada', value: verification.templateSent },
  ];

  const handleCopySummary = () => {
    const lines = [
      `INFORME DE VERIFICACIÓN — RASTREAPISOS`,
      `Anuncio: ${listingTitle || `Ref. ${verification.rastreaReference || verification.listingId}`}`,
      `Estado: ${VERIFICATION_STATUS_LABELS[verification.status]}`,
      ...(reportStatements?.adSection
        ? [
            reportStatements.adSection.visitedLine,
            reportStatements.adSection.particularLine,
            reportStatements.adSection.priceLine,
          ]
        : []),
      ...(reportStatements?.waSent ? [reportStatements.waSent.line] : []),
      ...(reportStatements?.waReply ? [reportStatements.waReply.line] : []),
      `Ref. RastreaPisos: ${verification.rastreaReference || '—'} | Portal: ${verification.portal || '—'} (${verification.portalRef || 'Sin ref.'})`,
      `Verificador: ${verification.verifierName || '—'}`,
      `Fecha de verificación: ${dateLabel} (${weekdayLabel})`,
      `Hora de verificación: ${timeLabel}`,
      `Tiempo en verificar: ${totalVerificationDurationMs !== null ? formatStopwatchMs(totalVerificationDurationMs) : 'No registrado'}`,
      `Inicio jornada: ${formatExactTimestampEs(verification.sessionStartedAt)}`,
      `Clic entrar al anuncio: ${formatExactTimestampEs(verification.clickedAdAt)}`,
      `URL comprobada: ${verification.checkedUrl || '—'}`,
      `Anunciante: ${verification.advertiserNameConfirmed ? verification.seenAdvertiserName || 'Confirmado' : 'No aparecía nombre'}`,
      `Teléfono visto: ${verification.phoneConfirmed ? verifiedPhone || 'Confirmado' : 'No visible'}`,
      `Pruebas adjuntas: ${proofs.length} (${imageProofs.length} imagen(es), ${pdfProofs.length} PDF)`,
      verification.verifierObservations
        ? `Observaciones del verificador: ${verification.verifierObservations}`
        : '',
      verification.notes ? `Notas internas: ${verification.notes}` : '',
    ].filter(Boolean);
    void navigator.clipboard?.writeText(lines.join('\n')).then(() => {
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2000);
    });
  };

  const handleCopyUrl = () => {
    if (!verification.checkedUrl) return;
    void navigator.clipboard?.writeText(verification.checkedUrl).then(() => {
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06143d]/70 p-3 backdrop-blur-[1px] sm:p-5 print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Informe de verificación del anuncio"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#d6dee8] bg-white shadow-2xl print:max-h-none print:max-w-none print:border-0 print:shadow-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Top Header */}
        <div className="sticky top-0 z-10 flex flex-wrap items-start justify-between gap-3 border-b border-[#e2e8f0] bg-white px-5 py-4 print:static">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#0b7a4b] uppercase">
                <ShieldCheck className="h-4 w-4" />
                Informe oficial de verificación
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-bold ${statusConfig.bg}`}
              >
                <StatusIcon className="h-3 w-3" />
                {VERIFICATION_STATUS_LABELS[verification.status]}
              </span>
            </div>
            <h2 className="mt-1 truncate font-display text-lg font-extrabold text-[#06143d] sm:text-xl">
              {listingTitle || `Anuncio Ref. ${verification.rastreaReference || verification.listingId}`}
            </h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#64748b]">
              <span>
                Ref. RastreaPisos:{' '}
                <strong className="font-mono text-[#06143d]">
                  {verification.rastreaReference || '—'}
                </strong>
              </span>
              <span>·</span>
              <span>
                Ref. portal:{' '}
                <strong className="font-mono text-[#06143d]">
                  {verification.portalRef || 'No indicada'}
                </strong>{' '}
                ({verification.portal || 'Portal'})
              </span>
              <span>·</span>
              <span>
                Verificador:{' '}
                <strong className="text-[#06143d]">
                  {verification.verifierName || '—'}
                </strong>
              </span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#d6dee8] bg-white px-2.5 text-xs font-bold text-[#06143d] hover:bg-[#f4f6f9]"
            >
              {copiedSummary ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#0b7a4b]" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Copiar resumen</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#d6dee8] bg-white px-2.5 text-xs font-bold text-[#06143d] hover:bg-[#f4f6f9]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Imprimir</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar informe de verificación"
              className="rounded-lg p-1.5 text-[#64748b] hover:bg-[#f4f6f9] hover:text-[#06143d]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-5 p-5">
          {reportStatements && (
            <section className="rounded-xl border-2 border-[#0b7a4b]/35 bg-[#ecfdf5] p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#065f46] uppercase">
                <ShieldCheck className="h-4 w-4 text-[#0b7a4b]" />
                Resumen certificado del verificador
              </h3>
              <ul className="mt-2.5 space-y-3 text-sm font-semibold text-[#064e3b]">
                {reportStatements.adSection && (
                  <li className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#86efac] bg-white/85 p-3">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0b7a4b]" />
                        <span>{reportStatements.adSection.visitedLine}</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0b7a4b]" />
                        <span>{reportStatements.adSection.particularLine}</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0b7a4b]" />
                        <span>{reportStatements.adSection.priceLine}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setZoomImage(reportStatements.adSection!.proof)}
                      aria-label="Ver miniatura de la página completa del anuncio en grande"
                      className="group relative h-24 w-28 shrink-0 overflow-hidden rounded-lg border border-[#86efac] bg-slate-100 shadow-sm transition-transform hover:scale-[1.03]"
                    >
                      {isPdfProofDataUrl(reportStatements.adSection.proof.dataUrl) ? (
                        <span className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[#eff6ff] p-2 text-[#0f2342]">
                          <FileText className="h-7 w-7 text-[#0073b7]" aria-hidden="true" />
                          <span className="text-[10px] font-extrabold uppercase">PDF completo</span>
                        </span>
                      ) : (
                        <img
                          src={reportStatements.adSection.proof.dataUrl}
                          alt="Miniatura de la página completa del anuncio"
                          className="h-full w-full object-cover object-top"
                        />
                      )}
                      <span className="absolute right-1 bottom-1 inline-flex items-center gap-0.5 rounded bg-[#06143d]/80 px-1.5 py-0.5 text-[9px] font-bold text-white">
                        <ZoomIn className="h-2.5 w-2.5" />
                        Ver
                      </span>
                    </button>
                  </li>
                )}

                {reportStatements.waSent && (
                  <li className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#86efac] bg-white/85 p-3">
                    <div className="flex min-w-0 flex-1 items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0b7a4b]" />
                      <span>{reportStatements.waSent.line}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setZoomImage(reportStatements.waSent!.proof)}
                      aria-label="Ver captura de WhatsApp enviada en grande"
                      className="group relative h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-[#86efac] bg-slate-100 shadow-sm transition-transform hover:scale-[1.03]"
                    >
                      <img
                        src={reportStatements.waSent.proof.dataUrl}
                        alt="Captura del WhatsApp enviado"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute right-1 bottom-1 inline-flex items-center gap-0.5 rounded bg-[#06143d]/80 px-1.5 py-0.5 text-[9px] font-bold text-white">
                        <ZoomIn className="h-2.5 w-2.5" />
                        Ver
                      </span>
                    </button>
                  </li>
                )}

                {reportStatements.waReply && (
                  <li className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#86efac] bg-white/85 p-3">
                    <div className="flex min-w-0 flex-1 items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0b7a4b]" />
                      <span>{reportStatements.waReply.line}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setZoomImage(reportStatements.waReply!.proof)}
                      aria-label="Ver captura de la respuesta del propietario en grande"
                      className="group relative h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-[#86efac] bg-slate-100 shadow-sm transition-transform hover:scale-[1.03]"
                    >
                      <img
                        src={reportStatements.waReply.proof.dataUrl}
                        alt="Captura de la respuesta del propietario"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute right-1 bottom-1 inline-flex items-center gap-0.5 rounded bg-[#06143d]/80 px-1.5 py-0.5 text-[9px] font-bold text-white">
                        <ZoomIn className="h-2.5 w-2.5" />
                        Ver
                      </span>
                    </button>
                  </li>
                )}
              </ul>
            </section>
          )}

          {/* Executive KPI Strip */}
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#dce3ec] bg-[#f8fafc] p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#64748b] uppercase">
                <CalendarClock className="h-3.5 w-3.5 text-[#0073b7]" />
                Fecha verificación
              </p>
              <p className="mt-1 font-display text-lg font-extrabold text-[#06143d] tabular-nums">
                {dateLabel}
              </p>
              <p className="text-[11px] capitalize text-[#64748b]">
                {weekdayLabel || 'Registrada'}
              </p>
            </div>

            <div className="rounded-xl border border-[#dce3ec] bg-[#f8fafc] p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#64748b] uppercase">
                <Clock className="h-3.5 w-3.5 text-[#0b7a4b]" />
                Hora exacta
              </p>
              <p className="mt-1 font-mono text-lg font-extrabold text-[#06143d] tabular-nums">
                {timeLabel}
              </p>
              <p className="text-[11px] text-[#64748b]">
                Guardado y finalizado
              </p>
            </div>

            <div className="rounded-xl border border-[#bae6fd] bg-[#f0f9ff] p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#0369a1] uppercase">
                <Timer className="h-3.5 w-3.5" />
                Tiempo en verificar
              </p>
              <p className="mt-1 font-mono text-lg font-extrabold text-[#0c4a6e] tabular-nums">
                {totalVerificationDurationMs !== null
                  ? formatStopwatchMs(totalVerificationDurationMs)
                  : '—'}
              </p>
              <p className="text-[11px] text-[#0369a1]">
                {totalVerificationDurationMs !== null
                  ? formatDurationMs(totalVerificationDurationMs)
                  : 'Sin cronómetro'}
              </p>
            </div>

            <div className="rounded-xl border border-[#dce3ec] bg-[#f8fafc] p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#64748b] uppercase">
                <FileText className="h-3.5 w-3.5 text-[#dc2626]" />
                Pruebas adjuntas
              </p>
              <p className="mt-1 font-display text-lg font-extrabold text-[#06143d] tabular-nums">
                {proofs.length}{' '}
                <span className="text-xs font-semibold text-[#64748b]">
                  archivo{proofs.length === 1 ? '' : 's'}
                </span>
              </p>
              <p className="text-[11px] text-[#64748b] tabular-nums">
                {imageProofs.length} captura{imageProofs.length === 1 ? '' : 's'} ·{' '}
                {pdfProofs.length} PDF
              </p>
            </div>
          </section>

          {/* Prominent Inline Full-Page PDF Viewer (shown right below KPIs!) */}
          {pdfProofs.length > 0 && (
            <section className="space-y-3">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#991b1b] uppercase">
                <FileText className="h-4 w-4 text-[#dc2626]" />
                Página completa del anuncio en PDF ({pdfProofs.length})
              </h3>
              {pdfProofs.map((proof) => (
                <InlinePdfPreview
                  key={proof.id}
                  proof={proof}
                  onZoom={() => setZoomImage(proof)}
                  onDownload={() => handleDownloadPdf(proof)}
                />
              ))}
            </section>
          )}

          {/* Complete Chronology / Timeline */}
          <section className="rounded-xl border border-[#dce3ec] bg-[#f8fafc] p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#06143d] uppercase">
              <CalendarClock className="h-4 w-4 text-[#0073b7]" />
              Cronología exacta de la auditoría
            </h3>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-[#e2e8f0] bg-white px-3 py-2.5">
                <p className="text-[10px] font-bold tracking-wide text-[#64748b] uppercase">
                  1 · Inicio de jornada
                </p>
                <p className="mt-1 text-xs font-extrabold text-[#06143d] tabular-nums">
                  {formatExactTimestampEs(verification.sessionStartedAt)}
                </p>
              </div>
              <div className="rounded-lg border border-[#bae6fd] bg-[#f0f9ff] px-3 py-2.5">
                <p className="text-[10px] font-bold tracking-wide text-[#0369a1] uppercase">
                  2 · Clic «Entrar al anuncio»
                </p>
                <p className="mt-1 text-xs font-extrabold text-[#0c4a6e] tabular-nums">
                  {formatExactTimestampEs(verification.clickedAdAt)}
                </p>
              </div>
              <div className="rounded-lg border border-[#ddd6fe] bg-[#f5f3ff] px-3 py-2.5">
                <p className="text-[10px] font-bold tracking-wide text-[#6d28d9] uppercase">
                  3 · Abrió registro
                </p>
                <p className="mt-1 text-xs font-extrabold text-[#4c1d95] tabular-nums">
                  {verification.verificationStartedAt
                    ? formatExactTimestampEs(verification.verificationStartedAt)
                    : '—'}
                </p>
              </div>
              <div className="rounded-lg border border-[#a7f3d0] bg-[#ecfdf5] px-3 py-2.5">
                <p className="text-[10px] font-bold tracking-wide text-[#047857] uppercase">
                  4 · Guardado final
                </p>
                <p className="mt-1 text-xs font-extrabold text-[#064e3b] tabular-nums">
                  {formatExactTimestampEs(verification.verifiedAt)}
                </p>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#475569] tabular-nums">
              {clickToSaveMs !== null && (
                <span>
                  Desde abrir anuncio hasta guardar:{' '}
                  <strong className="text-[#06143d]">
                    {formatDurationMs(clickToSaveMs)}
                  </strong>
                </span>
              )}
              {sessionElapsedAtSaveMs !== null && (
                <span>
                  Minuto de jornada al verificar:{' '}
                  <strong className="text-[#06143d]">
                    {formatDurationMs(sessionElapsedAtSaveMs)}
                  </strong>
                </span>
              )}
              {verification.sessionId && (
                <span className="font-mono text-[10px] text-[#64748b]">
                  ID jornada: {verification.sessionId}
                </span>
              )}
              <span className="font-mono text-[10px] text-[#64748b]">
                ID informe: {verification.id}
              </span>
            </div>
          </section>

          {/* Verified Contact Data & Price/URL Check */}
          <section className="rounded-xl border border-[#dce3ec] p-4">
            <h3 className="text-xs font-extrabold tracking-wide text-[#06143d] uppercase">
              Datos comprobados en el anuncio
            </h3>
            <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5">
                <p className="flex items-center gap-1.5 text-[11px] text-[#64748b]">
                  <User className="h-3.5 w-3.5" /> Anunciante
                </p>
                <p className="mt-0.5 font-extrabold text-[#06143d]">
                  {verification.advertiserNameConfirmed
                    ? verification.seenAdvertiserName || 'Confirmado'
                    : 'No aparecía nombre'}
                </p>
              </div>
              <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5">
                <p className="flex items-center gap-1.5 text-[11px] text-[#64748b]">
                  <Phone className="h-3.5 w-3.5" /> Teléfono visto
                </p>
                <p className="mt-0.5 font-mono font-extrabold text-[#06143d] tabular-nums">
                  {verification.phoneConfirmed
                    ? verifiedPhone || 'Confirmado'
                    : 'No visible'}
                </p>
              </div>
              <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5">
                <p className="text-[11px] text-[#64748b]">Precio comprobado</p>
                <p className="mt-0.5 font-extrabold text-[#06143d] tabular-nums">
                  {typeof verification.priceMatchesListing === 'boolean'
                    ? verification.priceMatchesListing
                      ? verification.listingPriceAtCheck
                        ? `${verification.listingPriceAtCheck} €/mes (coincide)`
                        : 'Coincide con la ficha'
                      : verification.newPriceSeen
                      ? `${verification.newPriceSeen} €/mes (antes ${verification.listingPriceAtCheck ?? '—'} €)`
                      : 'No coincide'
                    : verification.listingPriceAtCheck
                    ? `${verification.listingPriceAtCheck} €/mes`
                    : 'No indicado'}
                </p>
              </div>
            </div>

            {verification.checkedUrl && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#bae6fd] bg-[#f0f9ff]/70 px-3 py-2 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold tracking-wide text-[#0369a1] uppercase">
                    URL del anuncio comprobada
                  </p>
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 inline-flex max-w-full items-center gap-1.5 truncate font-mono text-xs font-bold text-[#0073b7] hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{verification.checkedUrl}</span>
                    </a>
                  ) : (
                    <p className="mt-0.5 truncate font-mono text-[#06143d]">
                      {verification.checkedUrl}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-[#bae6fd] bg-white px-2.5 text-[11px] font-bold text-[#0369a1] hover:bg-[#e0f2fe]"
                >
                  {copiedUrl ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedUrl ? 'Copiada' : 'Copiar URL'}</span>
                </button>
              </div>
            )}
          </section>

          {/* Complete Verification Audit Checklist */}
          <section className="rounded-xl border border-[#dce3ec] bg-[#f8fafc] p-4">
            <h3 className="text-xs font-extrabold tracking-wide text-[#06143d] uppercase">
              Auditoría completa de comprobaciones
            </h3>
            <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
              {auditItems.map((item) => {
                const isYes = item.value === true;
                const isNo = item.value === false;
                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#e2e8f0] bg-white px-3 py-2"
                  >
                    <span className="flex min-w-0 items-center gap-2 text-[#334155]">
                      {isYes ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0b7a4b]" />
                      ) : isNo ? (
                        <XCircle className="h-4 w-4 shrink-0 text-[#dc2626]" />
                      ) : (
                        <span
                          className="h-4 w-4 shrink-0 rounded-full border border-[#cbd5e1] bg-[#f1f5f9]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate font-medium">{item.label}</span>
                    </span>
                    <strong
                      className={`shrink-0 text-[11px] font-extrabold ${
                        isYes
                          ? 'text-[#0b7a4b]'
                          : isNo
                          ? 'text-[#dc2626]'
                          : 'text-[#94a3b8]'
                      }`}
                    >
                      {isYes
                        ? item.yesLabel || 'SÍ'
                        : isNo
                        ? item.noLabel || 'NO'
                        : '—'}
                    </strong>
                  </div>
                );
              })}
            </div>
          </section>

          {(() => {
            const obsLines = splitObservationLines(verification.verifierObservations);
            if (obsLines.length === 0) return null;
            return (
              <section
                aria-label="Observaciones del verificador"
                className="rounded-xl border border-[#bae6fd] bg-[#f0f9ff] px-4 py-3 text-xs"
              >
                <p className="flex items-center gap-1.5 font-extrabold text-[#0369a1] uppercase">
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Observaciones del verificador</span>
                </p>
                <ul className="mt-1.5 space-y-1 text-[#0c4a6e]">
                  {obsLines.map((line, idx) => (
                    <li key={`${idx}-${line}`} className="flex items-start gap-1.5 font-semibold leading-relaxed">
                      <span aria-hidden="true" className="mt-0.5 shrink-0">•</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })()}

          {verification.notes && (
            <section className="rounded-xl border border-[#fde68a] bg-[#fffbeb]/70 px-4 py-3 text-xs">
              <p className="font-extrabold text-[#92400e]">
                Observaciones registradas por el verificador:
              </p>
              <p className="mt-1 whitespace-pre-wrap leading-relaxed text-[#78350f]">
                {verification.notes}
              </p>
            </section>
          )}

          {/* Proof Screenshots Gallery */}
          <section>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#06143d] uppercase">
                <ImageIcon className="h-4 w-4 text-[#ff4d36]" />
                Capturas de pantalla adjuntas ({imageProofs.length})
              </h3>
              {loadingCloud && (
                <span className="inline-flex items-center gap-1 text-[11px] text-[#64748b]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Cargando pruebas...
                </span>
              )}
            </div>

            {imageProofs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] p-6 text-center text-xs text-[#64748b]">
                {loadingCloud
                  ? 'Buscando capturas guardadas...'
                  : pdfProofs.length > 0
                  ? 'No hay capturas sueltas de imagen; la prueba completa está guardada arriba en PDF.'
                  : 'No hay capturas de imagen cargadas todavía para esta verificación.'}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {imageProofs.map((proof) => (
                  <div
                    key={proof.id}
                    className="overflow-hidden rounded-xl border border-[#dce3ec] bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => setZoomImage(proof)}
                      className="group relative block aspect-video w-full overflow-hidden bg-slate-100"
                    >
                      <img
                        src={proof.dataUrl}
                        alt={proof.caption || VERIFICATION_PROOF_KIND_LABELS[proof.kind]}
                        className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                      <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-[#06143d]/80 px-2 py-1 text-[10px] font-bold text-white">
                        <ZoomIn className="h-3 w-3" />
                        Ampliar
                      </span>
                    </button>
                    <div className="px-3 py-2 text-xs">
                      <p className="font-bold text-[#06143d]">
                        {isWhatsAppReplyProof(proof)
                          ? 'WhatsApp · Respuesta del propietario'
                          : VERIFICATION_PROOF_KIND_LABELS[proof.kind]}
                      </p>
                      {stripProofInternalPrefix(proof.caption) && (
                        <p className="mt-0.5 truncate text-[#475569]">
                          {stripProofInternalPrefix(proof.caption)}
                        </p>
                      )}
                      <p className="mt-1 text-[10px] text-[#64748b] tabular-nums">
                        Subida: {formatExactTimestampEs(proof.uploadedAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="flex justify-end border-t border-[#e2e8f0] pt-4 print:hidden">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg bg-[#06143d] px-5 text-xs font-bold text-white hover:bg-[#102766]"
            >
              Cerrar informe
            </button>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/90 p-3 sm:p-6 print:hidden"
          onClick={(e) => {
            e.stopPropagation();
            setZoomImage(null);
          }}
        >
          <div className="mb-3 flex w-full max-w-6xl items-center justify-between gap-3 text-white">
            <div className="min-w-0 text-xs">
              <p className="truncate font-bold">
                {isWhatsAppReplyProof(zoomImage)
                  ? 'WhatsApp · Respuesta del propietario'
                  : VERIFICATION_PROOF_KIND_LABELS[zoomImage.kind]}
                {stripProofInternalPrefix(zoomImage.caption)
                  ? ` · ${stripProofInternalPrefix(zoomImage.caption)}`
                  : ''}
              </p>
              <p className="text-[11px] text-white/75 tabular-nums">
                {formatExactTimestampEs(zoomImage.uploadedAt)} ·{' '}
                {isPdfProofDataUrl(zoomImage.dataUrl)
                  ? `Archivo PDF · ${Math.round((zoomImage.sizeBytes || 0) / 1024)} KB`
                  : `${zoomImage.width}×${zoomImage.height}px`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {isPdfProofDataUrl(zoomImage.dataUrl) && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDownloadPdf(zoomImage);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#dc2626] px-3 text-xs font-bold text-white hover:bg-[#b91c1c]"
                >
                  <Download className="h-4 w-4" />
                  <span>Descargar PDF</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setZoomImage(null)}
                aria-label="Cerrar vista ampliada"
                className="rounded-lg bg-white/15 p-2 text-white hover:bg-white/25"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          {isPdfProofDataUrl(zoomImage.dataUrl) ? (
            zoomPdfUrl ? (
              <iframe
                src={zoomPdfUrl}
                title={zoomImage.caption || 'PDF de verificación'}
                onClick={(e) => e.stopPropagation()}
                className="h-[82vh] w-full max-w-5xl rounded-lg bg-white shadow-2xl"
              />
            ) : (
              <div
                onClick={(e) => e.stopPropagation()}
                className="rounded-lg bg-white px-6 py-8 text-center text-sm font-semibold text-[#06143d]"
              >
                No se pudo previsualizar este PDF aquí. Usa el botón «Descargar PDF».
              </div>
            )
          ) : (
            <img
              src={zoomImage.dataUrl}
              alt={zoomImage.caption || 'Captura ampliada'}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[82vh] max-w-full rounded-lg object-contain shadow-2xl"
            />
          )}
        </div>
      )}
    </div>
  );
}
