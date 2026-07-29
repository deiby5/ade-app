import { useCallback, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { selectActiveClient } from '../data/selectors';
import { useAppState } from '../state/AppState';
import { ResetDialog } from './ResetDialog';
import { StorageNotice } from './StorageNotice';

export function AppShell({ children }) {
  const { store, storageStatus, error, actions } = useAppState();
  const [resetOpen, setResetOpen] = useState(false);
  const activeClient = selectActiveClient(store);
  const navigate = useNavigate();
  const location = useLocation();
  const isClientView = location.pathname.startsWith('/client/');
  const closeReset = useCallback(() => setResetOpen(false), []);

  function handleViewChange(event) {
    const value = event.target.value;
    if (value === 'coach') {
      actions.switchToCoach();
      navigate('/coach');
      return;
    }
    actions.switchToClient(value);
    navigate(`/client/${value}`);
  }

  function confirmReset() {
    actions.resetDemoData();
    setResetOpen(false);
    navigate('/coach');
  }

  const navItems = isClientView
    ? [{ to: `/client/${activeClient?.id ?? store.clients[0]?.id}`, label: 'Overview', mark: 'O' }]
    : [
        { to: '/coach', label: 'Overview', mark: 'O' },
        { to: '/coach/programs', label: 'Programs', mark: 'P' },
      ];

  return (
    <div className="app-frame">
      <aside className="sidebar" aria-label="Primary navigation">
        <Brand />
        <p className="nav-section-label">{isClientView ? 'Client space' : 'Coach workspace'}</p>
        <nav className="primary-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              className="nav-link"
              to={item.to}
              end={isClientView || item.to === '/coach'}
            >
              <span className="nav-mark" aria-hidden="true">{item.mark}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <ViewSwitcher clients={store.clients} value={isClientView ? activeClient?.id : 'coach'} onChange={handleViewChange} />
          <button className="reset-link" onClick={() => setResetOpen(true)}>Reset demo data</button>
          <p className="local-note">Data stays on this device</p>
        </div>
      </aside>

      <div className="app-content">
        <header className="mobile-header">
          <Brand compact />
          <ViewSwitcher clients={store.clients} value={isClientView ? activeClient?.id : 'coach'} onChange={handleViewChange} />
        </header>
        {isClientView ? (
          <div className="simulation-banner" role="status">
            Simulated client view · You are previewing the app as {activeClient?.name ?? 'a client'}
            <button
              onClick={() => {
                actions.switchToCoach();
                navigate('/coach');
              }}
            >
              Return to coach
            </button>
          </div>
        ) : null}
        <StorageNotice status={storageStatus} error={error} onDismissError={actions.clearError} />
        <main id="main-content" className="main-content">{children}</main>
        <nav className="mobile-nav" aria-label="Mobile navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              className="mobile-nav-link"
              to={item.to}
              end={isClientView || item.to === '/coach'}
            >
              <span className="mobile-nav-mark" aria-hidden="true">{item.mark}</span>
              {item.label}
            </NavLink>
          ))}
          <button className="mobile-nav-link" onClick={() => setResetOpen(true)}>
            <span className="mobile-nav-mark" aria-hidden="true">R</span>
            Reset
          </button>
        </nav>
      </div>
      <ResetDialog open={resetOpen} onCancel={closeReset} onConfirm={confirmReset} />
    </div>
  );
}

function Brand({ compact = false }) {
  return (
    <div className={`brand ${compact ? 'brand-compact' : ''}`} aria-label="Momentum Coaching">
      <span className="brand-mark" aria-hidden="true">M</span>
      <span>Momentum</span>
    </div>
  );
}

function ViewSwitcher({ clients, value, onChange }) {
  return (
    <label className="view-switcher">
      <span>Viewing as</span>
      <select value={value ?? 'coach'} onChange={onChange}>
        <option value="coach">Coach</option>
        <optgroup label="Simulated client">
          {clients.map((client) => (
            <option key={client.id} value={client.id}>{client.name}</option>
          ))}
        </optgroup>
      </select>
    </label>
  );
}
