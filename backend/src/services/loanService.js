import { Op } from 'sequelize';
import { getSequelize } from '../database/connection.js';
import { httpError } from '../http.js';
import { getModels } from '../models/index.js';
import { capacityCents, presentBorrower } from './borrowerService.js';
import {
  buildSchedule,
  displayStatus,
  fromCents,
  quotePayoff,
  toCents,
} from './loanComputation.js';
import { closureBlockers, projectLoan } from './payments.js';

const FREQUENCIES = new Set(['monthly', 'semimonthly', 'weekly']);
const METHODS = new Set(['reducing_balance', 'flat']);
const KINDS = new Set(['installment', 'late', 'additional_principal', 'advance', 'settlement']);
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function todayIso() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function money(value) {
  return fromCents(toCents(value));
}

function termsFromLoan(loan) {
  const contractual = loan.contractualPayment;
  const missingPayment = contractual == null || Number(contractual) === 0;
  return {
    principal: loan.principal,
    principalCents: toCents(loan.principal),
    annualRate: Number(loan.annualRate),
    termCount: Number(loan.termCount),
    frequency: loan.frequency,
    method: loan.interestMethod,
    startDate: loan.startDate,
    contractualPayment: missingPayment ? null : contractual,
    contractualPaymentCents: missingPayment ? null : toCents(contractual),
    penaltyPercent: Number(loan.penaltyPercent),
  };
}

function serializePayments(payments) {
  return payments.map((payment) => ({
    id: payment.id,
    amount: payment.amount,
    paidOn: payment.paidOn,
    kind: payment.kind,
    reversalOf: payment.reversalOf,
  }));
}

function serializeCharges(charges) {
  return charges.map((charge) => ({
    id: charge.id,
    installmentNumber: charge.installmentNumber,
    amountCents: toCents(charge.amount),
    paidCents: toCents(charge.paidAmount),
    status: charge.status,
    reason: charge.reason,
  }));
}

async function audit(userId, action, entity, entityId, detail, transaction) {
  const { AuditLog } = getModels();
  await AuditLog.create({ userId, action, entity, entityId, detail }, { transaction });
}

async function findOwnedLoan(userId, loanId, transaction) {
  const { Loan, LoanProduct } = getModels();
  const loan = await Loan.findOne({
    where: { id: loanId },
    transaction,
    lock: transaction ? transaction.LOCK.UPDATE : undefined,
  });
  if (!loan) throw httpError(404, 'Loan not found.');
  const { Borrower } = getModels();
  loan.LoanProduct = await LoanProduct.findByPk(loan.productId, { transaction });
  loan.Borrower = await Borrower.findByPk(loan.borrowerId, { transaction });
  return loan;
}

async function loadLedger(loanId, transaction) {
  const { LoanPayment, LoanCharge, PaymentAllocation } = getModels();
  const payments = await LoanPayment.findAll({
    where: { loanId },
    include: [{ model: PaymentAllocation }],
    order: [['id', 'ASC']],
    transaction,
  });
  const charges = await LoanCharge.findAll({ where: { loanId }, order: [['id', 'ASC']], transaction });
  return { payments, charges };
}

