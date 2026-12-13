import { useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../api';
import type { Borrower } from '../types';

type Props = {
  initial?: Borrower | null;
  onSaved: (borrower: Borrower) => void;
  onCancel: () => void;
};

const empty = {
  fullName: '',
  phone: '',
  email: '',
  address: '',
  birthDate: '',
  occupation: '',
  notes: '',
  monthlyIncome: '',
  monthlyExpenses: '',
  otherDebtPayments: '',
};

export function BorrowerForm({ initial, onSaved, onCancel }: Props) {
  const [fields, setFields] = useState({
    ...empty,
    fullName: initial?.fullName || '',
    phone: initial?.phone || '',
    email: initial?.email || '',
    address: initial?.address || '',
    birthDate: initial?.birthDate || '',
    occupation: initial?.occupation || '',
    notes: initial?.notes || '',
    monthlyIncome: initial ? String(Number(initial.monthlyIncome)) : '',
    monthlyExpenses: initial ? String(Number(initial.monthlyExpenses)) : '',
    otherDebtPayments: initial ? String(Number(initial.otherDebtPayments)) : '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function set(key: keyof typeof empty, value: string) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const path = initial ? `/api/borrowers/${initial.id}` : '/api/borrowers';
      const result = await api<{ borrower: Borrower }>(path, {
        method: initial ? 'PATCH' : 'POST',
        body: fields,
      });
      onSaved(result.borrower);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the borrower.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <div className="card-content">
        <h2 className="card-title">{initial ? 'Edit personal details' : 'New borrower'}</h2>
        <div className="row">
          <label className="field s12 m6"><span>Full name</span><input value={fields.fullName} onChange={(event) => set('fullName', event.target.value)} required maxLength={120} /></label>
          <label className="field s12 m6"><span>Phone</span><input value={fields.phone} onChange={(event) => set('phone', event.target.value)} maxLength={40} /></label>
          <label className="field s12 m6"><span>Email</span><input value={fields.email} onChange={(event) => set('email', event.target.value)} maxLength={120} /></label>
          <label className="field s12 m6"><span>Occupation</span><input value={fields.occupation} onChange={(event) => set('occupation', event.target.value)} maxLength={80} /></label>
          <label className="field s12"><span>Address</span><input value={fields.address} onChange={(event) => set('address', event.target.value)} maxLength={240} /></label>
          <label className="field s12 m4"><span>Date of birth</span><input type="date" value={fields.birthDate} onChange={(event) => set('birthDate', event.target.value)} /></label>
          <label className="field s12 m4"><span>Monthly income</span><input inputMode="decimal" value={fields.monthlyIncome} onChange={(event) => set('monthlyIncome', event.target.value)} /></label>
          <label className="field s12 m4"><span>Monthly expenses</span><input inputMode="decimal" value={fields.monthlyExpenses} onChange={(event) => set('monthlyExpenses', event.target.value)} /></label>
          <label className="field s12 m4"><span>Other monthly debt</span><input inputMode="decimal" value={fields.otherDebtPayments} onChange={(event) => set('otherDebtPayments', event.target.value)} /></label>
          <label className="field s12"><span>Notes</span><textarea value={fields.notes} onChange={(event) => set('notes', event.target.value)} maxLength={1000} rows={3} /></label>
        </div>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <div className="actions">
          <button className="btn btn-filled" type="submit" disabled={busy}>{busy ? 'Saving…' : initial ? 'Save details' : 'Save borrower'}</button>
          <button className="btn btn-quiet" type="button" onClick={onCancel}>Cancel</button>
        </div>
      </div>
    </form>
  );
}
