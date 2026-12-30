import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_GLOBAL_CONDITIONS,
  calculateCommissionSplit,
  detectVisitServiceOrders,
  getAdminPct,
  getAllowedChildRoles,
  getVisibleCrmUsers,
  isValidConditionsSplit,
  sanitizeVisitAppointments,
  summarizeVisitAppointments,
} from './crm';
import { CrmUserRecord } from '../types';

function makeUser(overrides: Partial<CrmUserRecord>): CrmUserRecord {
  const now = new Date().toISOString();
  return {
    uid: overrides.uid || 'u',
    displayName: overrides.displayName || 'User',
    email: overrides.email || 'u@test.com',
    phone: '',
    preferredProvince: 'Valencia',
    taxId: '',
    billingAddress: '',
    role: overrides.role || 'cliente',
    plan: overrides.plan || 'freemium',
    status: 'activo',
    parentId: overrides.parentId || '',
    distributorId: overrides.distributorId || '',
    referralCode: overrides.referralCode || 'TEST01',
    invitedBy: '',
    createdAt: now,
    lastLoginAt: now,
    loginCount: 1,
    loginHistory: [now],
    totalPaid: 0,
    invoicesCount: 0,
    pendingInvoicesCount: 0,
    unlockedCount: 0,
    unlockCredits: 0,
    favoritesCount: 0,
    contactedCount: 0,
    noAnswerCount: 0,
    discardedCount: 0,
    unavailableCount: 0,
    rejectedCount: 0,
    rentedCount: 0,
    invoices: [],
    customConditions: overrides.customConditions ?? null,
    crmNotes: [],
    source: 'local',
  };
}

test('default global split gives 10% distributor, 40% affiliate, 50% admin on 100 EUR', () => {
  const admin = makeUser({ uid: 'admin', role: 'central', displayName: 'Admin' });
  const dist = makeUser({ uid: 'dist', role: 'distribuidor', parentId: 'admin', displayName: 'Dist 1' });
  const aff = makeUser({ uid: 'aff', role: 'afiliado', parentId: 'dist', distributorId: 'dist', displayName: 'Afil 1' });
  const client = makeUser({ uid: 'cli', role: 'cliente', parentId: 'aff', distributorId: 'dist', plan: 'premium', displayName: 'Cliente 1' });
  const byId = new Map([admin, dist, aff, client].map((u) => [u.uid, u]));

  const split = calculateCommissionSplit(100, client, byId, DEFAULT_GLOBAL_CONDITIONS);
  assert.equal(split.distributorEur, 10);
  assert.equal(split.affiliateEur, 40);
  assert.equal(split.adminEur, 50);
  assert.equal(split.distributorPct, 10);
  assert.equal(split.affiliatePct, 40);
  assert.equal(split.adminPct, 50);
});

test('custom override on a single affiliate affects only that branch and admin keeps remainder', () => {
  const admin = makeUser({ uid: 'admin', role: 'central' });
  const dist = makeUser({ uid: 'dist', role: 'distribuidor', parentId: 'admin' });
  const affCustom = makeUser({
    uid: 'aff1',
    role: 'afiliado',
    parentId: 'dist',
    distributorId: 'dist',
    customConditions: {
      ...DEFAULT_GLOBAL_CONDITIONS,
      affiliatePct: 30,
    },
  });
  const affGlobal = makeUser({
    uid: 'aff2',
    role: 'afiliado',
    parentId: 'dist',
    distributorId: 'dist',
  });
  const cli1 = makeUser({ uid: 'cli1', role: 'cliente', parentId: 'aff1', distributorId: 'dist' });
  const cli2 = makeUser({ uid: 'cli2', role: 'cliente', parentId: 'aff2', distributorId: 'dist' });
  const byId = new Map([admin, dist, affCustom, affGlobal, cli1, cli2].map((u) => [u.uid, u]));

  const s1 = calculateCommissionSplit(100, cli1, byId, DEFAULT_GLOBAL_CONDITIONS);
  assert.equal(s1.distributorEur, 10);
  assert.equal(s1.affiliateEur, 30);
  assert.equal(s1.adminEur, 60);

  const s2 = calculateCommissionSplit(100, cli2, byId, DEFAULT_GLOBAL_CONDITIONS);
  assert.equal(s2.distributorEur, 10);
  assert.equal(s2.affiliateEur, 40);
  assert.equal(s2.adminEur, 50);
});

