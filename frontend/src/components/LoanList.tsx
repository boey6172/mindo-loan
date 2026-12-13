import { frequencyLabel, methodLabel, pesos, percent } from '../format';
import type { LoanListItem } from '../types';

type Props = {
  loans: LoanListItem[];
  onOpen: (id: number) => void;
  onOpenBorrower: (id: number) => void;
  onCreate: () => void;
};

export function LoanList({ loans, onOpen, onOpenBorrower, onCreate }: Props) {
  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">Loans</p>
          <h1>Your loan book</h1>
        </div>
        <button className="btn btn-filled" type="button" onClick={onCreate}>New loan</button>
      </header>
      {loans.length === 0 ? (
        <div className="card">
          <div className="card-content">
            <h2 className="card-title">No loans yet</h2>
            <p>Add a person first, then create a loan from their record.</p>
            <button className="btn btn-filled" type="button" onClick={onCreate}>Add a person</button>
          </div>
        </div>
      ) : (
        <div className="row">
          {loans.map((loan) => (
            <article className="card s12 m6" key={loan.id}>
              <div className="card-content">
                <div className="split">
                  <h2 className="card-title">{loan.name}</h2>
                  <span className={`status status-${loan.status.toLowerCase()}`}>{loan.status === 'ACTIVE' ? 'Active' : 'Closed'}</span>
                </div>
                <p className="meta">{loan.productName} · {methodLabel(loan.interestMethod)} · {percent(loan.annualRate)} · {frequencyLabel(loan.frequency)}</p>
                <p><button className="text-button" type="button" onClick={() => onOpenBorrower(loan.borrowerId)}>{loan.borrowerName}</button></p>
                <p className="meta">{loan.borrowerPhone || 'No phone'} · {loan.borrowerAddress || 'No address'} · capacity {pesos(loan.borrowerCapacity)}</p>
                <dl className="stats">
                  <div>
                    <dt>Outstanding</dt>
                    <dd>{pesos(loan.summary.outstandingPrincipal)}</dd>
                  </div>
                  <div>
                    <dt>Next due</dt>
                    <dd>{loan.summary.nextDueDate || 'None'}</dd>
                  </div>
                  <div>
                    <dt>Payment</dt>
                    <dd>{pesos(loan.contractualPayment)}</dd>
                  </div>
                </dl>
                <div className="progress" aria-hidden="true">
                  <span style={{ width: `${Math.round(loan.summary.progress * 100)}%` }} />
                </div>
                <p className="meta">{Math.round(loan.summary.progress * 100)}% of {pesos(loan.principal)} principal is paid</p>
                <button className="btn btn-filled" type="button" onClick={() => onOpen(loan.id)}>Open schedule</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
