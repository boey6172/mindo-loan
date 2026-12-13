import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSchedule, fromCents, quotePayoff } from './loanComputation.js';

const sampleInput = {
  principal: '750000.00',
  annualRate: 15,
  termCount: 36,
  frequency: 'monthly',
  method: 'reducing_balance',
  startDate: '2026-01-01',
};

test('reducing-balance sample matches the locked centavo schedule', () => {
  const schedule = buildSchedule(sampleInput);
  assert.equal(fromCents(schedule.contractualPaymentCents), '25999.00');
  const [first, second] = schedule.rows;
  assert.equal(first.dueDate, '2026-02-01');
  assert.equal(fromCents(first.beginningCents), '750000.00');
  assert.equal(fromCents(first.interestCents), '9375.00');
  assert.equal(fromCents(first.principalCents), '16624.00');
  assert.equal(fromCents(first.paymentCents), '25999.00');
  assert.equal(fromCents(first.endingCents), '733376.00');
  assert.equal(fromCents(second.interestCents), '9167.20');
  assert.equal(fromCents(second.principalCents), '16831.80');
  assert.equal(fromCents(second.endingCents), '716544.20');

  const last = schedule.rows[schedule.rows.length - 1];
  assert.equal(last.number, 36);
  assert.equal(fromCents(last.paymentCents), '25998.81');
  assert.equal(fromCents(last.endingCents), '0.00');

  const principal = schedule.rows.reduce((sum, row) => sum + row.principalCents, 0);
  const interest = schedule.rows.reduce((sum, row) => sum + row.interestCents, 0);
  assert.equal(fromCents(principal), '750000.00');
  assert.equal(fromCents(interest), '185963.81');
});

test('weekly due dates step forward seven days and still end at zero', () => {
  const schedule = buildSchedule({
    principal: '1000.00',
    annualRate: 10,
    termCount: 4,
    frequency: 'weekly',
    method: 'reducing_balance',
    startDate: '2026-01-01',
  });
  assert.equal(schedule.rows[0].dueDate, '2026-01-08');
  assert.equal(schedule.rows[1].dueDate, '2026-01-15');
  assert.equal(fromCents(schedule.rows[schedule.rows.length - 1].endingCents), '0.00');
});

test('flat interest splits principal and interest and ends at zero', () => {
  const schedule = buildSchedule({
    principal: '12000.00',
    annualRate: 12,
    termCount: 12,
    frequency: 'monthly',
    method: 'flat',
    startDate: '2026-01-01',
  });
  assert.equal(schedule.rows.length, 12);
  for (const row of schedule.rows) {
    assert.equal(fromCents(row.interestCents), '120.00');
    assert.equal(fromCents(row.principalCents), '1000.00');
    assert.equal(fromCents(row.paymentCents), '1120.00');
  }
  assert.equal(fromCents(schedule.rows[11].endingCents), '0.00');
  const interest = schedule.rows.reduce((sum, row) => sum + row.interestCents, 0);
  assert.equal(fromCents(interest), '1440.00');
});

test('payoff quote charges accrued interest only, not the remaining scheduled interest', () => {
  const schedule = buildSchedule(sampleInput);
  const terms = {
    ...sampleInput,
    principalCents: 75000000,
    method: 'reducing_balance',
  };
  const atStart = quotePayoff({
    terms,
    installments: schedule.rows,
    quoteDate: '2026-01-01',
  });
  const atFirstDue = quotePayoff({
    terms,
    installments: schedule.rows,
    quoteDate: '2026-02-01',
  });
  const scheduled = schedule.rows.reduce((sum, row) => sum + row.paymentCents, 0);
  assert.equal(fromCents(atStart.principalCents), '750000.00');
  assert.equal(fromCents(atStart.interestCents), '0.00');
  assert.equal(fromCents(atStart.totalCents), '750000.00');
  assert.equal(fromCents(atFirstDue.interestCents), '9375.00');
  assert.equal(fromCents(atFirstDue.totalCents), '759375.00');
  assert.ok(atFirstDue.totalCents < scheduled);

  const flat = buildSchedule({
    principal: '12000.00',
    annualRate: 12,
    termCount: 12,
    frequency: 'monthly',
    method: 'flat',
    startDate: '2026-01-01',
  });
  const flatQuote = quotePayoff({
    terms: {
      principalCents: 1200000,
      annualRate: 12,
      termCount: 12,
      frequency: 'monthly',
      method: 'flat',
      startDate: '2026-01-01',
    },
    installments: flat.rows,
    quoteDate: '2026-01-01',
  });
  assert.equal(fromCents(flatQuote.totalCents), '12000.00');
  assert.ok(flatQuote.totalCents < flat.rows.reduce((sum, row) => sum + row.paymentCents, 0));
});
