const FREQUENCIES = {
  monthly: 12,
  semimonthly: 24,
  weekly: 52,
};

export function periodsPerYear(frequency) {
  const periods = FREQUENCIES[frequency];
  if (!periods) throw new Error('Unsupported payment frequency.');
  return periods;
}

export function toCents(value) {
  const text = String(value).trim();
  if (!/^-?\d+(\.\d+)?$/.test(text)) throw new Error('Invalid amount.');
  const negative = text.startsWith('-');
  const unsigned = negative ? text.slice(1) : text;
  const [whole, frac = ''] = unsigned.split('.');
  const padded = `${frac}000`.slice(0, 3);
  let cents = Number(whole) * 100 + Number(padded.slice(0, 2));
  if (Number(padded[2]) >= 5) cents += 1;
  return negative ? -cents : cents;
}

export function fromCents(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.trunc(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

export function addDays(iso, days) {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function addMonths(iso, count) {
  const [year, month, day] = iso.split('-').map(Number);
  const monthIndex = month - 1 + count;
  const nextYear = year + Math.floor(monthIndex / 12);
  const nextMonth = ((monthIndex % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(nextYear, nextMonth + 1, 0)).getUTCDate();
  return new Date(Date.UTC(nextYear, nextMonth, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

export function addPeriods(iso, count, frequency) {
  if (count === 0) return iso;
  if (frequency === 'monthly') return addMonths(iso, count);
  if (frequency === 'weekly') return addDays(iso, count * 7);
  if (frequency === 'semimonthly') return addDays(iso, count * 15);
  throw new Error('Unsupported payment frequency.');
}

export function daysBetween(start, end) {
  const ms = Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`);
  return Math.round(ms / 86400000);
}

export function periodicRate(annualRatePercent, frequency) {
  return Number(annualRatePercent) / 100 / periodsPerYear(frequency);
}

function blankRow(values) {
  return {
    interestPaidCents: 0,
    principalPaidCents: 0,
    status: 'Pending',
    version: 1,
    ...values,
  };
}

function splitEven(total, count) {
  const base = Math.floor(total / count);
  const parts = Array(count).fill(base);
  parts[count - 1] += total - base * count;
  return parts;
}

function dueDateFor(input, index) {
  if (input.firstDueDate) return addPeriods(input.firstDueDate, index - 1, input.frequency);
  return addPeriods(input.startDate, index, input.frequency);
}

export function contractualPaymentCents({ principalCents, annualRate, termCount, frequency }) {
  const rate = periodicRate(annualRate, frequency);
  if (rate === 0) return Math.round(principalCents / termCount);
  const pow = Math.pow(1 + rate, termCount);
  const rawPesos = (principalCents / 100) * ((rate * pow) / (pow - 1));
  return Math.round(rawPesos * 100);
}

function buildReducingRows(input) {
  const rate = periodicRate(input.annualRate, input.frequency);
  const payment = input.contractualPaymentCents
    || contractualPaymentCents({
      principalCents: input.principalCents,
      annualRate: input.annualRate,
      termCount: input.termCount,
      frequency: input.frequency,
    });
  const mode = input.mode || 'term';
  const limit = mode === 'term' ? input.termCount : 600;
  let balance = input.principalCents;
  const rows = [];

  for (let index = 1; index <= limit && balance > 0; index += 1) {
    const interestCents = Math.round(balance * rate);
    let principalCents = payment - interestCents;
    let paymentCents = payment;
    const clearsBalance = mode === 'term' ? index === input.termCount : principalCents >= balance;
    if (clearsBalance) {
      principalCents = balance;
      paymentCents = principalCents + interestCents;
    }
    if (principalCents < 0) throw new Error('Payment does not cover the interest due.');
    const endingCents = balance - principalCents;
    rows.push(blankRow({
      number: input.firstNumber + index - 1,
      dueDate: dueDateFor(input, index),
      beginningCents: balance,
      interestCents,
      principalCents,
      paymentCents,
      endingCents,
      version: input.version || 1,
    }));
    balance = endingCents;
  }

  if (balance !== 0) throw new Error('Schedule did not reach a zero balance.');
  return { contractualPaymentCents: payment, rows };
}

function buildFlatRows(input) {
  const years = input.termCount / periodsPerYear(input.frequency);
  const totalInterest = Math.round(input.principalCents * (Number(input.annualRate) / 100) * years);
  const principalParts = splitEven(input.principalCents, input.termCount);
  const interestParts = splitEven(totalInterest, input.termCount);
  let balance = input.principalCents;
  const rows = principalParts.map((principalCents, index) => {
    const interestCents = interestParts[index];
    const endingCents = balance - principalCents;
    const row = blankRow({
      number: input.firstNumber + index,
      dueDate: dueDateFor(input, index + 1),
      beginningCents: balance,
      interestCents,
      principalCents,
      paymentCents: principalCents + interestCents,
      endingCents,
      version: input.version || 1,
    });
    balance = endingCents;
    return row;
  });
  return { contractualPaymentCents: rows[0].paymentCents, rows };
}

export function buildSchedule(input) {
  const principalCents = input.principalCents ?? toCents(input.principal);
  const termCount = Number(input.termCount);
  if (!Number.isInteger(termCount) || termCount < 1 || termCount > 600) {
    throw new Error('Term must be from 1 to 600 periods.');
  }
  if (principalCents <= 0) throw new Error('Loan amount must be greater than zero.');
  if (Number(input.annualRate) < 0 || Number(input.annualRate) >= 100) {
    throw new Error('Annual rate must be from 0 up to, but not including, 100.');
  }
  periodsPerYear(input.frequency);
  if (input.method !== 'reducing_balance' && input.method !== 'flat') {
    throw new Error('Unsupported interest method.');
  }
  const normalized = {
    ...input,
    principalCents,
    termCount,
    firstNumber: input.firstNumber || 1,
    version: input.version || 1,
  };
  return input.method === 'flat' ? buildFlatRows(normalized) : buildReducingRows(normalized);
}

export function outstandingPrincipalCents(terms, installments, extraPrincipalCents = 0) {
  const paid = installments
    .filter((row) => row.status !== 'SUPERSEDED')
    .reduce((sum, row) => sum + row.principalPaidCents, 0);
  return terms.principalCents - paid - extraPrincipalCents;
}

export function interestDueCents(installments, asOfDate) {
  return installments.reduce((sum, row) => {
    if (row.status === 'SUPERSEDED' || row.status === 'Paid') return sum;
    const unpaid = row.interestCents - row.interestPaidCents;
    if (unpaid <= 0) return sum;
    if (row.status === 'Partial' || row.dueDate <= asOfDate) return sum + unpaid;
    return sum;
  }, 0);
}

export function openChargeCents(charges) {
  return charges
    .filter((charge) => charge.status === 'open')
    .reduce((sum, charge) => sum + (charge.amountCents - charge.paidCents), 0);
}

function periodStart(dueDate, frequency) {
  return addPeriods(dueDate, -1, frequency);
}

export function quotePayoff({ terms, installments, charges = [], quoteDate, extraPrincipalCents = 0 }) {
  const principalCents = Math.max(0, outstandingPrincipalCents(terms, installments, extraPrincipalCents));
  const chargeCents = openChargeCents(charges);
  let accrued = 0;

  if (principalCents > 0 && terms.method === 'flat') {
    const years = terms.termCount / periodsPerYear(terms.frequency);
    const totalInterest = Math.round(terms.principalCents * (Number(terms.annualRate) / 100) * years);
    const finalDue = addPeriods(terms.startDate, terms.termCount, terms.frequency);
    const span = Math.max(1, daysBetween(terms.startDate, finalDue));
    const elapsed = Math.min(span, Math.max(0, daysBetween(terms.startDate, quoteDate)));
    const earned = Math.round((totalInterest * elapsed) / span);
    const interestPaid = installments
      .filter((row) => row.status !== 'SUPERSEDED')
      .reduce((sum, row) => sum + row.interestPaidCents, 0);
    accrued = Math.max(0, earned - interestPaid);
  } else if (principalCents > 0) {
    const current = installments.find((row) => row.status === 'Pending' || row.status === 'Partial');
    if (current) {
      const start = periodStart(current.dueDate, terms.frequency);
      const span = Math.max(1, daysBetween(start, current.dueDate));
      const elapsed = Math.min(span, Math.max(0, daysBetween(start, quoteDate)));
      const earned = Math.round((current.interestCents * elapsed) / span);
      accrued = Math.max(0, earned - current.interestPaidCents);
    }
  }

  return {
    quoteDate,
    principalCents,
    interestCents: accrued,
    chargeCents,
    totalCents: principalCents + accrued + chargeCents,
  };
}

export function displayStatus(status, dueDate, today) {
  if ((status === 'Pending' || status === 'Partial') && dueDate < today) return 'Overdue';
  return status;
}