test('hierarchy visibility isolates distributors and affiliates strictly to their subtree', () => {
  const admin = makeUser({ uid: 'admin', role: 'central' });
  const distA = makeUser({ uid: 'distA', role: 'distribuidor', parentId: 'admin' });
  const distB = makeUser({ uid: 'distB', role: 'distribuidor', parentId: 'admin' });
  const affA1 = makeUser({ uid: 'affA1', role: 'afiliado', parentId: 'distA', distributorId: 'distA' });
  const affB1 = makeUser({ uid: 'affB1', role: 'afiliado', parentId: 'distB', distributorId: 'distB' });
  const cliA1 = makeUser({ uid: 'cliA1', role: 'cliente', parentId: 'affA1', distributorId: 'distA' });
  const cliB1 = makeUser({ uid: 'cliB1', role: 'cliente', parentId: 'affB1', distributorId: 'distB' });
  const all = [admin, distA, distB, affA1, affB1, cliA1, cliB1];

  assert.equal(getVisibleCrmUsers(all, 'admin', 'central').length, 7);
  assert.deepEqual(
    getVisibleCrmUsers(all, 'distA', 'distribuidor').map((u) => u.uid).sort(),
    ['affA1', 'cliA1', 'distA']
  );
  assert.deepEqual(
    getVisibleCrmUsers(all, 'affA1', 'afiliado').map((u) => u.uid).sort(),
    ['affA1', 'cliA1']
  );
  assert.deepEqual(
    getVisibleCrmUsers(all, 'cliA1', 'cliente').map((u) => u.uid),
    ['cliA1']
  );
});

test('commission split validation prevents exceeding 100%', () => {
  assert.equal(isValidConditionsSplit({ distributorPct: 10, houseHunterPct: 0, affiliatePct: 40 }), true);
  assert.equal(getAdminPct({ distributorPct: 10, houseHunterPct: 0, affiliatePct: 40 }), 50);
  assert.equal(isValidConditionsSplit({ distributorPct: 60, houseHunterPct: 20, affiliatePct: 30 }), false);
});

test('verificador and captador can create both afiliado and cliente users', () => {
  assert.deepEqual(getAllowedChildRoles('verificador'), ['afiliado', 'cliente']);
  assert.deepEqual(getAllowedChildRoles('captador'), ['afiliado', 'cliente']);
  assert.ok(getAllowedChildRoles('central').includes('captador'));
  assert.ok(getAllowedChildRoles('distribuidor').includes('captador'));
});

test('detectVisitServiceOrders detects paid VIP 95 EUR and per-appointment 10 EUR orders accurately', () => {
  const result = detectVisitServiceOrders([
    {
      concept: 'Contactamos con el propietario por ti y te ponemos visitas',
      status: 'Pagada',
    },
    {
      concept: 'Te cobramos por cita concertada × 3',
      status: 'Pagada',
    },
    {
      concept: 'Pedido a la carta (3 arts.) · 2 citas concertadas',
      status: 'Pagada',
    },
    {
      concept: 'Te cobramos por cita concertada × 5',
      status: 'Pendiente',
    },
  ]);
  assert.deepEqual(result, {
    hasVipVisits: true,
    hasPerAppointment: true,
    appointmentCount: 5,
  });

  const none = detectVisitServiceOrders([
    { concept: 'Acceso a todos los contactos (7 días)', status: 'Pagada' },
  ]);
  assert.deepEqual(none, {
    hasVipVisits: false,
    hasPerAppointment: false,
    appointmentCount: 0,
  });
});

test('sanitizeVisitAppointments and summarizeVisitAppointments handle statuses and invalid entries', () => {
  const sanitized = sanitizeVisitAppointments([
    {
      id: 'a1',
      status: 'confirmada',
      visitDate: '2026-12-30',
      visitTime: '17:30',
      ownerName: 'Carlos Pérez',
      ownerPhone: '600123123',
      listingRef: 'RP-0012',
    },
    {
      id: 'a2',
      status: 'realizada',
      visitDate: '2026-12-28',
      ownerName: 'Marta López',
    },
    {
      id: 'a3',
      status: 'otro_invalido',
      ownerName: 'Luis',
    },
    {
      id: 'missing-owner',
      status: 'pendiente',
      ownerName: '   ',
    },
  ]);

  assert.equal(sanitized.length, 3);
  assert.equal(sanitized[0].status, 'confirmada');
  assert.equal(sanitized[1].status, 'realizada');
  assert.equal(sanitized[2].status, 'pendiente');

  assert.deepEqual(summarizeVisitAppointments(sanitized), {
    total: 3,
    pendiente: 1,
    confirmada: 1,
    realizada: 1,
  });
});

