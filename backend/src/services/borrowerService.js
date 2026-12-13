import { httpError } from '../http.js';
import { getModels } from '../models/index.js';
import { fromCents, toCents } from './loanComputation.js';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function capacityCents(borrower) {
  return toCents(borrower.monthlyIncome) - toCents(borrower.monthlyExpenses) - toCents(borrower.otherDebtPayments);
}

export function presentBorrower(borrower, loans = undefined) {
  const presented = {
    id: borrower.id,
    fullName: borrower.fullName,
    phone: borrower.phone || '',
    email: borrower.email || '',
    address: borrower.address || '',
    birthDate: borrower.birthDate,
    occupation: borrower.occupation || '',
    notes: borrower.notes || '',
    monthlyIncome: fromCents(toCents(borrower.monthlyIncome)),
    monthlyExpenses: fromCents(toCents(borrower.monthlyExpenses)),
    otherDebtPayments: fromCents(toCents(borrower.otherDebtPayments)),
    capacityToPay: fromCents(capacityCents(borrower)),
  };
  if (loans) presented.loans = loans;
  return presented;
}

function optionalText(value, max, label) {
  const text = String(value || '').trim();
  if (!text) return null;
  if (text.length > max) throw httpError(400, `${label} must be ${max} characters or fewer.`);
  return text;
}

function optionalDate(value, label) {
  const text = String(value || '').trim();
  if (!text) return null;
  if (!DATE_PATTERN.test(text) || Number.isNaN(Date.parse(`${text}T00:00:00Z`))) {
    throw httpError(400, `${label} must be a valid date.`);
  }
  return text;
}

function moneyField(value, label) {
  if (value === undefined || value === null || String(value).trim() === '') return '0.00';
  try {
    const cents = toCents(value);
    if (cents < 0) throw new Error('negative');
    return fromCents(cents);
  } catch {
    throw httpError(400, `Enter a valid ${label}.`);
  }
}

function readBorrower(input) {
  const fullName = String(input.fullName || '').trim();
  if (!fullName || fullName.length > 120) throw httpError(400, 'Full name must be 1 to 120 characters.');
  return {
    fullName,
    phone: optionalText(input.phone, 40, 'Phone'),
    email: optionalText(input.email, 120, 'Email'),
    address: optionalText(input.address, 240, 'Address'),
    birthDate: optionalDate(input.birthDate, 'Date of birth'),
    occupation: optionalText(input.occupation, 80, 'Occupation'),
    notes: optionalText(input.notes, 1000, 'Notes'),
    monthlyIncome: moneyField(input.monthlyIncome, 'monthly income'),
    monthlyExpenses: moneyField(input.monthlyExpenses, 'monthly expenses'),
    otherDebtPayments: moneyField(input.otherDebtPayments, 'other debt payments'),
  };
}

async function findBorrower(borrowerId) {
  const { Borrower } = getModels();
  const borrower = await Borrower.findByPk(borrowerId);
  if (!borrower) throw httpError(404, 'Borrower not found.');
  return borrower;
}

export async function listBorrowers() {
  const { Borrower, Loan } = getModels();
  const borrowers = await Borrower.findAll({ order: [['fullName', 'ASC'], ['id', 'ASC']] });
  const loans = await Loan.findAll({ attributes: ['id', 'borrowerId', 'status'] });
  return borrowers.map((borrower) => {
    const owned = loans.filter((loan) => loan.borrowerId === borrower.id);
    return {
      ...presentBorrower(borrower),
      loanCount: owned.length,
      activeLoanCount: owned.filter((loan) => loan.status === 'ACTIVE').length,
    };
  });
}

export async function getBorrower(_userId, borrowerId) {
  const { Loan, LoanProduct } = getModels();
  const borrower = await findBorrower(borrowerId);
  const loans = await Loan.findAll({
    where: { borrowerId: borrower.id },
    include: [{ model: LoanProduct }],
    order: [['id', 'DESC']],
  });
  return presentBorrower(borrower, loans.map((loan) => ({
    id: loan.id,
    name: loan.name,
    status: loan.status,
    productName: loan.LoanProduct?.name || '',
    principal: fromCents(toCents(loan.principal)),
    collateralDescription: loan.collateralDescription,
    collateralValue: loan.collateralValue == null ? null : fromCents(toCents(loan.collateralValue)),
  })));
}

export async function createBorrower(userId, input) {
  const { Borrower } = getModels();
  const borrower = await Borrower.create({ userId, ...readBorrower(input) });
  return presentBorrower(borrower, []);
}

export async function updateBorrower(userId, borrowerId, input) {
  const borrower = await findBorrower(borrowerId);
  Object.assign(borrower, readBorrower(input));
  await borrower.save();
  return getBorrower(userId, borrower.id);
}
