import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../api';
import type { AccessArea, RoleRow } from '../types';

export function RolesPage() {
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [areas, setAreas] = useState<AccessArea[]>([]);
  const [editing, setEditing] = useState<RoleRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  function load() {
    Promise.all([
      api<{ roles: RoleRow[] }>('/api/roles'),
      api<{ modules: AccessArea[] }>('/api/modules'),
    ]).then(([roleResult, areaResult]) => {
      setRoles(roleResult.roles);
      setAreas(areaResult.modules);
    }).catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Could not load roles.'));
  }

  useEffect(() => { load(); }, []);

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">Roles</p>
          <h1>Who can open what</h1>
        </div>
        <button className="btn btn-filled" type="button" onClick={() => { setCreating(true); setEditing(null); }}>New role</button>
      </header>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      {creating ? (
        <RoleForm
          areas={areas}
          onCancel={() => setCreating(false)}
          onSaved={() => { setCreating(false); load(); }}
        />
      ) : null}
      {editing ? (
        <RoleForm
          areas={areas}
          role={editing}
          onCancel={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
        />
      ) : null}
      <div className="row">
        {roles.map((role) => (
          <article className="card s12 m6" key={role.id}>
            <div className="card-content">
              <div className="split">
                <h2 className="card-title">{role.name}</h2>
                {role.system ? <span className="status status-active">All access</span> : null}
              </div>
              <p className="meta">{role.userCount} {role.userCount === 1 ? 'account' : 'accounts'}</p>
              <p>{role.areas.map((key) => areas.find((area) => area.key === key)?.label || key).join(' · ') || 'No areas'}</p>
              <button className="btn btn-quiet" type="button" onClick={() => { setEditing(role); setCreating(false); }}>Edit areas</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function RoleForm({
  areas,
  role,
  onCancel,
  onSaved,
}: {
  areas: AccessArea[];
  role?: RoleRow;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const locked = Boolean(role?.system);
  const [name, setName] = useState(role?.name || '');
  const [selected, setSelected] = useState<string[]>(role?.areas || []);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function toggle(key: string) {
    if (locked) return;
    setSelected((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const path = role ? `/api/roles/${role.id}` : '/api/roles';
      await api(path, { method: role ? 'PATCH' : 'POST', body: { name, areas: locked ? role?.areas : selected } });
      onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the role.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card section-gap" onSubmit={save}>
      <div className="card-content">
        <h2 className="card-title">{role ? role.name : 'New role'}</h2>
        {locked ? <p className="notice">Admin keeps every area. These switches stay on.</p> : null}
        <label className="field">
          <span>Role name</span>
          <input value={name} onChange={(event) => setName(event.target.value)} required maxLength={80} disabled={locked} />
        </label>
        <div className="area-list">
          {areas.map((area) => {
            const on = locked || selected.includes(area.key);
            return (
              <label className={`area-switch${on ? ' is-on' : ''}`} key={area.key}>
                <input type="checkbox" checked={on} disabled={locked} onChange={() => toggle(area.key)} />
                <span>
                  <strong>{area.label}</strong>
                  <small>{area.summary}</small>
                  <small className="meta">{area.details}</small>
                </span>
              </label>
            );
          })}
        </div>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <div className="actions">
          {locked ? null : <button className="btn btn-filled" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save role'}</button>}
          <button className="btn btn-quiet" type="button" onClick={onCancel}>Close</button>
        </div>
      </div>
    </form>
  );
}
