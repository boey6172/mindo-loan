import {
  buildSchedule,
  fromCents,
  interestDueCents,
  openChargeCents,
  outstandingPrincipalCents,
  quotePayoff,
  toCents,
} from './loanComputation.js';

const INSTALLMENT_KINDS = new Set(['installment', 'late']);
const EXTRA_KINDS = new Set(['additional_principal', 'advance']);

export function closureBlockers(summary) {
  const reasons = [];
  if (summary.outstandingPrincipalCents > 0) reasons.push('Principal balance is not zero.');
  if (summary.interestDueCents > 0) reasons.push('Interest is still due.');
  if (summary.openChargeCents > 0) reasons.push('Penalties or fees are still open.');
  return reasons;
}

function openInstallment(installments) {
  return installments.find((row) => row.status === 'Pending' || row.status === 'Partial');
}

function summarize(terms, installments, extraPrincipalCents, charges, asOfDate) {
  const outstandingPrincipalCentsValue = outstandingPrincipalCents(terms, installments, extraPrincipalCents);
  return {
    outstandingPrincipalCents: outstandingPrincipalCentsValue,
    interestDueCents: interestDueCents(installments, asOfDate),
    openChargeCents: openChargeCents(charges),
    nextDueDate: openInstallment(installments)?.dueDate || null,
    extraPrincipalCents,
  };
}

function payCharges(charges, remaining, allocations) {
  for (const charge of charges) {
    if (charge.status !== 'open' || remaining <= 0) continue;
    const due = charge.amountCents - charge.paidCents;
    const take = Math.min(remaining, due);
    if (take <= 0) continue;
    charge.paidCents += take;
    remaining -= take;
    if (charge.paidCents >= charge.amountCents) charge.status = 'paid';
    allocations.push({
      target: 'charge',
      chargeKey: charge.key,
      chargeId: charge.id || null,
      installmentNumber: charge.installmentNumber,
      interestCents: 0,
      principalCents: 0,
      penaltyCents: take,
    });
  }
  return remaining;
}

function ensureLateCharge(state, payment) {
  const penaltyPercent = Number(state.terms.penaltyPercent || 0);
  if (penaltyPercent <= 0) return;
  const current = openInstallment(state.installments);
  if (!current || payment.paidOn <= current.dueDate) return;
  const exists = state.charges.some((charge) => (
    charge.reason === 'late_penalty' && charge.installmentNumber === current.number
  ));
  if (exists) return;
  const amountCents = Math.round((current.paymentCents * penaltyPercent) / 100);
  if (amountCents <= 0) return;
  state.charges.push({
    id: null,
    key: `new-${state.nextChargeKey}`,
    installmentNumber: current.number,
    amountCents,
    paidCents: 0,
    status: 'open',
    reason: 'late_penalty',
  });
  state.nextChargeKey += 1;
}

function reamortize(state, current) {
  const future = state.installments.filter((row) => (
    row.number > current.number && (row.status === 'Pending' || row.status === 'Partial')
  ));
  for (const row of future) row.status = 'SUPERSEDED';
  const balance = outstandingPrincipalCents(state.terms, state.installments, state.extraPrincipalCents);
  if (balance <= 0 || future.length === 0) {
    state.versions.push({ version: state.nextVersion, reason: 'additional_principal' });
    state.nextVersion += 1;
    return;
  }
  const version = state.nextVersion;
  state.nextVersion += 1;
  const built = state.terms.method === 'reducing_balance'
    ? buildSchedule({
      principalCents: balance,
      annualRate: state.terms.annualRate,
      termCount: 600,
      frequency: state.terms.frequency,
      method: 'reducing_balance',
      startDate: state.terms.startDate,
      firstDueDate: future[0].dueDate,
      firstNumber: future[0].number,
      version,
      mode: 'payment',
      contractualPaymentCents: state.terms.contractualPaymentCents,
    })
    : buildSchedule({
      principalCents: balance,
      annualRate: state.terms.annualRate,
      termCount: future.length,
      frequency: state.terms.frequency,
      method: 'flat',
      startDate: state.terms.startDate,
      firstDueDate: future[0].dueDate,
      firstNumber: future[0].number,
      version,
      mode: 'term',
    });
  state.installments.push(...built.rows);
  state.versions.push({ version, reason: 'additional_principal' });
}

function applyInstallment(state, payment, extraPrincipal) {
  let remaining = payment.amountCents;
  const allocations = [];
  remaining = payCharges(state.charges, remaining, allocations);
  const current = openInstallment(state.installments);
  if (!current) throw new Error('This loan has no open installment.');

  const interestTake = Math.min(remaining, current.interestCents - current.interestPaidCents);
  current.interestPaidCents += interestTake;
  remaining -= interestTake;
  const principalRoom = current.principalCents - current.principalPaidCents;
  const principalTake = Math.min(remaining, principalRoom);
  current.principalPaidCents += principalTake;
  remaining -= principalTake;

  if (interestTake || principalTake) {
    allocations.push({
      target: 'installment',
      installmentNumber: current.number,
      interestCents: interestTake,
      principalCents: principalTake,
      penaltyCents: 0,
    });
  }

  const fullyPaid = current.interestPaidCents >= current.interestCents
    && current.principalPaidCents >= current.principalCents;
  current.status = fullyPaid ? 'Paid' : 'Partial';

  if (!extraPrincipal && remaining > 0) {
    throw new Error('Amount exceeds the current installment. Record the extra as additional principal.');
  }

  if (extraPrincipal && fullyPaid && remaining > 0) {
    const room = outstandingPrincipalCents(state.terms, state.installments, state.extraPrincipalCents);
    if (remaining > room) throw new Error('Amount exceeds the outstanding principal.');
    state.extraPrincipalCents += remaining;
    allocations.push({
      target: 'extra_principal',
      installmentNumber: null,
      interestCents: 0,
      principalCents: remaining,
      penaltyCents: 0,
    });
    remaining = 0;
    reamortize(state, current);
  } else if (extraPrincipal && !fullyPaid && remaining > 0) {
    throw new Error('Payment could not be allocated.');
  }

  if (remaining !== 0) throw new Error('Payment could not be allocated.');
  return allocations;
}

