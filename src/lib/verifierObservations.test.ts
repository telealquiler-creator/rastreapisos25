import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VERIFIER_FULL_OBSERVATION_GROUPS,
  VERIFIER_OBSERVATION_PRESETS,
  appendObservationPreset,
  buildAvailableFromPresetText,
  buildVisitFromPresetText,
  canContactViaWhatsApp,
  countSelectedInGroup,
  filterObservationGroups,
  hasOwnerReplied,
  isLikelyWhatsAppMobile,
  isObservationPresetIncluded,
  matchesVerificationFilters,
  removeObservationPreset,
  sanitizeVerifierObservations,
  splitObservationLines,
} from './verifierObservations';
import type { ListingVerificationRecord } from '../types';

const baseVerification: ListingVerificationRecord = {
  id: 'l-1',
  listingId: 'l-1',
  rastreaReference: 'RP-0001',
  portal: 'Idealista',
  portalRef: 'ID-123',
  checkedUrl: 'https://www.idealista.com/inmueble/123/',
  status: 'publicado',
  verifierUid: 'v-1',
  verifierName: 'Ana',
  sessionId: 's-1',
  sessionStartedAt: '2026-12-29T09:00:00.000Z',
  clickedAdAt: '2026-12-29T09:05:00.000Z',
  verifiedAt: '2026-12-29T09:08:00.000Z',
  phoneConfirmed: true,
  seenPhoneMasked: '612 *** 78',
  advertiserNameConfirmed: true,
  seenAdvertiserName: 'Marta',
  hasDateTimeVisible: true,
  hasUrlVisible: true,
  hasContactVisible: true,
  proofCount: 1,
  proofIds: ['p-1'],
  notes: '',
};

test('presets include all requested tenant/profile options', () => {
  const labels = VERIFIER_OBSERVATION_PRESETS.map((p) => p.label);
  assert.deepEqual(labels, [
    'Solo estudiante chico',
    'Solo estudiante chica',
    'Solo trabajador chico',
    'Solo trabajadora chica',
    'Admite autónomos',
  ]);
});

test('buildVisitFromPresetText formats ISO date into Spanish DD/MM/YYYY or placeholder', () => {
  assert.equal(
    buildVisitFromPresetText('2027-01-15'),
    'Se puede visitar a partir del 15/01/2027.'
  );
  assert.equal(
    buildVisitFromPresetText(''),
    'Se puede visitar a partir del X día.'
  );
});

test('appendObservationPreset appends cleanly and avoids duplicate lines', () => {
  let text = '';
  text = appendObservationPreset(text, 'Solo estudiante chica.');
  assert.equal(text, 'Solo estudiante chica.');

  text = appendObservationPreset(text, 'solo estudiante chica');
  assert.equal(text, 'Solo estudiante chica.');

  text = appendObservationPreset(text, 'Admite autónomos.');
  assert.equal(text, 'Solo estudiante chica.\nAdmite autónomos.');

  assert.deepEqual(splitObservationLines(text), [
    'Solo estudiante chica.',
    'Admite autónomos.',
  ]);
  assert.equal(sanitizeVerifierObservations('  línea 1  \n\n  línea 2 '), 'línea 1\nlínea 2');
});

test('isLikelyWhatsAppMobile detects Spanish mobile numbers accurately', () => {
  assert.equal(isLikelyWhatsAppMobile('612 345 678'), true);
  assert.equal(isLikelyWhatsAppMobile('+34 722 111 222'), true);
  assert.equal(isLikelyWhatsAppMobile('0034600111222'), true);
  assert.equal(isLikelyWhatsAppMobile('963 123 456'), false);
  assert.equal(isLikelyWhatsAppMobile(''), false);
});

test('hasOwnerReplied checks flag or WA reply proof caption prefix', () => {
  assert.equal(hasOwnerReplied(null, []), false);
  assert.equal(hasOwnerReplied({ ownerReplied: false }, []), false);
  assert.equal(hasOwnerReplied({ ownerReplied: true }, []), true);
  assert.equal(
    hasOwnerReplied(
      { ownerReplied: false },
      [{ kind: 'whatsapp_conversacion', caption: '[WA_RESPUESTA] si se puede' }]
    ),
    true
  );
});

test('canContactViaWhatsApp respects verifier override and falls back to mobile check', () => {
  assert.equal(
    canContactViaWhatsApp(
      { phoneFull: '963 123 456' },
      { whatsappContactable: true },
      []
    ),
    true
  );
  assert.equal(
    canContactViaWhatsApp(
      { phoneFull: '612 345 678' },
      { whatsappContactable: false },
      []
    ),
    false
  );
  assert.equal(
    canContactViaWhatsApp({ phoneFull: '612 345 678' }, null, []),
    true
  );
  assert.equal(
    canContactViaWhatsApp({ phoneFull: '963 123 456' }, null, []),
    false
  );
});

test('matchesVerificationFilters enforces verified, WhatsApp, and owner reply filters', () => {
  const mobileListing = { phoneFull: '612 345 678' };
  const landlineListing = { phoneFull: '963 123 456' };

  assert.equal(
    matchesVerificationFilters(mobileListing, null, [], {
      onlyVerified: true,
      onlyWhatsAppContactable: false,
      onlyOwnerReplies: false,
    }),
    false
  );
  assert.equal(
    matchesVerificationFilters(mobileListing, baseVerification, [], {
      onlyVerified: true,
      onlyWhatsAppContactable: true,
      onlyOwnerReplies: false,
    }),
    true
  );
  assert.equal(
    matchesVerificationFilters(landlineListing, baseVerification, [], {
      onlyVerified: true,
      onlyWhatsAppContactable: true,
      onlyOwnerReplies: false,
    }),
    false
  );
  assert.equal(
    matchesVerificationFilters(
      mobileListing,
      { ...baseVerification, ownerReplied: true },
      [],
      {
        onlyVerified: true,
        onlyWhatsAppContactable: true,
        onlyOwnerReplies: true,
      }
    ),
    true
  );
});

test('full normal observation groups stay rich while avoiding substring collisions on toggle', () => {
  assert.ok(VERIFIER_FULL_OBSERVATION_GROUPS.length >= 6);
  const totalOptions = VERIFIER_FULL_OBSERVATION_GROUPS.reduce(
    (sum, g) => sum + g.presets.length,
    0
  );
  assert.ok(totalOptions >= 70);

  let text = '';
  text = appendObservationPreset(text, 'No admite mascotas.');
  assert.equal(isObservationPresetIncluded(text, 'No admite mascotas.'), true);
  assert.equal(isObservationPresetIncluded(text, 'Admite mascotas.'), false);

  text = appendObservationPreset(text, '1 mes de fianza.');
  const gastosGroup = VERIFIER_FULL_OBSERVATION_GROUPS.find((g) => g.id === 'gastos')!;
  assert.equal(countSelectedInGroup(text, gastosGroup), 1);

  text = removeObservationPreset(text, 'No admite mascotas.');
  assert.equal(text, '1 mes de fianza.');
  assert.equal(
    buildAvailableFromPresetText('2027-02-01'),
    'Disponible para entrar desde el 01/02/2027.'
  );

  const filtered = filterObservationGroups(VERIFIER_FULL_OBSERVATION_GROUPS, 'all', 'nomina');
  assert.ok(filtered.length > 0);
  assert.ok(filtered.some((g) => g.presets.some((p) => p.label.toLowerCase().includes('nómina'))));
});

