import { useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../api';
import type { User } from '../types';

type Props = {
  onSignedIn: (user: User) => void;
};

export function LoginPage({ onSignedIn }: Props) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await api<{ user: User }>('/api/auth/login', { method: 'POST', body: { username, password } });
      onSignedIn(result.user);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Request failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-screen">
      <form className="card login-card" onSubmit={submit}>
        <div className="card-content">
          <p className="eyebrow login-brand">Mindo Loan</p>
          <h1 className="card-title">Sign in</h1>
          <p className="lede">Track amortization, payments, and due dates for each loan.</p>
          <label className="field">
            <span>Username</span>
            <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" required />
          </label>
          <label className="field">
            <span>Password</span>
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
          </label>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <div className="login-actions">
            <button className="btn btn-filled" type="submit" disabled={busy}>
              {busy ? 'Please wait…' : 'Sign in'}
            </button>
          </div>
        </div>
      </form>
    </main>
  );
}
