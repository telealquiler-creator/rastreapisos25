import { BillingInvoice, PropertyListing } from '../types';
import { computeTaxBreakdown, getNextInvoiceNumber } from './billing';
import { formatTodaySpanishDate } from './dateFilter';

export const DEFERRED_PAYMENT_METHOD_LABEL = 'Diferido (al reservar)';
export const DEFERRED_DUE_DATE_LABEL = 'Al reservar';

export type DeferredPaymentState = 'available' | 'pending' | 'paid';

/**
 * Extracts a safe, valid positive monthly rent amount (EUR) from a listing.
 * Returns null if the listing has no valid positive price.
 */
export function extractDeferredRentAmount(
  listing: Pick<PropertyListing, 'price'>
): number | null {
  const raw = Number(listing?.price);
  if (!Number.isFinite(raw) || raw <= 0 || raw > 100000) {
    return null;
  }
  return Number(raw.toFixed(2));
}

/**
 * Formats a concise invoice concept capped at 200 chars (Firestore schema limit).
 */
export function buildDeferredRentInvoiceConcept(
  listing: Pick<PropertyListing, 'type' | 'city' | 'neighborhood'>,
  rastreaRef: string
): string {
  const ref = rastreaRef.trim();
  const area =
    listing.neighborhood &&
    listing.neighborhood.trim().toLowerCase() !== listing.city.trim().toLowerCase()
      ? `${listing.neighborhood.trim()}, ${listing.city.trim()}`
      : listing.city.trim();
  const locationPart = area ? ` en ${area}` : '';
  const concept = `Pago en diferido (1 mensualidad) · ${ref} · ${listing.type}${locationPart} (al reservar)`;
  return concept.length > 200 ? concept.slice(0, 197) + '...' : concept;
}

/**
 * Returns true if an invoice belongs to the deferred monthly rent service.
 */
export function isDeferredRentInvoice(
  invoice: Pick<BillingInvoice, 'concept' | 'paymentMethod' | 'dueDate'>
): boolean {
  const concept = (invoice.concept || '').toLowerCase();
  const method = (invoice.paymentMethod || '').toLowerCase();
  const dueDate = (invoice.dueDate || '').toLowerCase();
  return (
    concept.includes('pago en diferido') ||
    method.startsWith('diferido') ||
    dueDate === 'al reservar'
  );
}

/**
 * Escapes special regex characters in a listing reference (e.g. RP-0001).
 */
function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Finds an existing deferred rent invoice matching a specific listing reference.
 * Prioritizes a paid invoice over a pending one if both exist.
 */
export function findDeferredInvoiceForListing(
  invoices: BillingInvoice[],
  rastreaRef: string
): BillingInvoice | null {
  const ref = rastreaRef.trim();
  if (!ref || !Array.isArray(invoices) || invoices.length === 0) return null;
  const tokenRe = new RegExp(`(^|[^A-Za-z0-9-])${escapeRegex(ref)}([^A-Za-z0-9-]|$)`, 'i');

  const matches = invoices.filter(
    (inv) => isDeferredRentInvoice(inv) && tokenRe.test(inv.concept || '')
  );
  if (matches.length === 0) return null;
  const paid = matches.find((inv) => inv.status === 'Pagada');
  return paid || matches[0];
}

/**
 * Returns the UI state and linked invoice for a listing's deferred payment button.
 */
export function getDeferredListingStatus(
  invoices: BillingInvoice[],
  rastreaRef: string
): { state: DeferredPaymentState; invoice: BillingInvoice | null } {
  const match = findDeferredInvoiceForListing(invoices, rastreaRef);
  if (!match) return { state: 'available', invoice: null };
  return {
    state: match.status === 'Pagada' ? 'paid' : 'pending',
    invoice: match,
  };
}

/**
 * Creates a pending deferred invoice equivalent to 1 month of rent for the given listing.
 */
export function createDeferredRentInvoice(
  existing: BillingInvoice[],
  listing: Pick<PropertyListing, 'id' | 'price' | 'type' | 'city' | 'neighborhood'>,
  rastreaRef: string,
  baseDate = new Date()
): BillingInvoice {
  const rentAmount = extractDeferredRentAmount(listing);
  if (rentAmount === null) {
    throw new Error('Este anuncio no tiene un precio mensual válido para pago en diferido.');
  }
  const { baseAmount, taxRate, taxAmount } = computeTaxBreakdown(rentAmount);
  const number = getNextInvoiceNumber(existing, baseDate.getFullYear());
  const cleanListingSlug = listing.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'ad';

  return {
    id: `def-${cleanListingSlug}-${Date.now()}`,
    number,
    date: formatTodaySpanishDate(baseDate),
    dueDate: DEFERRED_DUE_DATE_LABEL,
    concept: buildDeferredRentInvoiceConcept(listing, rastreaRef),
    amount: rentAmount,
    baseAmount,
    taxRate,
    taxAmount,
    status: 'Pendiente',
    paymentMethod: DEFERRED_PAYMENT_METHOD_LABEL,
  };
}

export type InvoiceStatusFilter = 'all' | 'pending' | 'deferred_pending' | 'paid';

/**
 * Returns true if an invoice is a pending deferred monthly rent reservation invoice.
 */
export function isPendingDeferredInvoice(
  invoice: Pick<BillingInvoice, 'status' | 'concept' | 'paymentMethod' | 'dueDate'>
): boolean {
  return invoice.status === 'Pendiente' && isDeferredRentInvoice(invoice);
}

/**
 * Only pending deferred invoices can be canceled by the user without contacting support.
 */
export function canCancelDeferredInvoice(
  invoice: Pick<BillingInvoice, 'status' | 'concept' | 'paymentMethod' | 'dueDate'>
): boolean {
  return isPendingDeferredInvoice(invoice);
}

/**
 * Filters invoices according to the selected Facturas status tab.
 */
export function filterInvoicesByStatus(
  invoices: BillingInvoice[],
  filter: InvoiceStatusFilter
): BillingInvoice[] {
  if (!Array.isArray(invoices)) return [];
  if (filter === 'pending') {
    return invoices.filter((inv) => inv.status === 'Pendiente');
  }
  if (filter === 'deferred_pending') {
    return invoices.filter((inv) => isPendingDeferredInvoice(inv));
  }
  if (filter === 'paid') {
    return invoices.filter((inv) => inv.status === 'Pagada');
  }
  return invoices;
}

/**
 * Safely removes a pending deferred invoice by id.
 * Refuses to remove paid or non-deferred invoices.
 */
export function removePendingDeferredInvoice(
  invoices: BillingInvoice[],
  invoiceId: string
): { next: BillingInvoice[]; removed: BillingInvoice | null } {
  if (!Array.isArray(invoices) || !invoiceId) {
    return { next: invoices, removed: null };
  }
  const target = invoices.find((inv) => inv.id === invoiceId);
  if (!target || !canCancelDeferredInvoice(target)) {
    return { next: invoices, removed: null };
  }
  return {
    next: invoices.filter((inv) => inv.id !== invoiceId),
    removed: target,
  };
}

