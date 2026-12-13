import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../api';
import type { AccountRow, RoleRow } from '../types';

type Props = {
  currentUserId: number;
  onSelfUpdated: (account: AccountRow) => void;
};

const emptyForm = {
  fullName: '',
  phone: '',
  username: '',
  password: '',
  roleId: '',
};

export function UsersPage({ currentUserId, onSelfUpdated }: Props) {
  const [users, setUsers] = useState<AccountRow[]>([]);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<AccountRow | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function load() {
    Promise.all([
      api<{ users: AccountRow[] }>('/api/users'),
      api<{ roles: RoleRow[] }>('/api/roles'),
    ]).then(([userResult, roleResult]) => {
      setUsers(userResult.users);
      setRoles(roleResult.roles);
      setForm((current) => current.roleId ? current : { ...current, roleId: roleResult.roles[0] ? String(roleResult.roles[0].id) : '' });
    }).catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Could not load accounts.'));
  }

  useEffect(() => { load(); }, []);

  function setField(key: keyof typeof emptyForm, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function startEdit(user: AccountRow) {
    setEditing(user);
    setForm({
      fullName: user.fullName,
      phone: user.phone,
      username: user.username,
      password: '',
      roleId: String(user.roleId),
    });
    setError('');
  }

  function cancelEdit() {
    setEditing(null);
    setForm({ ...emptyForm, roleId: roles[0] ? String(roles[0].id) : '' });
    setError('');
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const body = {
      fullName: form.fullName,
      phone: form.phone,
      username: form.username,
      password: form.password,
      roleId: Number(form.roleId),
    };
    try {
      const result = await api<{ user: AccountRow }>(editing ? `/api/users/${editing.id}` : '/api/users', {
        method: editing ? 'PATCH' : 'POST',
        body,
      });
      if (result.user.id === currentUserId) onSelfUpdated(result.user);
      cancelEdit();
      load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the account.');
    } finally {
      setBusy(false);
    }
  }

  const self = editing?.id === currentUserId;

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">Users</p>
          <h1>Accounts</h1>
        </div>
      </header>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <form className="card" onSubmit={save}>
        <div className="card-content">
          <h2 className="card-title">{editing ? `Edit ${editing.username}` : 'New account'}</h2>
          <div className="row">
            <label className="field s12 m6">
              <span>Name</span>
              <input value={form.fullName} onChange={(event) => setField('fullName', event.target.value)} required maxLength={120} />
            </label>
            <label className="field s12 m6">
              <span>Contact number</span>
              <input value={form.phone} onChange={(event) => setField('phone', event.target.value)} maxLength={40} />
            </label>
            <label className="field s12 m4">
              <span>Username</span>
              <input value={form.username} onChange={(event) => setField('username', event.target.value)} required minLength={3} maxLength={32} />
            </label>
            <label className="field s12 m4">
              <span>{editing ? 'New password' : 'Password'}</span>
              <input type="password" value={form.password} onChange={(event) => setField('password', event.target.value)} required={!editing} minLength={editing && !form.password ? undefined : 10} />
            </label>
            <label className="field s12 m4">
              <span>Role</span>
              <select className="browser-default" value={form.roleId} disabled={self} onChange={(event) => setField('roleId', event.target.value)} required>
                {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
              </select>
            </label>
          </div>
          {self ? <p className="meta">You can update your name, contact number, and password. Your role stays the same.</p> : null}
          {editing && !self ? <p className="meta">Leave the password blank to keep the current one.</p> : null}
          <div className="actions">
            <button className="btn btn-filled" type="submit" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save account' : 'Create account'}</button>
            {editing ? <button className="btn btn-quiet" type="button" onClick={cancelEdit}>Cancel</button> : null}
          </div>
        </div>
      </form>
      <div className="table-wrap section-gap">
        <table>
          <thead>
            <tr><th>Name</th><th>Contact</th><th>Username</th><th>Role</th><th></th></tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.fullName}{user.id === currentUserId ? ' (you)' : ''}</td>
                <td>{user.phone || '—'}</td>
                <td>{user.username}</td>
                <td>{user.roleName}</td>
                <td><button className="text-button" type="button" onClick={() => startEdit(user)}>Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
