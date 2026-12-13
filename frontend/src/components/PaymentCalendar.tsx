import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { pesos, todayIso } from '../format';
import type { ScheduleItem } from '../types';

type Props = {
  onOpen: (loanId: number) => void;
};

const weekdays = [
  { long: 'Sun', short: 'S' },
  { long: 'Mon', short: 'M' },
  { long: 'Tue', short: 'T' },
  { long: 'Wed', short: 'W' },
  { long: 'Thu', short: 'T' },
  { long: 'Fri', short: 'F' },
  { long: 'Sat', short: 'S' },
];

function monthKey(year: number, month: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

function cellsFor(year: number, month: number) {
  const first = new Date(year, month, 1);
  const count = new Date(year, month + 1, 0).getDate();
  const cells: Array<string | null> = Array(first.getDay()).fill(null);
  for (let day = 1; day <= count; day += 1) {
    cells.push(`${monthKey(year, month)}-${String(day).padStart(2, '0')}`);
  }
  return cells;
}

export function PaymentCalendar({ onOpen }: Props) {
  const [cursor, setCursor] = useState(() => {
    const [year, month] = todayIso().split('-').map(Number);
    return { year, month: month - 1 };
  });
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const from = `${monthKey(cursor.year, cursor.month)}-01`;
    const last = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const to = `${monthKey(cursor.year, cursor.month)}-${String(last).padStart(2, '0')}`;
    api<{ items: ScheduleItem[] }>(`/api/schedule?from=${from}&to=${to}`)
      .then((result) => setItems(result.items))
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Could not load the calendar.'));
  }, [cursor]);

  const byDate = useMemo(() => {
    const map = new Map<string, ScheduleItem[]>();
    for (const item of items) {
      const list = map.get(item.dueDate) || [];
      list.push(item);
      map.set(item.dueDate, list);
    }
    return map;
  }, [items]);

  const label = new Date(cursor.year, cursor.month, 1).toLocaleString('en-PH', { month: 'long', year: 'numeric' });
  const selectedItems = selected ? byDate.get(selected) || [] : [];
  const today = todayIso();

  function shift(delta: number) {
    const next = new Date(cursor.year, cursor.month + delta, 1);
    setCursor({ year: next.getFullYear(), month: next.getMonth() });
    setSelected(null);
  }

  return (
    <section className="calendar-page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Calendar</p>
          <h1>{label}</h1>
        </div>
        <div className="actions calendar-toolbar">
          <button className="btn btn-quiet" type="button" onClick={() => shift(-1)}>Previous</button>
          <button className="btn btn-quiet" type="button" onClick={() => shift(1)}>Next</button>
        </div>
      </header>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <p className="calendar-hint">Tap a date to see that day's payments.</p>
      <div className="calendar-layout">
        <div className="calendar" role="grid" aria-label={label}>
          {weekdays.map((day) => (
            <div className="calendar-weekday" key={day.long} aria-hidden="true">
              <span className="weekday-long">{day.long}</span>
              <span className="weekday-short">{day.short}</span>
            </div>
          ))}
          {cellsFor(cursor.year, cursor.month).map((date, index) => {
            const due = date ? byDate.get(date) || [] : [];
            return (
              <button
                className={`calendar-day${date === today ? ' is-today' : ''}${date && date === selected ? ' is-selected' : ''}`}
                type="button"
                key={date || `empty-${index}`}
                disabled={!date}
                aria-pressed={date ? date === selected : undefined}
                aria-label={date ? `${Number(date.slice(-2))}${due.length ? `, ${due.length} scheduled` : ''}` : undefined}
                onClick={() => date && setSelected(date)}
              >
                <span>{date ? Number(date.slice(-2)) : ''}</span>
                {due.length > 0 ? <span className="calendar-count" aria-hidden="true">{due.length > 1 ? due.length : ''}</span> : null}
                {due.slice(0, 2).map((item) => (
                  <em className={`chip status-${item.status.toLowerCase()}`} key={`${item.loanId}-${item.installmentNumber}`}>{item.loanName}</em>
                ))}
                {due.length > 2 ? <em className="chip">+{due.length - 2}</em> : null}
              </button>
            );
          })}
        </div>
        <aside className={`card calendar-panel${selected ? ' is-open' : ''}`}>
          <div className="card-content">
            {selected ? (
              <>
                <div className="calendar-panel-head">
                  <h2 className="card-title">{new Date(`${selected}T00:00:00`).toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</h2>
                  <button className="calendar-close" type="button" onClick={() => setSelected(null)}>Close</button>
                </div>
                {selectedItems.length === 0 ? <p>No payments are scheduled.</p> : (
                  <ul className="plain-list">
                    {selectedItems.map((item) => (
                      <li key={`${item.loanId}-${item.installmentNumber}`}>
                        <span>{item.borrowerName} · {item.loanName} · #{item.installmentNumber} · {pesos(item.payment)}</span>
                        <span>{item.borrowerPhone || 'No phone'} · {item.borrowerAddress || 'No address'} · capacity {pesos(item.borrowerCapacity)}</span>
                        <span className={`status status-${item.status.toLowerCase()}`}>{item.status}</span>
                        <button className="text-button" type="button" onClick={() => onOpen(item.loanId)}>Open loan</button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <>
                <h2 className="card-title">Selected date</h2>
                <p>Click a date to see the payments scheduled that day.</p>
              </>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
