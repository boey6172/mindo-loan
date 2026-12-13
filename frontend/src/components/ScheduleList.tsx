import { useEffect, useState } from 'react';
import { api } from '../api';
import { addMonthsIso, pesos, todayIso } from '../format';
import type { ScheduleItem } from '../types';

type Props = {
  onOpen: (loanId: number) => void;
};

export function ScheduleList({ onOpen }: Props) {
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const from = todayIso();
    const to = addMonthsIso(from, 36);
    api<{ items: ScheduleItem[] }>(`/api/schedule?from=${from}&to=${to}`)
      .then((result) => setItems(result.items.filter((item) => item.status !== 'Paid')))
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Could not load the schedule.'));
  }, []);

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">Schedule</p>
          <h1>Upcoming installments</h1>
        </div>
      </header>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      {items.length === 0 && !error ? <div className="card"><div className="card-content"><p>Nothing is waiting to be paid.</p></div></div> : null}
      {items.length > 0 ? (
        <div className="table-wrap">
          <table className="highlight">
            <thead>
              <tr>
                <th>Due</th>
                <th>Borrower</th>
                <th>Loan</th>
                <th>#</th>
                <th>Payment</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={`${item.loanId}-${item.installmentNumber}`}>
                  <td>{item.dueDate}</td>
                  <td>{item.borrowerName} · {item.borrowerPhone || 'No phone'} · {item.borrowerAddress || 'No address'} · capacity {pesos(item.borrowerCapacity)}</td>
                  <td>{item.loanName}</td>
                  <td>{item.installmentNumber}</td>
                  <td>{pesos(item.payment)}</td>
                  <td><span className={`status status-${item.status.toLowerCase()}`}>{item.status}</span></td>
                  <td><button className="text-button" type="button" onClick={() => onOpen(item.loanId)}>Open</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
