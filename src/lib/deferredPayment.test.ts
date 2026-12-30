import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFERRED_DUE_DATE_LABEL,
  DEFERRED_PAYMENT_METHOD_LABEL,
  buildDeferredRentInvoiceConcept,
  canCancelDeferredInvoice,
  createDeferredRentInvoice,
  extractDeferredRentAmount,
  filterInvoicesByStatus,
  findDeferredInvoiceForListing,
  getDeferredListingStatus,
  isDeferredRentInvoice,
  isPendingDeferredInvoice,
  removePendingDeferredInvoice,
} from './deferredPayment';
import { BillingInvoice } from '../types';

const sampleListing = {
  id: 'lst-101',
  price: 450,
  type: 'Habitación' as const,
  city: 'Valencia',
  neighborhood: 'Benimaclet',
};

test('extractDeferredRentAmount returns exact positive rent price or null for invalid prices', () => {
  assert.equal(extractDeferredRentAmount({ price: 450 }), 450);
  assert.equal(extractDeferredRentAmount({ price: 1250.556 }), 1250.56);
  assert.equal(extractDeferredRentAmount({ price: 0 }), null);
  assert.equal(extractDeferredRentAmount({ price: -300 }), null);
  assert.equal(extractDeferredRentAmount({ price: Number.NaN }), null);
});

test('buildDeferredRentInvoiceConcept includes reference, location, and respects 200 char limit', () => {
  const concept = buildDeferredRentInvoiceConcept(sampleListing, 'RP-0042');
  assert.match(concept, /Pago en diferido/i);
  assert.match(concept, /RP-0042/);
  assert.match(concept, /Benimaclet, Valencia/);
  assert.ok(concept.length <= 200);

  const longConcept = buildDeferredRentInvoiceConcept(
    { ...sampleListing, neighborhood: 'A'.repeat(250) },
    'RP-0042'
  );
  assert.equal(longConcept.length, 200);
});

test('createDeferredRentInvoice builds pending invoice for 1 month rent due upon reservation', () => {
  const inv = createDeferredRentInvoice(
    [],
    sampleListing,
    'RP-0042',
    new Date('2026-12-29T12:00:00Z')
  );
  assert.equal(inv.amount, 450);
  assert.equal(inv.status, 'Pendiente');
  assert.equal(inv.dueDate, DEFERRED_DUE_DATE_LABEL);
  assert.equal(inv.paymentMethod, DEFERRED_PAYMENT_METHOD_LABEL);
  assert.equal(isDeferredRentInvoice(inv), true);
  assert.equal(typeof inv.baseAmount, 'number');
  assert.equal(typeof inv.taxAmount, 'number');
  assert.equal(Number(((inv.baseAmount || 0) + (inv.taxAmount || 0)).toFixed(2)), 450);
});

test('findDeferredInvoiceForListing matches exact reference and avoids substring collisions', () => {
  const inv1: BillingInvoice = createDeferredRentInvoice([], sampleListing, 'RP-001');
  const inv2: BillingInvoice = createDeferredRentInvoice([inv1], { ...sampleListing, id: 'lst-102' }, 'RP-0012');

  assert.equal(findDeferredInvoiceForListing([inv2], 'RP-001'), null);
  assert.equal(findDeferredInvoiceForListing([inv1, inv2], 'RP-001')?.id, inv1.id);
  assert.equal(findDeferredInvoiceForListing([inv1, inv2], 'RP-0012')?.id, inv2.id);
});

test('getDeferredListingStatus tracks available, pending, and paid states', () => {
  assert.equal(getDeferredListingStatus([], 'RP-0042').state, 'available');

  const pending = createDeferredRentInvoice([], sampleListing, 'RP-0042');
  assert.equal(getDeferredListingStatus([pending], 'RP-0042').state, 'pending');

  const paid: BillingInvoice = { ...pending, status: 'Pagada', paidAt: '2026-12-29T13:00:00Z' };
  assert.equal(getDeferredListingStatus([pending, paid], 'RP-0042').state, 'paid');
});

test('filterInvoicesByStatus isolates pending deferred reservation invoices accurately', () => {
  const deferredPending = createDeferredRentInvoice([], sampleListing, 'RP-0042');
  const deferredPaid: BillingInvoice = {
    ...createDeferredRentInvoice([deferredPending], { ...sampleListing, id: 'lst-102' }, 'RP-0043'),
    status: 'Pagada',
    paidAt: '2026-12-29T14:00:00Z',
  };
  const regularPending: BillingInvoice = {
    id: 'inv-regular-1',
    number: 'FAC-2026-0099',
    date: '29/12/2026',
    dueDate: '05/01/2027',
    concept: 'Acceso Premium 30 días',
    amount: 10,
    status: 'Pendiente',
    paymentMethod: 'Tarjeta',
  };
  const list = [deferredPending, deferredPaid, regularPending];

  assert.equal(isPendingDeferredInvoice(deferredPending), true);
  assert.equal(isPendingDeferredInvoice(deferredPaid), false);
  assert.equal(isPendingDeferredInvoice(regularPending), false);
  assert.equal(filterInvoicesByStatus(list, 'all').length, 3);
  assert.equal(filterInvoicesByStatus(list, 'pending').length, 2);
  assert.deepEqual(
    filterInvoicesByStatus(list, 'deferred_pending').map((i) => i.id),
    [deferredPending.id]
  );
  assert.deepEqual(
    filterInvoicesByStatus(list, 'paid').map((i) => i.id),
    [deferredPaid.id]
  );
});

test('removePendingDeferredInvoice only removes pending deferred invoices', () => {
  const deferredPending = createDeferredRentInvoice([], sampleListing, 'RP-0042');
  const deferredPaid: BillingInvoice = {
    ...createDeferredRentInvoice([deferredPending], { ...sampleListing, id: 'lst-102' }, 'RP-0043'),
    status: 'Pagada',
    paidAt: '2026-12-29T14:00:00Z',
  };
  const regularPending: BillingInvoice = {
    id: 'inv-regular-1',
    number: 'FAC-2026-0099',
    date: '29/12/2026',
    dueDate: '05/01/2027',
    concept: 'Acceso Premium 30 días',
    amount: 10,
    status: 'Pendiente',
    paymentMethod: 'Tarjeta',
  };
  const list = [deferredPending, deferredPaid, regularPending];

  assert.equal(canCancelDeferredInvoice(deferredPending), true);
  assert.equal(canCancelDeferredInvoice(deferredPaid), false);
  assert.equal(canCancelDeferredInvoice(regularPending), false);

  const blockedPaid = removePendingDeferredInvoice(list, deferredPaid.id);
  assert.equal(blockedPaid.removed, null);
  assert.equal(blockedPaid.next.length, 3);

  const blockedRegular = removePendingDeferredInvoice(list, regularPending.id);
  assert.equal(blockedRegular.removed, null);
  assert.equal(blockedRegular.next.length, 3);

  const allowed = removePendingDeferredInvoice(list, deferredPending.id);
  assert.equal(allowed.removed?.id, deferredPending.id);
  assert.equal(allowed.next.length, 2);
});

