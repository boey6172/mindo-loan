import { useEffect, useState } from 'react';
import { api } from '../api';
import { pesos } from '../format';
import type { Borrower } from '../types';
import { BorrowerForm } from './BorrowerForm';

type Props = {
  borrowerId: number;
  onBack: () => void;
  onCreateLoan: () => void;
  onOpenLoan: (id: number) => void;
};

export function BorrowerDetail({ borrowerId, onBack, onCreateLoan, onOpenLoan }: Props) {
  const [borrower, setBorrower] = useState<Borrower | null>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');

  function load() {
    api<{ borrower: Borrower }>(`/api/borrowers/${borrowerId}`)
      .then((result) => setBorrower(result.borrower))
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Could not load the borrower.'));
  }

  useEffect(() => { load(); }, [borrowerId]);

  if (!borrower) return <p>{error || 'Loading borrower…'}</p>;

  return (
    <section>
      <header className="page-head">
        <div>
          <button className="text-button" type="button" onClick={onBack}>All borrowers</button>
          <p className="eyebrow">Borrower record</p>
          <h1>{borrower.fullName}</h1>
        </div>
        <button className="btn btn-filled" type="button" onClick={onCreateLoan}>Create loan</button>
      </header>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      {editing ? (
        <BorrowerForm
          initial={borrower}
          onCancel={() => setEditing(false)}
          onSaved={(saved) => {
            setBorrower(saved);
            setEditing(false);
          }}
        />
      ) : (
        <div className="row">
          <article className="card s12 m7">
            <div className="card-content">
              <div className="split">
                <h2 className="card-title">Personal details</h2>
                <button className="btn btn-quiet" type="button" onClick={() => setEditing(true)}>Edit</button>
              </div>
              <dl className="stats">
                <div><dt>Phone</dt><dd>{borrower.phone || '—'}</dd></div>
                <div><dt>Email</dt><dd>{borrower.email || '—'}</dd></div>
                <div><dt>Occupation</dt><dd>{borrower.occupation || '—'}</dd></div>
                <div><dt>Date of birth</dt><dd>{borrower.birthDate || '—'}</dd></div>
              </dl>
              <p>{borrower.address || 'No address recorded.'}</p>
              {borrower.notes ? <p className="meta">{borrower.notes}</p> : null}
            </div>
          </article>
          <article className="card s12 m5">
            <div className="card-content">
              <h2 className="card-title">Capacity to pay</h2>
              <p className="figure">{pesos(borrower.capacityToPay)}</p>
              <p className="meta">Income {pesos(borrower.monthlyIncome)} minus expenses {pesos(borrower.monthlyExpenses)} minus other debt {pesos(borrower.otherDebtPayments)}.</p>
            </div>
          </article>
        </div>
      )}
      <article className="card section-gap">
        <div className="card-content">
          <h2 className="card-title">Loans</h2>
          {(borrower.loans || []).length === 0 ? <p>No loans yet. Create one from this record.</p> : (
            <ul className="plain-list">
              {(borrower.loans || []).map((loan) => (
                <li key={loan.id}>
                  <button className="text-button" type="button" onClick={() => onOpenLoan(loan.id)}>{loan.name}</button>
                  <span>{loan.productName} · {pesos(loan.principal)} · {loan.status === 'ACTIVE' ? 'Active' : 'Closed'}</span>
                  <span>{loan.collateralDescription ? `Collateral: ${loan.collateralDescription}` : 'No collateral'}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </article>
    </section>
  );
}