async function persistProjection(loan, projected, transaction) {
  const { LoanScheduleVersion, LoanInstallment, LoanCharge } = getModels();
  await LoanInstallment.destroy({ where: { loanId: loan.id }, transaction });
  await LoanScheduleVersion.destroy({ where: { loanId: loan.id }, transaction });

  const versionIds = new Map();
  for (const version of projected.versions) {
    const created = await LoanScheduleVersion.create({
      loanId: loan.id,
      version: version.version,
      reason: version.reason,
    }, { transaction });
    versionIds.set(version.version, created.id);
  }

  for (const row of projected.installments) {
    let versionId = versionIds.get(row.version);
    if (!versionId) {
      const created = await LoanScheduleVersion.create({
        loanId: loan.id,
        version: row.version,
        reason: 'schedule',
      }, { transaction });
      versionIds.set(row.version, created.id);
      versionId = created.id;
    }
    await LoanInstallment.create({
      loanId: loan.id,
      versionId,
      number: row.number,
      dueDate: row.dueDate,
      beginningBalance: fromCents(row.beginningCents),
      interest: fromCents(row.interestCents),
      principal: fromCents(row.principalCents),
      payment: fromCents(row.paymentCents),
      endingBalance: fromCents(row.endingCents),
      interestPaid: fromCents(row.interestPaidCents),
      principalPaid: fromCents(row.principalPaidCents),
      status: row.status,
    }, { transaction });
  }

  for (const charge of projected.charges) {
    if (charge.status === 'waived') continue;
    if (charge.id) {
      await LoanCharge.update({
        paidAmount: fromCents(charge.paidCents),
        status: charge.status,
      }, { where: { id: charge.id, loanId: loan.id }, transaction });
    } else {
      const created = await LoanCharge.create({
        loanId: loan.id,
        installmentNumber: charge.installmentNumber,
        amount: fromCents(charge.amountCents),
        paidAmount: fromCents(charge.paidCents),
        reason: charge.reason,
        status: charge.status,
      }, { transaction });
      charge.id = created.id;
    }
  }
}

function presentInstallment(row, today) {
  return {
    number: row.number,
    dueDate: row.dueDate,
    beginningBalance: fromCents(row.beginningCents),
    interest: fromCents(row.interestCents),
    principal: fromCents(row.principalCents),
    payment: fromCents(row.paymentCents),
    endingBalance: fromCents(row.endingCents),
    amountPaid: fromCents(row.interestPaidCents + row.principalPaidCents),
    status: displayStatus(row.status, row.dueDate, today),
    version: row.version,
  };
}

function presentSummary(loan, summary) {
  const principalCents = toCents(loan.principal);
  const paid = principalCents - summary.outstandingPrincipalCents;
  return {
    outstandingPrincipal: fromCents(summary.outstandingPrincipalCents),
    interestDue: fromCents(summary.interestDueCents),
    openCharges: fromCents(summary.openChargeCents),
    nextDueDate: summary.nextDueDate,
    principalPaid: fromCents(Math.max(0, paid)),
    progress: principalCents === 0 ? 0 : Math.min(1, Math.max(0, paid / principalCents)),
  };
}

function presentPayments(payments) {
  const reversedIds = new Set(payments.filter((payment) => payment.reversalOf).map((payment) => payment.reversalOf));
  return payments.map((payment) => ({
    id: payment.id,
    receiptNumber: payment.receiptNumber,
    amount: money(payment.amount),
    paidOn: payment.paidOn,
    kind: payment.kind,
    reversalOf: payment.reversalOf,
    reversed: reversedIds.has(payment.id),
    allocations: (payment.PaymentAllocations || []).map((line) => ({
      target: line.target,
      installmentNumber: line.installmentNumber,
      interest: money(line.interest),
      principal: money(line.principal),
      penalty: money(line.penalty),
    })),
  }));
}

function presentQuote(quote) {
  return {
    quoteDate: quote.quoteDate,
    principal: fromCents(quote.principalCents),
    interest: fromCents(quote.interestCents),
    charges: fromCents(quote.chargeCents),
    total: fromCents(quote.totalCents),
  };
}

