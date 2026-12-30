import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SOLVENCY_GRADE_SCALE,
  buildSolvencyWhatsAppSummary,
  buildTenantGapComparison,
  createEmptySolvencyInput,
  evaluateSolvencyDeclaration,
  formatSeniorityLabel,
} from './solvencyCertificate';

test('employment scoring ranks unemployed < temporary < fixed-term < indefinite < public servant', () => {
  const base = {
    ...createEmptySolvencyInput('2026-12-29'),
    fullName: 'Persona Ejemplo',
    incomeMonth1: 1500,
    incomeMonth2: 1500,
    incomeMonth3: 1500,
    seniorityMonths: 18,
    targetRent: 500,
    leaseDurationMonths: 12,
    advanceMonths: 0,
    declaresNoDebts: true,
    declaresTrueIncome: true,
    understandsSelfDeclaration: true,
  };

  const sinTrabajo = evaluateSolvencyDeclaration({
    ...base,
    employmentType: 'sin_trabajo',
    incomeMonth1: 0,
    incomeMonth2: 0,
    incomeMonth3: 0,
  });
  const temporal = evaluateSolvencyDeclaration({
    ...base,
    employmentType: 'temporal_obra',
  });
  const indefinido = evaluateSolvencyDeclaration({
    ...base,
    employmentType: 'indefinido',
  });
  const funcionario = evaluateSolvencyDeclaration({
    ...base,
    employmentType: 'funcionario',
  });

  assert.ok(sinTrabajo.score < temporal.score);
  assert.ok(temporal.score < indefinido.score);
  assert.ok(indefinido.score < funcionario.score);
  assert.equal(sinTrabajo.grade.grade, 'G');
  assert.ok(['A+', 'A'].includes(funcionario.grade.grade));
});

test('prepaying 100% of the lease duration grants A+ and 100/100 coverage even without current job', () => {
  const res = evaluateSolvencyDeclaration({
    ...createEmptySolvencyInput('2026-12-29'),
    fullName: 'Inquilino Adelanto Total',
    employmentType: 'sin_trabajo',
    incomeMonth1: 0,
    incomeMonth2: 0,
    incomeMonth3: 0,
    leaseDurationMonths: 3,
    advanceMonths: 3,
    declaresNoDebts: true,
    declaresTrueIncome: true,
    understandsSelfDeclaration: true,
  });

  assert.equal(res.isFullPeriodPrepaid, true);
  assert.equal(res.advanceCoveragePct, 100);
  assert.equal(res.score, 100);
  assert.equal(res.grade.grade, 'A+');
  assert.equal(res.viabilityBand, 'verde');
});

test('averages the 3 monthly incomes and calculates 30% and 35% rent limits accurately', () => {
  const res = evaluateSolvencyDeclaration({
    ...createEmptySolvencyInput('2026-12-29'),
    incomeMonth1: 1800,
    incomeMonth2: 2000,
    incomeMonth3: 2200,
    targetRent: 700,
  });

  assert.equal(res.averageMonthlyIncome, 2000);
  assert.equal(res.reportedMonthsCount, 3);
  assert.equal(res.recommendedMaxRent30, 600);
  assert.equal(res.recommendedMaxRent35, 700);
  assert.equal(res.effortRatioPct, 35);
});

test('respects showEmploymentOnCertificate toggle in WhatsApp summary and avoids external registry claims', () => {
  const inputHidden = {
    ...createEmptySolvencyInput('2026-12-29'),
    fullName: 'Lucía Ejemplo',
    employmentType: 'temporal_obra' as const,
    seniorityMonths: 14,
    incomeMonth1: 1600,
    incomeMonth2: 1600,
    incomeMonth3: 1600,
    showEmploymentOnCertificate: false,
  };
  const ev = evaluateSolvencyDeclaration(inputHidden);
  const textHidden = buildSolvencyWhatsAppSummary(inputHidden, ev);
  assert.ok(!textHidden.includes('Situación laboral:'));
  assert.ok(textHidden.includes('Sin consulta a bases de datos externas'));

  const inputShown = { ...inputHidden, showEmploymentOnCertificate: true };
  const textShown = buildSolvencyWhatsAppSummary(inputShown, ev);
  assert.ok(textShown.includes('Situación laboral:'));
  assert.ok(textShown.includes('1 año y 2 meses'));
});

test('scale defines A+ through G in descending score order and formats seniority cleanly', () => {
  assert.deepEqual(
    SOLVENCY_GRADE_SCALE.map((g) => g.grade),
    ['A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G']
  );
  assert.equal(formatSeniorityLabel(0), 'Menos de 1 mes');
  assert.equal(formatSeniorityLabel(6), '6 meses');
  assert.equal(formatSeniorityLabel(12), '1 año');
  assert.equal(formatSeniorityLabel(26), '2 años y 2 meses');
});

test('buildTenantGapComparison computes income gap, contract/seniority status, and legal alternatives', () => {
  const lowInput = {
    ...createEmptySolvencyInput('2026-12-29'),
    targetRent: 1000,
    incomeMonth1: 1500,
    incomeMonth2: 1500,
    incomeMonth3: 1500,
    employmentType: 'temporal_obra' as const,
    seniorityMonths: 4,
    hasGuarantorPayroll: false,
    hasGuarantorProperty: false,
  };
  const lowGap = buildTenantGapComparison(
    lowInput,
    evaluateSolvencyDeclaration(lowInput)
  );
  assert.equal(lowGap.referenceRent, 1000);
  assert.equal(lowGap.targetIncome3x, 3000);
  assert.equal(lowGap.incomeGap3x, 1500);
  assert.equal(lowGap.incomeStatus, 'pendiente');
  assert.equal(lowGap.contractStatus, 'pendiente');
  assert.equal(lowGap.seniorityStatus, 'pendiente');
  assert.ok(lowGap.legalAlternatives.length >= 2);

  const strongInput = {
    ...createEmptySolvencyInput('2026-12-29'),
    targetRent: 900,
    incomeMonth1: 3000,
    incomeMonth2: 3000,
    incomeMonth3: 3000,
    employmentType: 'indefinido' as const,
    seniorityMonths: 24,
    advanceMonths: 2,
  };
  const strongGap = buildTenantGapComparison(
    strongInput,
    evaluateSolvencyDeclaration(strongInput)
  );
  assert.equal(strongGap.incomeGap3x, 0);
  assert.equal(strongGap.incomeStatus, 'cumple');
  assert.equal(strongGap.contractStatus, 'cumple');
  assert.equal(strongGap.seniorityStatus, 'cumple');
});
