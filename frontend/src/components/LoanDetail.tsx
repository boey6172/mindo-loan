import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../api';
import { frequencyLabel, kindLabel, methodLabel, pesos, percent, todayIso } from '../format';
import type { LoanDetail as Loan, Payoff, Payment } from '../types';

type Props = {
  loanId: number;
  onBack: () => void;
  canPay: boolean;
};

export function LoanDetail({ loanId, onBack, canPay }: Props) {
  const [loan, setLoan] = useState<Loan | null>(null);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [paidOn, setPaidOn] = useState(todayIso());
  const [kind, setKind] = useState('installment');
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const [payoff, setPayoff] = useState<Payoff | null>(null);

  async function load() {
    const result = await api<{ loan: Loan }>(`/api/loans/${loanId}`);
    setLoan(result.loan);
    setName(result.loan.name);
    setPayoff(result.loan.payoff);
    setAmount(result.loan.contractualPayment);
  }

  useEffect(() => {
    load().catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Could not load the loan.'));
  }, [loanId]);

  async function refreshPayoff(date: string) {
    const result = await api<{ payoff: Payoff }>(`/api/loans/${loanId}/payoff?date=${date}`);
    setPayoff(result.payoff);
    return result.payoff;
  }

  async function saveName(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      const result = await api<{ loan: Loan }>(`/api/loans/${loanId}`, { method: 'PATCH', body: { name } });
      setLoan(result.loan);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not rename the loan.');
    }
  }

  async function recordPayment(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await api<{ loan: Loan; receipt: Payment }>(`/api/loans/${loanId}/payments`, {
        method: 'POST',
        body: { amount, paidOn, kind },
      });
      setLoan(result.loan);
      setReceipt(result.receipt);
      setPayoff(result.loan.payoff);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not record the payment.');
    } finally {
      setBusy(false);
    }
  }

  async function reverse(paymentId: number) {
    setError('');
    try {
      const result = await api<{ loan: Loan }>(`/api/payments/${paymentId}/reversals`, { method: 'POST', body: {} });
      setLoan(result.loan);
      setReceipt(null);
      setPayoff(result.loan.payoff);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not reverse the payment.');
    }
  }

  async function closeLoan() {
    setError('');
    try {
      const result = await api<{ loan: Loan }>(`/api/loans/${loanId}/close`, { method: 'POST', body: {} });
      setLoan(result.loan);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not close the loan.');
    }
  }

  async function waive(chargeId: number) {
    setError('');
    try {
      const result = await api<{ loan: Loan }>(`/api/loans/${loanId}/charges/${chargeId}/waive`, { method: 'POST', body: {} });
      setLoan(result.loan);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not waive the charge.');
    }
  }

  if (!loan) {
    return <p>{error || 'Loading loan…'}</p>;
  }

  const latestActive = [...loan.payments].reverse().find((payment) => !payment.reversalOf && !payment.reversed);

  return (
    <section>
      <header className="page-head">
        <div>
          <button className="text-button" type="button" onClick={onBack}>All loans</button>
          <p className="eyebrow">{loan.product.name} · {methodLabel(loan.interestMethod)}</p>
          <h1>{loan.name}</h1>
          {loan.borrower ? (
            <p>
              <a href={`#/borrowers/${loan.borrower.id}`}>{loan.borrower.fullName}</a>
              {' · '}{loan.borrower.phone || 'No phone'}
              {' · '}{loan.borrower.address || 'No address'}
              {' · capacity '}{pesos(loan.borrower.capacityToPay)}
            </p>
          ) : null}
          <p className="meta">{loan.collateralDescription || loan.collateralValue ? `Collateral: ${loan.collateralDescription || 'Unnamed'}${loan.collateralValue ? ` · ${pesos(loan.collateralValue)}` : ''}` : 'No collateral'}</p>
        </div>
        <span className={`status status-${loan.status.toLowerCase()}`}>{loan.status === 'ACTIVE' ? 'Active' : 'Closed'}</span>
      </header>

      {error ? <p className="form-error" role="alert">{error}</p> : null}

      <div className="row">
        <article className="card s12 m8">
          <div className="card-content">
            <dl className="stats">
              <div><dt>Principal</dt><dd>{pesos(loan.principal)}</dd></div>
              <div><dt>Outstanding</dt><dd>{pesos(loan.summary.outstandingPrincipal)}</dd></div>
              <div><dt>Rate</dt><dd>{percent(loan.annualRate)}</dd></div>
              <div><dt>Payment</dt><dd>{pesos(loan.contractualPayment)}</dd></div>
              <div><dt>Term</dt><dd>{loan.termCount} {frequencyLabel(loan.frequency).toLowerCase()}</dd></div>
              <div><dt>Next due</dt><dd>{loan.summary.nextDueDate || 'None'}</dd></div>
            </dl>
            <form className="rename" onSubmit={saveName}>
              <label className="field">
                <span>Loan name</span>
                <input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} />
              </label>
              <button className="btn btn-quiet" type="submit">Save name</button>
            </form>
          </div>
        </article>
        <article className="card s12 m4">
          <div className="card-content">
            <h2 className="card-title">Payoff on {payoff?.quoteDate}</h2>
            <p className="figure">{pesos(payoff?.total || loan.payoff.total)}</p>
            <p className="meta">Principal {pesos(payoff?.principal || loan.payoff.principal)} · interest {pesos(payoff?.interest || loan.payoff.interest)} · charges {pesos(payoff?.charges || loan.payoff.charges)}</p>
            <p className="meta">This quote uses interest accrued to the date. It does not include future interest.</p>
          </div>
        </article>
      </div>

      {loan.status === 'ACTIVE' && canPay ? (
        <form className="card section-gap" onSubmit={recordPayment}>
          <div className="card-content">
            <h2 className="card-title">Record a payment</h2>
            <div className="row">
              <label className="field s12 m3">
                <span>Amount</span>
                <input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} required />
              </label>
              <label className="field s12 m3">
                <span>Date</span>
                <input type="date" value={paidOn} onChange={(event) => {
                  setPaidOn(event.target.value);
                  refreshPayoff(event.target.value).catch(() => undefined);
                }} required />
              </label>
              <label className="field s12 m6">
                <span>Payment type</span>
                <select className="browser-default" value={kind} onChange={(event) => {
                  const next = event.target.value;
                  setKind(next);
                  if (next === 'settlement' && payoff) setAmount(payoff.total);
                  if (next === 'installment') setAmount(loan.contractualPayment);
                }}>
                  <option value="installment">Installment (full or partial)</option>
                  <option value="late">Late payment</option>
                  <option value="additional_principal">Additional principal</option>
                  <option value="settlement">Payoff settlement</option>
                </select>
              </label>
            </div>
            <button className="btn btn-filled" type="submit" disabled={busy}>{busy ? 'Posting…' : 'Post payment'}</button>
          </div>
        </form>
      ) : null}

      {receipt ? <Receipt payment={receipt} loanName={loan.name} /> : null}

      <div className="table-wrap section-gap">
        <table className="highlight">
          <thead>
            <tr>
              <th>#</th>
              <th>Due</th>
              <th>Beginning</th>
              <th>Interest</th>
              <th>Principal</th>
              <th>Payment</th>
              <th>Ending</th>
              <th>Paid</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {loan.schedule.map((row) => (
              <tr key={`${row.version}-${row.number}`}>
                <td>{row.number}</td>
                <td>{row.dueDate}</td>
                <td>{pesos(row.beginningBalance)}</td>
                <td>{pesos(row.interest)}</td>
                <td>{pesos(row.principal)}</td>
                <td>{pesos(row.payment)}</td>
                <td>{pesos(row.endingBalance)}</td>
                <td>{pesos(row.amountPaid)}</td>
                <td><span className={`status status-${row.status.toLowerCase()}`}>{row.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {loan.supersededCount > 0 ? <p className="meta">{loan.supersededCount} earlier installment rows are kept after a schedule change and are hidden from this table.</p> : null}

      <div className="row section-gap">
        <article className="card s12 m7">
          <div className="card-content">
            <h2 className="card-title">Receipts</h2>
            {loan.payments.length === 0 ? <p>No payments yet.</p> : (
              <ul className="plain-list">
                {loan.payments.map((payment) => (
                  <li key={payment.id}>
                    <button className="text-button" type="button" onClick={() => setReceipt(payment)}>{payment.receiptNumber}</button>
                    <span>{payment.paidOn} · {kindLabel(payment.kind)} · {pesos(payment.amount)}</span>
                    {payment.reversed ? <span className="status status-partial">Reversed</span> : null}
                    {canPay && latestActive?.id === payment.id && loan.status === 'ACTIVE' ? (
                      <button className="btn btn-quiet" type="button" onClick={() => reverse(payment.id)}>Reverse</button>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </article>
        <article className="card s12 m5">
          <div className="card-content">
            <h2 className="card-title">Charges and closure</h2>
            {loan.charges.length === 0 ? <p className="meta">No penalties or fees.</p> : (
              <ul className="plain-list">
                {loan.charges.map((charge) => (
                  <li key={charge.id}>
                    <span>{charge.reason} · {pesos(charge.amount)} · {charge.status}</span>
                    {canPay && charge.status === 'open' && loan.status === 'ACTIVE' ? (
                      <button className="btn btn-quiet" type="button" onClick={() => waive(charge.id)}>Waive</button>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            {canPay && loan.status === 'ACTIVE' ? (
              <button className="btn btn-filled" type="button" onClick={closeLoan}>Close loan</button>
            ) : loan.status === 'ACTIVE' ? <p className="meta">Payments are not included in your role.</p> : <p className="meta">Closed on {loan.closedOn}.</p>}
          </div>
        </article>
      </div>

      {loan.closure ? <Settlement report={loan.closure} /> : null}
    </section>
  );
}

function Receipt({ payment, loanName }: { payment: Payment; loanName: string }) {
  return (
    <article className="card receipt section-gap">
      <div className="card-content">
        <p className="eyebrow">Receipt {payment.receiptNumber}</p>
        <h2 className="card-title">{loanName}</h2>
        <p>{payment.paidOn} · {kindLabel(payment.kind)} · {pesos(payment.amount)}</p>
        {payment.reversed ? <p>This receipt was reversed. The original record is kept.</p> : null}
        <ul className="plain-list">
          {payment.allocations.map((line, index) => (
            <li key={`${line.target}-${index}`}>
              <span>{line.target.replaceAll('_', ' ')}{line.installmentNumber ? ` #${line.installmentNumber}` : ''}</span>
              <span>Interest {pesos(line.interest)} · Principal {pesos(line.principal)} · Penalty {pesos(line.penalty)}</span>
            </li>
          ))}
        </ul>
        <button className="btn btn-quiet no-print" type="button" onClick={() => window.print()}>Print receipt</button>
      </div>
    </article>
  );
}

function Settlement({ report }: { report: NonNullable<Loan['closure']> }) {
  return (
    <article className="card section-gap">
      <div className="card-content">
        <p className="eyebrow">Settlement report</p>
        <h2 className="card-title">{report.loanName}</h2>
        <p className="meta">Closed {report.closedOn} · {report.productName} · {methodLabel(report.interestMethod)} · {percent(report.annualRate)}</p>
        <dl className="stats">
          <div><dt>Principal paid</dt><dd>{pesos(report.totalPrincipalPaid)}</dd></div>
          <div><dt>Interest paid</dt><dd>{pesos(report.totalInterestPaid)}</dd></div>
          <div><dt>Penalties paid</dt><dd>{pesos(report.totalPenaltiesPaid)}</dd></div>
          <div><dt>Outstanding</dt><dd>{pesos(report.outstandingPrincipal)}</dd></div>
        </dl>
        <h3>Receipts kept on file</h3>
        <ul className="plain-list">
          {report.receipts.map((receipt) => (
            <li key={receipt.receiptNumber}>
              <span>{receipt.receiptNumber}</span>
              <span>{receipt.paidOn} · {kindLabel(receipt.kind)} · {pesos(receipt.amount)}</span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