async function presentLoan(loan, today = todayIso(), transaction) {
  const { LoanClosure } = getModels();
  const { payments, charges } = await loadLedger(loan.id, transaction);
  const projected = projectLoan(termsFromLoan(loan), serializePayments(payments), serializeCharges(charges), today);
  const closure = await LoanClosure.findOne({ where: { loanId: loan.id }, transaction });
  const active = projected.installments.filter((row) => row.status !== 'SUPERSEDED');
  const supersededCount = projected.installments.length - active.length;
  return {
    id: loan.id,
    name: loan.name,
    status: loan.status,
    closedOn: loan.closedOn,
    product: {
      id: loan.LoanProduct.id,
      code: loan.LoanProduct.code,
      name: loan.LoanProduct.name,
    },
    interestMethod: loan.interestMethod,
    annualRate: moneyRate(loan.annualRate),
    principal: money(loan.principal),
    termCount: loan.termCount,
    frequency: loan.frequency,
    startDate: loan.startDate,
    contractualPayment: money(loan.contractualPayment),
    penaltyPercent: moneyRate(loan.penaltyPercent),
    borrower: loan.Borrower ? {
      id: loan.Borrower.id,
      fullName: loan.Borrower.fullName,
      phone: loan.Borrower.phone || '',
      address: loan.Borrower.address || '',
      capacityToPay: fromCents(capacityCents(loan.Borrower)),
    } : null,
    collateralDescription: loan.collateralDescription,
    collateralValue: loan.collateralValue == null ? null : money(loan.collateralValue),
    summary: presentSummary(loan, projected.summary),
    schedule: active.map((row) => presentInstallment(row, today)),
    supersededCount,
    payments: presentPayments(payments),
    charges: charges.map((charge) => ({
      id: charge.id,
      installmentNumber: charge.installmentNumber,
      amount: money(charge.amount),
      paidAmount: money(charge.paidAmount),
      reason: charge.reason,
      status: charge.status,
    })),
    closure: closure ? closure.report : null,
    payoff: presentQuote(quotePayoff({
      terms: termsFromLoan(loan),
      installments: projected.installments,
      charges: projected.charges,
      quoteDate: today,
      extraPrincipalCents: projected.summary.extraPrincipalCents,
    })),
  };
}

function moneyRate(value) {
  return Number(value).toFixed(4);
}

function requireText(value, label, max) {
  const text = String(value || '').trim();
  if (!text || text.length > max) throw httpError(400, `${label} must be 1 to ${max} characters.`);
  return text;
}

function requireDate(value, label) {
  const text = String(value || '');
  if (!DATE_PATTERN.test(text) || Number.isNaN(Date.parse(`${text}T00:00:00Z`))) {
    throw httpError(400, `${label} must be a valid date.`);
  }
  return text;
}

export async function listProducts() {
  const { LoanProduct } = getModels();
  const products = await LoanProduct.findAll({ order: [['name', 'ASC']] });
  return products.map((product) => ({
    id: product.id,
    code: product.code,
    name: product.name,
    defaultAnnualRate: moneyRate(product.defaultAnnualRate),
    interestMethod: product.interestMethod,
    penaltyPercent: moneyRate(product.penaltyPercent),
  }));
}

export async function listLoans() {
  const { Loan, LoanProduct, Borrower } = getModels();
  const loans = await Loan.findAll({
    include: [{ model: LoanProduct }, { model: Borrower }],
    order: [['id', 'DESC']],
  });
  const today = todayIso();
  const presented = [];
  for (const loan of loans) {
    const { payments, charges } = await loadLedger(loan.id);
    const projected = projectLoan(termsFromLoan(loan), serializePayments(payments), serializeCharges(charges), today);
    presented.push({
      id: loan.id,
      name: loan.name,
      status: loan.status,
      productName: loan.LoanProduct.name,
      interestMethod: loan.interestMethod,
      annualRate: moneyRate(loan.annualRate),
      principal: money(loan.principal),
      contractualPayment: money(loan.contractualPayment),
      frequency: loan.frequency,
      borrowerId: loan.borrowerId,
      borrowerName: loan.Borrower?.fullName || '',
      borrowerPhone: loan.Borrower?.phone || '',
      borrowerAddress: loan.Borrower?.address || '',
      borrowerCapacity: loan.Borrower ? fromCents(capacityCents(loan.Borrower)) : '0.00',
      collateralDescription: loan.collateralDescription,
      collateralValue: loan.collateralValue == null ? null : money(loan.collateralValue),
      summary: presentSummary(loan, projected.summary),
    });
  }
  return presented;
}

