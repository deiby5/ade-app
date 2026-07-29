import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { CoachDashboard } from './pages/CoachDashboard';
import { ClientDashboard } from './pages/ClientDashboard';
import { ProgramBuilderPage, ProgramsPage } from './pages/Programs';
import { AppStateProvider, useAppState } from './state/AppState';

export function App({ repository }) {
  return (
    <BrowserRouter>
      <AppStateProvider repository={repository}>
        <AppRoutes />
      </AppStateProvider>
    </BrowserRouter>
  );
}

function AppRoutes() {
  const { store } = useAppState();
  const defaultClientId = store.activeSession.clientId ?? store.clients[0]?.id;
  const home =
    store.activeSession.role === 'client' && defaultClientId
      ? `/client/${defaultClientId}`
      : '/coach';

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Navigate to={home} replace />} />
        <Route path="/coach" element={<CoachDashboard />} />
        <Route path="/coach/programs" element={<ProgramsPage />} />
        <Route path="/coach/programs/new" element={<ProgramBuilderPage />} />
        <Route path="/coach/programs/:programId/edit" element={<ProgramBuilderPage />} />
        <Route path="/client/:clientId" element={<ClientDashboard />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppShell>
  );
}

function NotFound() {
  return (
    <section className="panel route-error">
      <p className="eyebrow">404</p>
      <h1>That page isn’t part of this demo</h1>
      <p>Return to the dashboard to keep exploring the coaching workspace.</p>
      <a className="button button-primary" href="/">Go to dashboard</a>
    </section>
  );
}
