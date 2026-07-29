import { useState } from 'react';
import { Link } from 'react-router-dom';
import { localDateString } from '../data/date';
import { selectClientSummary } from '../data/selectors';
import { useAppState } from '../state/AppState';

export function CoachDashboard() {
  const { store, actions } = useAppState();
  const [addingClient, setAddingClient] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState(store.clients[0]?.id ?? null);
  const summary = selectClientSummary(store);
  const today = localDateString();
  const latestCheckIn = [...store.dailyCheckIns]
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const latestClient = store.clients.find((client) => client.id === latestCheckIn?.clientId);

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Friday overview</p>
          <h1>Good morning, Alex</h1>
          <p className="page-intro">A clear view of who is moving forward and who needs support.</p>
        </div>
        <button className="button button-primary" onClick={() => setAddingClient((open) => !open)}>
          {addingClient ? 'Close form' : 'Add client'}
        </button>
      </header>

      {addingClient ? (
        <AddClientForm
          onCancel={() => setAddingClient(false)}
          onSave={(input) => {
            const result = actions.createClient(input);
            if (result?.client) {
              setSelectedClientId(result.client.id);
              setAddingClient(false);
            }
          }}
        />
      ) : null}

      <section className="stat-grid" aria-label="Client overview">
        <StatCard label="Active clients" value={summary.total} detail={`${summary.newClients} joined recently`} tone="green" />
        <StatCard label="Checked in today" value={summary.checkedIn} detail={`${summary.awaitingCheckIn} still to check in`} tone="violet" />
        <StatCard label="Active programs" value={store.programAssignments.filter((item) => item.active).length} detail="Across all clients" tone="orange" />
      </section>

      <section className="content-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Today</p>
              <h2>Client pulse</h2>
            </div>
            <span className="muted-label">{summary.checkedIn} of {summary.total} complete</span>
          </div>
          <div className="progress-track" aria-label={`${summary.checkedIn} of ${summary.total} clients checked in`}>
            <span style={{ width: `${summary.total ? (summary.checkedIn / summary.total) * 100 : 0}%` }} />
          </div>
          <ul className="client-preview-list">
            {store.clients.map((client) => {
              const checkIn = store.dailyCheckIns.find(
                (item) => item.clientId === client.id && item.date === today,
              );
              return (
                <li key={client.id} className={client.id === selectedClientId ? 'selected-row' : ''}>
                  <Avatar name={client.name} />
                  <button
                    className="client-row-button client-preview-main"
                    onClick={() => setSelectedClientId(client.id)}
                  >
                    <strong>{client.name}</strong>
                    <small>{client.goals[0] ?? 'Goals ready to configure'}</small>
                  </button>
                  <span className={`check-status ${checkIn ? 'check-status-complete' : ''}`}>
                    {checkIn ? 'Checked in' : 'Awaiting'}
                  </span>
                </li>
              );
            })}
          </ul>
        </article>

        <aside className="panel spotlight">
          <p className="eyebrow">Latest check-in</p>
          {latestCheckIn ? (
            <>
              <Avatar name={latestClient?.name ?? 'Client'} large />
              <h2>{latestClient?.name}</h2>
              <p className="spotlight-meta">{latestCheckIn.date} · Energy {latestCheckIn.energy}/5</p>
              <blockquote>“{latestCheckIn.notes}”</blockquote>
              <Link
                className="text-link"
                onClick={() => actions.switchToClient(latestClient.id)}
                to={`/client/${latestClient.id}`}
              >
                Preview client dashboard <span aria-hidden="true">→</span>
              </Link>
            </>
          ) : (
            <div className="empty-state">
              <h2>No check-ins yet</h2>
              <p>Completed client check-ins will appear here.</p>
            </div>
          )}
        </aside>
      </section>

      {selectedClientId ? (
        <ClientSetup
          key={selectedClientId}
          client={store.clients.find((client) => client.id === selectedClientId)}
          programs={store.programs}
          habits={store.habitDefinitions.filter((habit) => habit.clientId === selectedClientId)}
          activeAssignment={store.programAssignments.find(
            (assignment) => assignment.clientId === selectedClientId && assignment.active,
          )}
          onSave={(input) => actions.saveClientSetup(selectedClientId, input)}
          onPreview={() => actions.switchToClient(selectedClientId)}
        />
      ) : null}
    </>
  );
}