function readCollateral(input) {
  const description = String(input.collateralDescription || '').trim();
  const rawValue = input.collateralValue;
  const hasValue = rawValue !== undefined && rawValue !== null && String(rawValue).trim() !== '';
  if (!description && !hasValue) return { collateralDescription: null, collateralValue: null };
  if (description.length > 200) throw httpError(400, 'Collateral description must be 200 characters or fewer.');
  if (!hasValue) return { collateralDescription: description, collateralValue: null };
  try {
    const cents = toCents(rawValue);
    if (cents < 0) throw new Error('negative');
    return { collateralDescription: description || null, collateralValue: fromCents(cents) };
  } catch {
    throw httpError(400, 'Enter a valid collateral value.');
  }
}

async function resolveLoanDraft(userId, input) {
  const { LoanProduct, Borrower } = getModels();
  const product = await LoanProduct.findByPk(input.productId);
  if (!product) throw httpError(400, 'Choose a loan product.');
  const borrower = await Borrower.findByPk(input.borrowerId);
  if (!borrower) throw httpError(400, 'Choose a borrower.');
  const name = requireText(input.name, 'Loan name', 80);
  const frequency = String(input.frequency || '');
  const interestMethod = String(input.interestMethod || product.interestMethod);
  if (!FREQUENCIES.has(frequency)) throw httpError(400, 'Choose a payment frequency.');
  if (!METHODS.has(interestMethod)) throw httpError(400, 'Choose an interest method.');
  const startDate = requireDate(input.startDate, 'Start date');
  const termCount = Number(input.termCount);
  const annualRate = Number(input.annualRate ?? product.defaultAnnualRate);
  let principalCents;
  try {
    principalCents = toCents(input.principal);
  } catch {
    throw httpError(400, 'Enter a valid loan amount.');
  }
  let schedule;
  try {
    schedule = buildSchedule({
      principalCents,
      annualRate,
      termCount,
      frequency,
      method: interestMethod,
      startDate,
    });
  } catch (error) {
    throw httpError(400, error.message);
  }
  return {
    product,
    borrower,
    name,
    frequency,
    interestMethod,
    startDate,
    termCount,
    annualRate,
    principalCents,
    collateral: readCollateral(input),
    schedule,
  };
}

function presentPreview(draft) {
  const rows = draft.schedule.rows;
  const totalInterest = rows.reduce((sum, row) => sum + row.interestCents, 0);
  const totalRepayment = rows.reduce((sum, row) => sum + row.paymentCents, 0);
  return {
    borrower: presentBorrower(draft.borrower),
    name: draft.name,
    productName: draft.product.name,
    interestMethod: draft.interestMethod,
    annualRate: draft.annualRate.toFixed(4),
    principal: fromCents(draft.principalCents),
    termCount: draft.termCount,
    frequency: draft.frequency,
    startDate: draft.startDate,
    contractualPayment: fromCents(draft.schedule.contractualPaymentCents),
    totalInterest: fromCents(totalInterest),
    totalRepayment: fromCents(totalRepayment),
    collateralDescription: draft.collateral.collateralDescription,
    collateralValue: draft.collateral.collateralValue,
    schedule: rows.map((row) => ({
      number: row.number,
      dueDate: row.dueDate,
      beginningBalance: fromCents(row.beginningCents),
      interest: fromCents(row.interestCents),
      principal: fromCents(row.principalCents),
      payment: fromCents(row.paymentCents),
      endingBalance: fromCents(row.endingCents),
    })),
  };
}

export async function previewLoan(userId, input) {
  return presentPreview(await resolveLoanDraft(userId, input));
}