function applySettlement(state, payment) {
  const quote = quotePayoff({
    terms: state.terms,
    installments: state.installments,
    charges: state.charges,
    quoteDate: payment.paidOn,
    extraPrincipalCents: state.extraPrincipalCents,
  });
  if (payment.amountCents !== quote.totalCents) {
    throw new Error(`Settlement amount must match the payoff quote of ${fromCents(quote.totalCents)}.`);
  }

  let remaining = payment.amountCents;
  const allocations = [];
  remaining = payCharges(state.charges, remaining, allocations);
  if (quote.interestCents > 0) {
    allocations.push({
      target: 'accrued_interest',
      installmentNumber: openInstallment(state.installments)?.number || null,
      interestCents: quote.interestCents,
      principalCents: 0,
      penaltyCents: 0,
    });
    remaining -= quote.interestCents;
  }
  if (quote.principalCents > 0) {
    state.extraPrincipalCents += quote.principalCents;
    allocations.push({
      target: 'settlement_principal',
      installmentNumber: null,
      interestCents: 0,
      principalCents: quote.principalCents,
      penaltyCents: 0,
    });
    remaining -= quote.principalCents;
  }
  if (remaining !== 0) throw new Error('Settlement could not be allocated.');

  for (const row of state.installments) {
    if (row.status === 'Pending' || row.status === 'Partial') row.status = 'SUPERSEDED';
  }
  state.versions.push({ version: state.nextVersion, reason: 'settlement' });
  state.nextVersion += 1;
  return allocations;
}

function applyOne(state, payment) {
  ensureLateCharge(state, payment);
  const kind = payment.kind;
  let allocations;
  if (kind === 'settlement') allocations = applySettlement(state, payment);
  else if (EXTRA_KINDS.has(kind)) allocations = applyInstallment(state, payment, true);
  else if (INSTALLMENT_KINDS.has(kind)) allocations = applyInstallment(state, payment, false);
  else throw new Error('Unsupported payment kind.');

  return {
    paymentId: payment.id,
    amountCents: payment.amountCents,
    paidOn: payment.paidOn,
    kind,
    allocations,
  };
}

export function projectLoan(terms, payments, charges = [], asOfDate = '2099-12-31') {
  const principalCents = terms.principalCents ?? toCents(terms.principal);
  const normalizedTerms = {
    ...terms,
    principalCents,
    contractualPaymentCents: terms.contractualPaymentCents
      ?? (terms.contractualPayment == null ? null : toCents(terms.contractualPayment)),
    penaltyPercent: Number(terms.penaltyPercent || 0),
  };
  const built = buildSchedule({
    principalCents,
    annualRate: normalizedTerms.annualRate,
    termCount: normalizedTerms.termCount,
    frequency: normalizedTerms.frequency,
    method: normalizedTerms.method,
    startDate: normalizedTerms.startDate,
    mode: 'term',
  });
  normalizedTerms.contractualPaymentCents = normalizedTerms.contractualPaymentCents || built.contractualPaymentCents;

  const state = {
    terms: normalizedTerms,
    installments: built.rows.map((row) => ({ ...row })),
    charges: charges.map((charge, index) => ({
      ...charge,
      key: charge.key || charge.id || `charge-${index + 1}`,
      paidCents: charge.status === 'waived' ? charge.paidCents : 0,
      status: charge.status === 'waived' ? 'waived' : 'open',
    })),
    extraPrincipalCents: 0,
    versions: [{ version: 1, reason: 'origination' }],
    nextVersion: 2,
    nextChargeKey: charges.length + 1,
  };

  const reversed = new Set(payments.filter((payment) => payment.reversalOf).map((payment) => payment.reversalOf));
  const receipts = [];
  for (const payment of payments) {
    if (payment.reversalOf || reversed.has(payment.id)) continue;
    receipts.push(applyOne(state, {
      ...payment,
      amountCents: payment.amountCents ?? toCents(payment.amount),
    }));
  }

  const summary = summarize(
    normalizedTerms,
    state.installments,
    state.extraPrincipalCents,
    state.charges,
    asOfDate,
  );

  return {
    contractualPaymentCents: built.contractualPaymentCents,
    installments: state.installments,
    versions: state.versions,
    charges: state.charges,
    receipts,
    summary,
  };
}

export function presentMoney(cents) {
  return fromCents(cents);
}
