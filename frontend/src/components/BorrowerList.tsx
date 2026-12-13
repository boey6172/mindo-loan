import { useEffect, useState } from 'react';
import { api } from '../api';
import { pesos } from '../format';
import type { Borrower } from '../types';
import { BorrowerForm } from './BorrowerForm';

type Props = {
  onOpen: (id: number) => void;
};

export function BorrowerList({ onOpen }: Props) {
  const [borrowers, setBorrowers] = useState<Borrower[]>([]);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

  function load() {
    api<{ borrowers: Borrower[] }>('/api/borrowers')
      .then((result) => setBorrowers(result.borrowers))
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Could not load borrowers.'));
  }

  useEffect(() => { load(); }, []);

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">Borrowers</p>
          <h1>People on record</h1>
        </div>
        <button className="btn btn-filled" type="button" onClick={() => setAdding(true)}>Add person</button>
      </header>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      {adding ? <BorrowerForm onCancel={() => setAdding(false)} onSaved={(borrower) => onOpen(borrower.id)} /> : null}
      {borrowers.length === 0 && !adding ? (
        <div className="card"><div className="card-content"><p>Add a person before creating a loan.</p></div></div>
      ) : (
        <div className="row">
          {borrowers.map((borrower) => (
            <article className="card s12 m6" key={borrower.id}>
              <div className="card-content">
                <h2 className="card-title">{borrower.fullName}</h2>
                <p className="meta">{borrower.phone || 'No phone'} · {borrower.occupation || 'No occupation'}</p>
                <dl className="stats">
                  <div><dt>Capacity to pay</dt><dd>{pesos(borrower.capacityToPay)}</dd></div>
                  <div><dt>Loans</dt><dd>{borrower.activeLoanCount} active / {borrower.loanCount}</dd></div>
                </dl>
                <button className="btn btn-filled" type="button" onClick={() => onOpen(borrower.id)}>Open record</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
