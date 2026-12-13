import { useEffect, useState } from 'react';
import { api } from './api';
import { LoginPage } from './auth/LoginPage';
import { BorrowerDetail } from './components/BorrowerDetail';
import { BorrowerList } from './components/BorrowerList';
import { LoanDetail } from './components/LoanDetail';
import { LoanForm } from './components/LoanForm';
import { LoanList } from './components/LoanList';
import { PaymentCalendar } from './components/PaymentCalendar';
import { RolesPage } from './components/RolesPage';
import { ScheduleList } from './components/ScheduleList';
import { UsersPage } from './components/UsersPage';
import { AppearancePage } from './theme/AppearancePage';
import { applyTheme, defaultTheme } from './theme/theme';
import type { LoanListItem, User } from './types';

const NAV = [
  { page: 'borrowers', label: 'Borrowers', area: 'borrowers', group: 'lending' },
  { page: 'loans', label: 'Loans', area: 'loans', group: 'lending' },
  { page: 'schedule', label: 'Schedule', area: 'schedule', group: 'lending' },
  { page: 'calendar', label: 'Calendar', area: 'calendar', group: 'lending' },
  { page: 'appearance', label: 'Appearance', area: 'appearance', group: 'account' },
  { page: 'users', label: 'Users', area: 'users', group: 'account' },
  { page: 'roles', label: 'Roles', area: 'roles', group: 'account' },
];

const GROUPS = [
  { id: 'lending', label: 'Lending' },
  { id: 'account', label: 'Account' },
];

function allows(areas: string[], area: string) {
  return areas.includes(area);
}

function firstPage(areas: string[]) {
  return NAV.find((item) => allows(areas, item.area))?.page || '';
}

function readHash() {
  const parts = (window.location.hash || '#/loans').replace(/^#\//, '').split('/').filter(Boolean);
  return { page: parts[0] || 'loans', id: parts[1] || '', extra: parts.slice(2).join('/') };
}

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [route, setRoute] = useState(readHash);
  const [loans, setLoans] = useState<LoanListItem[]>([]);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    applyTheme(defaultTheme);
    api<{ user: User }>('/api/auth/me')
      .then((result) => {
        setUser(result.user);
        applyTheme(result.user.theme);
      })
      .catch(() => setUser(null))
      .finally(() => setReady(true));
    const onHash = () => {
      setRoute(readHash());
      setMenuOpen(false);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  useEffect(() => {
    if (!user?.role?.areas.includes('loans') || route.page !== 'loans' || route.id) return;
    api<{ loans: LoanListItem[] }>('/api/loans')
      .then((result) => setLoans(result.loans))
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Could not load loans.'));
  }, [user, route]);

  function go(hash: string) {
    window.location.hash = hash;
  }

  async function logout() {
    await api('/api/auth/logout', { method: 'POST', body: {} });
    setUser(null);
    applyTheme(defaultTheme);
    go('/loans');
  }

  if (!ready) return <main className="login-screen"><p>Loading…</p></main>;
  if (!user) {
    return (
      <LoginPage onSignedIn={(next) => {
        setUser(next);
        applyTheme(next.theme);
        go(`/${firstPage(next.role?.areas || []) || 'loans'}`);
      }} />
    );
  }

  const loanId = Number(route.id);
  const areas = user.role?.areas || [];
  const pageArea = route.page === 'borrowers' && route.extra === 'loans/new'
    ? 'loans'
    : route.page === 'loans' && route.id === 'new'
      ? 'borrowers'
      : NAV.find((item) => item.page === route.page)?.area || '';
  const allowed = pageArea ? allows(areas, pageArea) : false;

  const home = firstPage(areas) || 'loans';

  return (
    <div className={menuOpen ? 'shell is-menu-open' : 'shell'}>
      <aside className="sidebar" id="app-sidebar">
        <a className="sidebar-brand" href={`#/${home}`}>Mindo Loan</a>
        <nav className="side-nav" aria-label="Main">
          {GROUPS.map((group) => {
            const items = NAV.filter((item) => item.group === group.id && allows(areas, item.area));
            if (!items.length) return null;
            return (
              <div className="side-group" key={group.id}>
                <p className="side-label">{group.label}</p>
                <ul>
                  {items.map((item) => (
                    <li key={item.page}>
                      <a
                        className={route.page === item.page ? 'is-active' : ''}
                        href={`#/${item.page}`}
                        aria-current={route.page === item.page ? 'page' : undefined}
                        onClick={() => setMenuOpen(false)}
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>
      </aside>
      {menuOpen ? (
        <button className="sidebar-backdrop" type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
      ) : null}
      <div className="shell-main">
      <header className="topbar">
        <button
          className="menu-button"
          type="button"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          aria-controls="app-sidebar"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3 5h14M3 10h14M3 15h14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
        <div className="nav-user">
          <span>{user.fullName || user.username}</span>
          <button className="btn btn-filled" type="button" onClick={logout}>Log out</button>
        </div>
      </header>
      <main className="page">
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        {!allowed ? (
          <section>
            <p className="eyebrow">Access</p>
            <h1>This page is not in your role</h1>
            <p>Ask someone with the Users area to assign a role that includes it.</p>
          </section>
        ) : null}
        {allowed && route.page === 'users' ? (
          <UsersPage
            currentUserId={user.id}
            onSelfUpdated={(account) => setUser({ ...user, username: account.username, fullName: account.fullName, phone: account.phone })}
          />
        ) : null}
        {allowed && route.page === 'roles' ? <RolesPage /> : null}
        {allowed && route.page === 'borrowers' && !route.id ? (
          <BorrowerList onOpen={(id) => go(`/borrowers/${id}`)} />
        ) : null}
        {allowed && route.page === 'borrowers' && route.id && route.extra === 'loans/new' ? (
          <LoanForm
            borrowerId={Number(route.id)}
            onCancel={() => go(`/borrowers/${route.id}`)}
            onCreated={(loan) => go(`/loans/${loan.id}`)}
          />
        ) : null}
        {allowed && route.page === 'borrowers' && route.id && route.extra !== 'loans/new' ? (
          <BorrowerDetail
            borrowerId={Number(route.id)}
            onBack={() => go('/borrowers')}
            onCreateLoan={() => go(`/borrowers/${route.id}/loans/new`)}
            onOpenLoan={(id) => go(`/loans/${id}`)}
          />
        ) : null}
        {allowed && route.page === 'loans' && !route.id ? (
          <LoanList
            loans={loans}
            onOpen={(id) => go(`/loans/${id}`)}
            onOpenBorrower={(id) => go(`/borrowers/${id}`)}
            onCreate={() => go('/borrowers')}
          />
        ) : null}
        {allowed && route.page === 'loans' && route.id === 'new' ? (
          <BorrowerList onOpen={(id) => go(`/borrowers/${id}`)} />
        ) : null}
        {allowed && route.page === 'loans' && route.id && route.id !== 'new' ? (
          <LoanDetail loanId={loanId} onBack={() => go('/loans')} canPay={allows(areas, 'payments')} />
        ) : null}
        {allowed && route.page === 'schedule' ? <ScheduleList onOpen={(id) => go(`/loans/${id}`)} /> : null}
        {allowed && route.page === 'calendar' ? <PaymentCalendar onOpen={(id) => go(`/loans/${id}`)} /> : null}
        {allowed && route.page === 'appearance' ? (
          <AppearancePage user={user} onTheme={(theme) => setUser({ ...user, theme })} />
        ) : null}
      </main>
      </div>
    </div>
  );
}
