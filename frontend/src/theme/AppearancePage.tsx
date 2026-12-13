import { useState } from 'react';
import { api } from '../api';
import type { Palette, Theme, User } from '../types';
import { applyTheme, defaultTheme } from './theme';

type Props = {
  user: User;
  onTheme: (theme: Theme) => void;
};

const roles: Array<{ key: keyof Palette; title: string; share: string }> = [
  { key: 'dominant', title: 'Dominant', share: '60%' },
  { key: 'secondary', title: 'Secondary', share: '30%' },
  { key: 'accent', title: 'Accent', share: '10%' },
];

export function AppearancePage({ user, onTheme }: Props) {
  const [error, setError] = useState('');
  const theme = user.theme;
  const palette = theme[theme.mode];

  async function save(next: Theme) {
    applyTheme(next);
    onTheme(next);
    setError('');
    try {
      const result = await api<{ user: User }>('/api/settings/theme', { method: 'PATCH', body: next });
      onTheme(result.user.theme);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the theme.');
    }
  }

  function updateColor(key: keyof Palette, value: string) {
    const next: Theme = {
      ...theme,
      [theme.mode]: { ...palette, [key]: value },
    };
    void save(next);
  }

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">Appearance</p>
          <h1>Light, dark, and your colors</h1>
        </div>
      </header>
      <div className="card">
        <div className="card-content">
          <div className="segmented">
            <button type="button" className={theme.mode === 'light' ? 'is-on' : ''} onClick={() => save({ ...theme, mode: 'light' })}>Light</button>
            <button type="button" className={theme.mode === 'dark' ? 'is-on' : ''} onClick={() => save({ ...theme, mode: 'dark' })}>Dark</button>
          </div>
          <p className="lede">The page uses the dominant color, panels use the secondary color, and buttons use the accent.</p>
          <div className="row color-grid">
            {roles.map((role) => (
              <label className="s12 m4 field" key={role.key}>
                <span>{role.title} · {role.share}</span>
                <input type="color" value={palette[role.key]} onChange={(event) => updateColor(role.key, event.target.value)} aria-label={`${role.title} color`} />
                <code>{palette[role.key]}</code>
              </label>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-quiet"
            onClick={() => save({ ...theme, [theme.mode]: defaultTheme[theme.mode] })}
          >
            Reset {theme.mode} colors
          </button>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
        </div>
      </div>
    </section>
  );
}