export async function createLoan(userId, input) {
  const draft = await resolveLoanDraft(userId, input);
  const { Loan } = getModels();
  const sequelize = getSequelize();
  return sequelize.transaction(async (transaction) => {
    const loan = await Loan.create({
      userId,
      borrowerId: draft.borrower.id,
      productId: draft.product.id,
      name: draft.name,
      interestMethod: draft.interestMethod,
      annualRate: draft.annualRate.toFixed(4),
      principal: fromCents(draft.principalCents),
      termCount: draft.termCount,
      frequency: draft.frequency,
      startDate: draft.startDate,
      contractualPayment: fromCents(draft.schedule.contractualPaymentCents),
      penaltyPercent: draft.product.penaltyPercent,
      collateralDescription: draft.collateral.collateralDescription,
      collateralValue: draft.collateral.collateralValue,
      status: 'ACTIVE',
    }, { transaction });
    const projected = projectLoan(termsFromLoan({
      ...loan.get(),
      contractualPayment: loan.contractualPayment,
      penaltyPercent: draft.product.penaltyPercent,
    }), [], [], todayIso());
    await persistProjection(loan, projected, transaction);
    await audit(userId, 'loan.create', 'loan', loan.id, {
      name: draft.name,
      principal: loan.principal,
      annualRate: loan.annualRate,
      borrowerId: draft.borrower.id,
    }, transaction);
    const saved = await findOwnedLoan(userId, loan.id, transaction);
    return presentLoan(saved, todayIso(), transaction);
  });
}

export async function getLoan(userId, loanId) {
  const loan = await findOwnedLoan(userId, loanId);
  return presentLoan(loan);
}

export async function renameLoan(userId, loanId, name) {
  const loan = await findOwnedLoan(userId, loanId);
  loan.name = requireText(name, 'Loan name', 80);
  await loan.save();
  return getLoan(userId, loanId);
}

function requireAmount(value) {
  let cents;
  try {
    cents = toCents(value);
  } catch {
    throw httpError(400, 'Enter a valid payment amount.');
  }
  if (cents <= 0) throw httpError(400, 'Payment amount must be greater than zero.');
  return fromCents(cents);
}

export async function postPayment(userId, loanId, input) {
  const kind = String(input.kind || '');
  if (!KINDS.has(kind)) throw httpError(400, 'Choose a payment type.');
  const paidOn = requireDate(input.paidOn, 'Payment date');
  const amount = requireAmount(input.amount);
  const { LoanPayment, PaymentAllocation } = getModels();
  const sequelize = getSequelize();

  return sequelize.transaction(async (transaction) => {
    const loan = await findOwnedLoan(userId, loanId, transaction);
    if (loan.status === 'CLOSED') throw httpError(400, 'This loan is closed.');
    const { payments, charges } = await loadLedger(loan.id, transaction);
    const before = projectLoan(termsFromLoan(loan), serializePayments(payments), serializeCharges(charges), paidOn);
    let projected;
    try {
      projected = projectLoan(
        termsFromLoan(loan),
        [...serializePayments(payments), { id: -1, amount, paidOn, kind }],
        serializeCharges(charges),
        paidOn,
      );
    } catch (error) {
      throw httpError(400, error.message);
    }
    const payment = await LoanPayment.create({
      loanId: loan.id,
      userId,
      receiptNumber: `TMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      amount,
      paidOn,
      kind,
    }, { transaction });
    const receiptNumber = `RCT-${String(payment.id).padStart(6, '0')}`;
    await payment.update({ receiptNumber }, { transaction });
    await persistProjection(loan, projected, transaction);
    const receiptLines = projected.receipts[projected.receipts.length - 1].allocations;
    for (const line of receiptLines) {
      await PaymentAllocation.create({
        paymentId: payment.id,
        chargeId: line.chargeId || null,
        installmentNumber: line.installmentNumber,
        target: line.target,
        interest: fromCents(line.interestCents),
        principal: fromCents(line.principalCents),
        penalty: fromCents(line.penaltyCents),
      }, { transaction });
    }
    await audit(userId, 'payment.post', 'loan_payment', payment.id, {
      loanId: loan.id,
      amount,
      before: fromCents(before.summary.outstandingPrincipalCents),
      after: fromCents(projected.summary.outstandingPrincipalCents),
    }, transaction);
    const saved = await findOwnedLoan(userId, loan.id, transaction);
    const detail = await presentLoan(saved, todayIso(), transaction);
    const savedPayment = detail.payments.find((item) => item.id === payment.id);
    return { loan: detail, receipt: savedPayment };
  });
}

export async function reversePayment(userId, paymentId) {
  const { LoanPayment } = getModels();
  const sequelize = getSequelize();
  return sequelize.transaction(async (transaction) => {
    const payment = await LoanPayment.findByPk(paymentId, { transaction });
    if (!payment || payment.reversalOf) throw httpError(404, 'Payment not found.');
    const loan = await findOwnedLoan(userId, payment.loanId, transaction);
    if (loan.status === 'CLOSED') throw httpError(400, 'This loan is closed.');
    const { payments, charges } = await loadLedger(loan.id, transaction);
    const reversedIds = new Set(payments.filter((item) => item.reversalOf).map((item) => item.reversalOf));
    const active = payments.filter((item) => !item.reversalOf && !reversedIds.has(item.id));
    const latest = active[active.length - 1];
    if (!latest || latest.id !== payment.id) {
      throw httpError(400, 'Reverse the latest payment first.');
    }
    const before = projectLoan(termsFromLoan(loan), serializePayments(payments), serializeCharges(charges), todayIso());
    const reversal = await LoanPayment.create({
      loanId: loan.id,
      userId,
      receiptNumber: `TMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      amount: payment.amount,
      paidOn: todayIso(),
      kind: 'reversal',
      reversalOf: payment.id,
    }, { transaction });
    await reversal.update({ receiptNumber: `RCT-${String(reversal.id).padStart(6, '0')}` }, { transaction });
    const replayPayments = [...serializePayments(payments), serializePayments([reversal])[0]];
    const projected = projectLoan(termsFromLoan(loan), replayPayments, serializeCharges(charges), todayIso());
    await persistProjection(loan, projected, transaction);
    await audit(userId, 'payment.reverse', 'loan_payment', reversal.id, {
      loanId: loan.id,
      reverses: payment.id,
      receiptNumber: payment.receiptNumber,
      before: fromCents(before.summary.outstandingPrincipalCents),
      after: fromCents(projected.summary.outstandingPrincipalCents),
    }, transaction);
    const saved = await findOwnedLoan(userId, loan.id, transaction);
    return presentLoan(saved, todayIso(), transaction);
  });
}

