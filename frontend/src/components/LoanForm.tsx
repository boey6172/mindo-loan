import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../api';
import { frequencyLabel, methodLabel, pesos, percent, todayIso } from '../format';
import type { Borrower, LoanDetail, LoanPreview, Product } from '../types';

type Props = {
  borrowerId: number;
  onCreated: (loan: LoanDetail) => void;
  onCancel: () => void;
};

export function LoanForm({ borrowerId, onCreated, onCancel }: Props) {
  const [borrower, setBorrower] = useState<Borrower | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState('');
  const [name, setName] = useState('');
  const [principal, setPrincipal] = useState('');
  const [annualRate, setAnnualRate] = useState('');
  const [termCount, setTermCount] = useState('12');
  const [startDate, setStartDate] = useState(todayIso());
  const [frequency, setFrequency] = useState('monthly');
  const [interestMethod, setInterestMethod] = useState<'reducing_balance' | 'flat'>('reducing_balance');
  const [collateralDescription, setCollateralDescription] = useState('');
  const [collateralValue, setCollateralValue] = useState('');
  const [preview, setPreview] = useState<LoanPreview | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const body = {
    borrowerId,
    productId: Number(productId),
    name,
    principal,
    annualRate: Number(annualRate),
    termCount: Number(termCount),
    startDate,
    frequency,
    interestMethod,
    collateralDescription,
    collateralValue,
  };

  useEffect(() => {
    api<{ borrower: Borrower }>(`/api/borrowers/${borrowerId}`)
      .then((result) => setBorrower(result.borrower))
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Could not load the borrower.'));
    api<{ products: Product[] }>('/api/loan-products').then((result) => {
      setProducts(result.products);
      const first = result.products[0];
      if (first) {
        setProductId(String(first.id));
        setAnnualRate(String(Number(first.defaultAnnualRate)));
        setInterestMethod(first.interestMethod);
        setName(`${first.name} loan`);
      }
    }).catch((caught: unknown) => {
      setError(caught instanceof Error ? caught.message : 'Could not load loan products.');
    });
  }, [borrowerId]);

  function chooseProduct(id: string) {
    setProductId(id);
    const product = products.find((item) => String(item.id) === id);
    if (!product) return;
    setAnnualRate(String(Number(product.defaultAnnualRate)));
    setInterestMethod(product.interestMethod);
  }

  async function review(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await api<{ preview: LoanPreview }>('/api/loans/preview', { method: 'POST', body });
      setPreview(result.preview);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not review the loan.');
    } finally {
      setBusy(false);
    }
  }

  async function create() {
    setBusy(true);
    setError('');
    try {
      const result = await api<{ loan: LoanDetail }>('/api/loans', { method: 'POST', body });
      onCreated(result.loan);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create the loan.');
    } finally {
      setBusy(false);
    }
  }

  if (preview) {
    const overCapacity = Number(preview.contractualPayment) > Number(preview.borrower.capacityToPay);
    return (
      <section>
        <header className="page-head">
          <div>
            <p className="eyebrow">Verify before saving</p>
            <h1>{preview.name}</h1>
          </div>
          <button className="btn btn-quiet no-print" type="button" onClick={() => window.print()}>Print</button>
        </header>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <div className="row">
          <article className="card s12 m6">
            <div className="card-content">
              <h2 className="card-title">{preview.borrower.fullName}</h2>
              <p className="meta">{preview.borrower.phone || 'No phone'} · {preview.borrower.address || 'No address'}</p>
              <dl className="stats">
                <div><dt>Capacity to pay</dt><dd>{pesos(preview.borrower.capacityToPay)}</dd></div>
                <div><dt>Installment</dt><dd>{pesos(preview.contractualPayment)}</dd></div>
              </dl>
              {overCapacity ? <p className="notice">The installment is higher than this person's capacity to pay. You can still create the loan.</p> : <p className="meta">The installment fits the recorded capacity to pay.</p>}
            </div>
          </article>
          <article className="card s12 m6">
            <div className="card-content">
              <h2 className="card-title">Terms</h2>
              <p>{preview.productName} · {methodLabel(preview.interestMethod)} · {percent(preview.annualRate)} · {preview.termCount} {frequencyLabel(preview.frequency).toLowerCase()}</p>
              <dl className="stats">
                <div><dt>Amount</dt><dd>{pesos(preview.principal)}</dd></div>
                <div><dt>Total interest</dt><dd>{pesos(preview.totalInterest)}</dd></div>
                <div><dt>Total repayment</dt><dd>{pesos(preview.totalRepayment)}</dd></div>
                <div><dt>Starts</dt><dd>{preview.startDate}</dd></div>
              </dl>
              <p>{preview.collateralDescription || preview.collateralValue ? `Collateral: ${preview.collateralDescription || 'Unnamed'}${preview.collateralValue ? ` · ${pesos(preview.collateralValue)}` : ''}` : 'No collateral'}</p>
            </div>
          </article>
        </div>
        <div className="table-wrap section-gap">
          <table>
            <thead>
              <tr>
                <th>#</th><th>Due</th><th>Beginning</th><th>Interest</th><th>Principal</th><th>Payment</th><th>Ending</th>
              </tr>
            </thead>
            <tbody>
              {preview.schedule.map((row) => (
                <tr key={row.number}>
                  <td>{row.number}</td>
                  <td>{row.dueDate}</td>
                  <td>{pesos(row.beginningBalance)}</td>
                  <td>{pesos(row.interest)}</td>
                  <td>{pesos(row.principal)}</td>
                  <td>{pesos(row.payment)}</td>
                  <td>{pesos(row.endingBalance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="actions section-gap no-print">
          <button className="btn btn-filled" type="button" onClick={create} disabled={busy}>{busy ? 'Creating…' : 'Create loan'}</button>
          <button className="btn btn-quiet" type="button" onClick={() => setPreview(null)}>Back</button>
        </div>
      </section>
    );
  }

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">{borrower ? borrower.fullName : 'Borrower'}</p>
          <h1>Set the terms</h1>
        </div>
      </header>
      <form className="card" onSubmit={review}>
        <div className="card-content">
          <div className="row">
            <label className="field s12 m6">
              <span>Loan name</span>
              <input value={name} onChange={(event) => setName(event.target.value)} required maxLength={80} />
            </label>
            <label className="field s12 m6">
              <span>Product</span>
              <select className="browser-default" value={productId} onChange={(event) => chooseProduct(event.target.value)} required>
                {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
              </select>
            </label>
            <label className="field s12 m4"><span>Amount (PHP)</span><input inputMode="decimal" value={principal} onChange={(event) => setPrincipal(event.target.value)} required /></label>
            <label className="field s12 m4"><span>Annual rate (%)</span><input inputMode="decimal" value={annualRate} onChange={(event) => setAnnualRate(event.target.value)} required /></label>
            <label className="field s12 m4"><span>Term (periods)</span><input inputMode="numeric" value={termCount} onChange={(event) => setTermCount(event.target.value)} required /></label>
            <label className="field s12 m4"><span>Start date</span><input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required /></label>
            <label className="field s12 m4">
              <span>Frequency</span>
              <select className="browser-default" value={frequency} onChange={(event) => setFrequency(event.target.value)}>
                <option value="monthly">Monthly</option>
                <option value="semimonthly">Semi-monthly</option>
                <option value="weekly">Weekly</option>
              </select>
            </label>
            <label className="field s12 m4">
              <span>Interest method</span>
              <select className="browser-default" value={interestMethod} onChange={(event) => setInterestMethod(event.target.value as 'reducing_balance' | 'flat')}>
                <option value="reducing_balance">Reducing balance</option>
                <option value="flat">Flat</option>
              </select>
            </label>
            <label className="field s12 m8"><span>Collateral description</span><input value={collateralDescription} onChange={(event) => setCollateralDescription(event.target.value)} maxLength={200} placeholder="Leave blank if there is none" /></label>
            <label className="field s12 m4"><span>Collateral value</span><input inputMode="decimal" value={collateralValue} onChange={(event) => setCollateralValue(event.target.value)} /></label>
          </div>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <div className="actions">
            <button className="btn btn-filled" type="submit" disabled={busy}>{busy ? 'Reviewing…' : 'Review loan'}</button>
            <button className="btn btn-quiet" type="button" onClick={onCancel}>Cancel</button>
          </div>
        </div>
      </form>
    </section>
  );
}