function AddClientForm({ onCancel, onSave }) {
  function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSave({
      name: data.get('name'),
      email: data.get('email'),
      joinedAt: localDateString(),
      startingWeight: data.get('startingWeight') ? Number(data.get('startingWeight')) : null,
      goals: data.get('goal') ? [data.get('goal')] : [],
    });
  }

  return (
    <form className="panel form-panel" onSubmit={handleSubmit}>
      <div className="panel-heading">
        <div><p className="eyebrow">Onboarding</p><h2>Add a test client</h2></div>
        <span className="muted-label">Stored on this device</span>
      </div>
      <div className="form-grid">
        <label><span>Name</span><input name="name" required placeholder="Jordan Taylor" /></label>
        <label><span>Email</span><input name="email" type="email" required placeholder="jordan@example.test" /></label>
        <label><span>Starting weight (kg)</span><input name="startingWeight" type="number" min="1" step="0.1" /></label>
        <label><span>Primary goal</span><input name="goal" placeholder="Build consistency" /></label>
      </div>
      <div className="form-actions">
        <button className="button button-secondary" type="button" onClick={onCancel}>Cancel</button>
        <button className="button button-primary" type="submit">Create client</button>
      </div>
    </form>
  );
}

function ClientSetup({ client, programs, habits, activeAssignment, onSave, onPreview }) {
  const [saved, setSaved] = useState(false);
  if (!client) return null;

  function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const result = onSave({
      goals: data.get('goals').split(','),
      habits: data.get('habits').split('\n'),
      programId: data.get('programId'),
      startsOn: data.get('startsOn'),
      nutritionTargets: {
        calories: data.get('calories'),
        protein: data.get('protein'),
        carbs: data.get('carbs'),
        fat: data.get('fat'),
      },
    });
    setSaved(Boolean(result));
  }

  return (
    <form className="panel form-panel section-gap" onSubmit={handleSubmit}>
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Client setup</p>
          <h2>{client.name}</h2>
        </div>
        <Link
          className="button button-secondary"
          to={`/client/${client.id}`}
          onClick={onPreview}
        >
          Preview as client
        </Link>
      </div>
      <div className="form-grid">
        <label className="form-span-2">
          <span>Goals <small>comma separated</small></span>
          <input name="goals" defaultValue={client.goals.join(', ')} />
        </label>
        <label className="form-span-2">
          <span>Daily habits <small>one per line</small></span>
          <textarea name="habits" rows="3" defaultValue={habits.map((habit) => habit.label).join('\n')} />
        </label>
        <label>
          <span>Workout program</span>
          <select name="programId" defaultValue={activeAssignment?.programId ?? ''}>
            <option value="">No program assigned</option>
            {programs
              .filter((program) => !program.archivedAt)
              .map((program) => <option key={program.id} value={program.id}>{program.name}</option>)}
          </select>
        </label>
        <label>
          <span>Program starts</span>
          <input name="startsOn" type="date" defaultValue={activeAssignment?.startsOn ?? localDateString()} />
        </label>
        <label><span>Calories</span><input name="calories" type="number" min="0" defaultValue={client.nutritionTargets?.calories ?? ''} /></label>
        <label><span>Protein (g)</span><input name="protein" type="number" min="0" defaultValue={client.nutritionTargets?.protein ?? ''} /></label>
        <label><span>Carbs (g)</span><input name="carbs" type="number" min="0" defaultValue={client.nutritionTargets?.carbs ?? ''} /></label>
        <label><span>Fat (g)</span><input name="fat" type="number" min="0" defaultValue={client.nutritionTargets?.fat ?? ''} /></label>
      </div>
      <div className="form-actions">
        {saved ? <span className="save-confirmation" role="status">Saved</span> : null}
        <button className="button button-primary" type="submit">Save coaching setup</button>
      </div>
    </form>
  );
}

function StatCard({ label, value, detail, tone }) {
  return (
    <article className={`stat-card stat-${tone}`}>
      <div className="stat-icon" aria-hidden="true">{label.slice(0, 1)}</div>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
    </article>
  );
}

function Avatar({ name, large = false }) {
  const initials = name.split(' ').map((part) => part[0]).slice(0, 2).join('');
  return <span className={`avatar ${large ? 'avatar-large' : ''}`} aria-hidden="true">{initials}</span>;
}