export async function waiveCharge(userId, loanId, chargeId) {
  const { LoanCharge } = getModels();
  const sequelize = getSequelize();
  return sequelize.transaction(async (transaction) => {
    const loan = await findOwnedLoan(userId, loanId, transaction);
    if (loan.status === 'CLOSED') throw httpError(400, 'This loan is closed.');
    const charge = await LoanCharge.findOne({ where: { id: chargeId, loanId: loan.id }, transaction });
    if (!charge) throw httpError(404, 'Charge not found.');
    if (charge.status !== 'waived') {
      charge.status = 'waived';
      await charge.save({ transaction });
      await audit(userId, 'charge.waive', 'loan_charge', charge.id, {
        loanId: loan.id,
        amount: money(charge.amount),
      }, transaction);
    }
    const saved = await findOwnedLoan(userId, loan.id, transaction);
    return presentLoan(saved, todayIso(), transaction);
  });
}

export async function payoffQuote(userId, loanId, date) {
  const quoteDate = requireDate(date || todayIso(), 'Quote date');
  const loan = await findOwnedLoan(userId, loanId);
  const { payments, charges } = await loadLedger(loan.id);
  const projected = projectLoan(termsFromLoan(loan), serializePayments(payments), serializeCharges(charges), quoteDate);
  return presentQuote(quotePayoff({
    terms: termsFromLoan(loan),
    installments: projected.installments,
    charges: projected.charges,
    quoteDate,
    extraPrincipalCents: projected.summary.extraPrincipalCents,
  }));
}

