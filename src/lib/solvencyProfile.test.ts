import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSolvencyProfileWhatsAppLine,
  createDefaultSolvencyProfile,
  evaluateSolvencyTrafficLight,
  formatFileSizeKbMb,
  validateCertificateFile,
} from './solvencyProfile.ts';

test('evaluateSolvencyTrafficLight returns rojo, ambar, and verde accurately', () => {
  const incomplete = {
    ...createDefaultSolvencyProfile(),
    monthlyIncomeEur: 0,
    employmentType: 'sin_trabajo' as const,
    hasPassedInsuranceFilter: false,
  };
  assert.equal(evaluateSolvencyTrafficLight(incomplete, false).light, 'rojo');

  const medium = {
    ...createDefaultSolvencyProfile(),
    monthlyIncomeEur: 1200,
    employmentType: 'temporal_obra' as const,
    seniorityMonths: 4,
    hasPassedInsuranceFilter: false,
  };
  assert.equal(evaluateSolvencyTrafficLight(medium, false).light, 'ambar');

  const strong = {
    ...createDefaultSolvencyProfile(),
    monthlyIncomeEur: 1900,
    employmentType: 'indefinido' as const,
    seniorityMonths: 24,
    hasPassedInsuranceFilter: true,
  };
  const strongEval = evaluateSolvencyTrafficLight(strong, true);
  assert.equal(strongEval.light, 'verde');
  assert.ok(strongEval.score >= 70);
});

test('validateCertificateFile accepts PDF/JPG/PNG/WebP under 8MB and rejects invalid files', () => {
  assert.equal(
    validateCertificateFile({ name: 'cert.pdf', type: 'application/pdf', size: 250_000 }).ok,
    true
  );
  assert.equal(
    validateCertificateFile({ name: 'foto.png', type: 'image/png', size: 120_000 }).ok,
    true
  );
  assert.equal(
    validateCertificateFile({ name: 'script.exe', type: 'application/octet-stream', size: 5000 }).ok,
    false
  );
  assert.equal(
    validateCertificateFile({ name: 'huge.pdf', type: 'application/pdf', size: 9 * 1024 * 1024 }).ok,
    false
  );
  assert.equal(
    validateCertificateFile({ name: 'empty.pdf', type: 'application/pdf', size: 0 }).ok,
    false
  );
  assert.equal(formatFileSizeKbMb(1536), '2 KB');
  assert.equal(formatFileSizeKbMb(2 * 1024 * 1024), '2,00 MB');
});

test('buildSolvencyProfileWhatsAppLine includes traffic light status, income, and optional private cert mention', () => {
  const line = buildSolvencyProfileWhatsAppLine(
    {
      ...createDefaultSolvencyProfile(),
      monthlyIncomeEur: 1850,
      employmentType: 'indefinido',
      hasPassedInsuranceFilter: true,
    },
    true
  );
  assert.match(line, /Verde/);
  assert.match(line, /1\.850|1850/);
  assert.match(line, /aseguradora/i);
  assert.match(line, /Certificado de solvencia listo/i);
});
