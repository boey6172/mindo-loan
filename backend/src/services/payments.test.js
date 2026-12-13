import assert from 'node:assert/strict';
import test from 'node:test';
import { fromCents } from './loanComputation.js';
import { closureBlockers, projectLoan } from './payments.js';

const terms = {
  principal: '750000.00',
  annualRate: 15,
  termCount: 36,
  frequency: 'monthly',
  method: 'reducing_balance',
  startDate: '2026-01-01',
  penaltyPercent: 0,
};

test('a partial payment covers interest first and leaves the installment open', () => {
  const projected = projectLoan(terms, [{
    id: 1,
    amount: '10000.00',
    paidOn: '2026-02-01',
    kind: 'installment',
  }], [], '2026-02-01');
  const first = projected.installments[0];
  assert.equal(first.status, 'Partial');
  assert.equal(fromCents(first.interestPaidCents), '9375.00');
  assert.equal(fromCents(first.principalPaidCents), '625.00');
  assert.equal(fromCents(projected.summary.outstandingPrincipalCents), '749375.00');
});

test('additional principal rebuilds the future schedule without collecting unearned interest', () => {
  const projected = projectLoan(terms, [
    { id: 1, amount: '25999.00', paidOn: '2026-02-01', kind: 'installment' },
    { id: 2, amount: '100000.00', paidOn: '2026-03-01', kind: 'additional_principal' },
  ], [], '2026-03-01');

  const first = projected.installments[0];
  const second = projected.installments[1];
  assert.equal(first.status, 'Paid');
  assert.equal(fromCents(first.interestCents), '9375.00');
  assert.equal(fromCents(first.principalCents), '16624.00');
  assert.equal(second.status, 'Paid');
  assert.equal(fromCents(projected.summary.outstandingPrincipalCents), '642543.20');

  const active = projected.installments.filter((row) => row.status !== 'SUPERSEDED');
  const futureInterest = active
    .filter((row) => row.number > 2)
    .reduce((sum, row) => sum + row.interestCents, 0);
  const originalRemainingInterest = 18596381 - 937500 - 916720;
  assert.ok(futureInterest < originalRemainingInterest);
  assert.equal(fromCents(active[active.length - 1].endingCents), '0.00');
  assert.ok(projected.installments.some((row) => row.status === 'SUPERSEDED'));
});

test('a loan with a remaining balance cannot be closed', () => {
  const projected = projectLoan(terms, [], [], '2026-01-15');
  const reasons = closureBlockers(projected.summary);
  assert.ok(reasons.includes('Principal balance is not zero.'));
});

test('reversing a payment keeps the original receipt and restores the schedule', () => {
  const payments = [
    { id: 1, amount: '25999.00', paidOn: '2026-02-01', kind: 'installment' },
  ];
  const posted = projectLoan(terms, payments, [], '2026-02-01');
  assert.equal(posted.installments[0].status, 'Paid');

  const reversal = {
    id: 2,
    amount: '25999.00',
    paidOn: '2026-02-02',
    kind: 'reversal',
    reversalOf: 1,
  };
  const restored = projectLoan(terms, [...payments, reversal], [], '2026-02-02');
  assert.equal(restored.installments[0].status, 'Pending');
  assert.equal(fromCents(restored.summary.outstandingPrincipalCents), '750000.00');
  assert.equal(payments[0].id, 1);
  assert.equal(payments[0].amount, '25999.00');
  assert.equal(reversal.reversalOf, 1);
});

test('settlement payoff excludes future interest and then the loan can close', () => {
  const projected = projectLoan(terms, [{
    id: 1,
    amount: '750000.00',
    paidOn: '2026-01-01',
    kind: 'settlement',
  }], [], '2026-01-01');
  assert.equal(fromCents(projected.summary.outstandingPrincipalCents), '0.00');
  assert.equal(projected.summary.interestDueCents, 0);
  assert.deepEqual(closureBlockers(projected.summary), []);
  const receipt = projected.receipts[0];
  const interest = receipt.allocations.reduce((sum, line) => sum + line.interestCents, 0);
  assert.equal(interest, 0);
});