function settlementReport(loan, payments, projected, closedOn) {
  const reversedIds = new Set(payments.filter((payment) => payment.reversalOf).map((payment) => payment.reversalOf));
  const receipts = payments
    .filter((payment) => !payment.reversalOf && !reversedIds.has(payment.id))
    .map((payment) => ({
      receiptNumber: payment.receiptNumber,
      paidOn: payment.paidOn,
      amount: money(payment.amount),
      kind: payment.kind,
    }));
  const allocations = payments
    .filter((payment) => !payment.reversalOf && !reversedIds.has(payment.id))
    .flatMap((payment) => payment.PaymentAllocations || []);
  const sum = (field) => allocations.reduce((total, line) => total + toCents(line[field]), 0);
  return {
    loanName: loan.name,
    productName: loan.LoanProduct.name,
    closedOn,
    principal: money(loan.principal),
    annualRate: moneyRate(loan.annualRate),
    interestMethod: loan.interestMethod,
    termCount: loan.termCount,
    frequency: loan.frequency,
    startDate: loan.startDate,
    totalPrincipalPaid: fromCents(sum('principal')),
    totalInterestPaid: fromCents(sum('interest')),
    totalPenaltiesPaid: fromCents(sum('penalty')),
    outstandingPrincipal: fromCents(projected.summary.outstandingPrincipalCents),
    charges: projected.charges.map((charge) => ({
      reason: charge.reason,
      amount: fromCents(charge.amountCents),
      status: charge.status,
    })),
    receipts,
  };
}

export async function closeLoan(userId, loanId) {
  const { LoanClosure } = getModels();
  const sequelize = getSequelize();
  return sequelize.transaction(async (transaction) => {
    const loan = await findOwnedLoan(userId, loanId, transaction);
    if (loan.status === 'CLOSED') throw httpError(400, 'This loan is already closed.');
    const { payments, charges } = await loadLedger(loan.id, transaction);
    const today = todayIso();
    const projected = projectLoan(termsFromLoan(loan), serializePayments(payments), serializeCharges(charges), today);
    const reasons = closureBlockers(projected.summary);
    if (reasons.length > 0) throw httpError(400, reasons.join(' '));
    const report = settlementReport(loan, payments, projected, today);
    await LoanClosure.create({ loanId: loan.id, closedOn: today, report }, { transaction });
    loan.status = 'CLOSED';
    loan.closedOn = today;
    await loan.save({ transaction });
    await audit(userId, 'loan.close', 'loan', loan.id, {
      before: fromCents(projected.summary.outstandingPrincipalCents),
      after: '0.00',
      closedOn: today,
    }, transaction);
    const saved = await findOwnedLoan(userId, loan.id, transaction);
    return presentLoan(saved, todayIso(), transaction);
  });
}

export async function scheduleBetween(_userId, from, to) {
  const start = requireDate(from, 'From date');
  const end = requireDate(to, 'To date');
  const { Loan, LoanInstallment, Borrower } = getModels();
  const loans = await Loan.findAll({ include: [{ model: Borrower }] });
  if (loans.length === 0) return [];
  const names = new Map(loans.map((loan) => [loan.id, loan.name]));
  const borrowers = new Map(loans.map((loan) => [loan.id, {
    name: loan.Borrower?.fullName || '',
    phone: loan.Borrower?.phone || '',
    address: loan.Borrower?.address || '',
    capacityToPay: loan.Borrower ? fromCents(capacityCents(loan.Borrower)) : '0.00',
  }]));
  const rows = await LoanInstallment.findAll({
    where: {
      loanId: { [Op.in]: loans.map((loan) => loan.id) },
      dueDate: { [Op.between]: [start, end] },
      status: { [Op.ne]: 'SUPERSEDED' },
    },
    order: [['dueDate', 'ASC'], ['loanId', 'ASC'], ['number', 'ASC']],
  });
  const today = todayIso();
  return rows.map((row) => ({
    loanId: row.loanId,
    loanName: names.get(row.loanId),
    borrowerName: borrowers.get(row.loanId)?.name || '',
    borrowerPhone: borrowers.get(row.loanId)?.phone || '',
    borrowerAddress: borrowers.get(row.loanId)?.address || '',
    borrowerCapacity: borrowers.get(row.loanId)?.capacityToPay || '0.00',
    installmentNumber: row.number,
    dueDate: row.dueDate,
    payment: money(row.payment),
    amountPaid: fromCents(toCents(row.interestPaid) + toCents(row.principalPaid)),
    status: displayStatus(row.status, row.dueDate, today),
  }));
}
