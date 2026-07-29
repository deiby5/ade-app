import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { localDateString } from '../data/date';
import { selectActiveProgram, selectWeightSeries } from '../data/selectors';
import { useAppState } from '../state/AppState';

export function ClientDashboard() {
  const { clientId } = useParams();
  const { store, actions } = useAppState();
  const client = store.clients.find((item) => item.id === clientId);

  if (!client) {
    return <Navigate to="/coach" replace />;
  }

  const weightSeries = selectWeightSeries(store, client.id);
  const program = selectActiveProgram(store, client.id);
  const today = localDateString();
  const todayCheckIn = store.dailyCheckIns.find(
    (item) => item.clientId === client.id && item.date === today,
  );
  const todayNutrition = store.nutritionEntries.filter(
    (item) => item.clientId === client.id && item.date === today,
  );
  const change =
    client.startingWeight && client.currentWeight
      ? (client.currentWeight - client.startingWeight).toFixed(1)
      : null;

  return (
    <>
      <header className="page-header client-header">
        <div>
          <p className="eyebrow">Your coaching space</p>
          <h1>Welcome back, {client.name.split(' ')[0]}</h1>
          <p className="page-intro">Small, consistent actions build meaningful progress.</p>
        </div>
        <span className="status-pill"><span aria-hidden="true" /> On track</span>
      </header>

      <section className="client-stat-grid" aria-label="Progress snapshot">
        <article className="client-stat">
          <span>Starting weight</span>
          <strong>{client.startingWeight ? `${client.startingWeight} kg` : 'Not set'}</strong>
        </article>
        <article className="client-stat client-stat-featured">
          <span>Current weight</span>
          <strong>{client.currentWeight ? `${client.currentWeight} kg` : 'Not set'}</strong>
          {change ? <small>{Number(change) <= 0 ? '↓' : '↑'} {Math.abs(change)} kg overall</small> : null}
        </article>
        <article className="client-stat">
          <span>Progress entries</span>
          <strong>{weightSeries.length}</strong>
        </article>
      </section>

      <section className="content-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Next up</p>
              <h2>{program?.name ?? 'No workout assigned'}</h2>
            </div>
            {program ? <span className="muted-label">{program.days.length} training days</span> : null}
          </div>
          {program ? (
            <div className="workout-preview">
              <div className="workout-day">01</div>
              <div>
                <strong>{program.days[0].name}</strong>
                <p>{program.days[0].exercises.length} exercises · your plan is ready</p>
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <p>Your coach has not assigned a workout program yet.</p>
            </div>
          )}
        </article>

        <aside className="panel">
          <p className="eyebrow">Today’s focus</p>
          <h2>Keep your rhythm</h2>
          {client.habitIds.length ? (
            <ul className="habit-preview">
              {store.habitDefinitions
                .filter((habit) => client.habitIds.includes(habit.id))
                .map((habit) => <li key={habit.id}><span aria-hidden="true" /> {habit.label}</li>)}
            </ul>
          ) : (
            <div className="empty-state">
              <p>Your coach has not configured daily habits yet.</p>
            </div>
          )}
        </aside>
      </section>

      <section className="input-section">
        <CheckInForm
          client={client}
          habits={store.habitDefinitions.filter(
            (habit) => client.habitIds.includes(habit.id) && habit.active,
          )}
          existing={todayCheckIn}
          onSave={(input) => actions.saveCheckIn(client.id, input)}
        />
        <WorkoutLogger
          program={program}
          exercises={store.exercises}
          logs={store.workoutLogs.filter((item) => item.clientId === client.id)}
          onSave={(input) => actions.saveWorkout(client.id, input)}
        />
        <NutritionLogger
          targets={client.nutritionTargets}
          entries={todayNutrition}
          onSave={(input) => actions.addNutrition(client.id, input)}
        />
      </section>
    </>
  );
}

function CheckInForm({ client, habits, existing, onSave }) {
  const [saved, setSaved] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const habitResults = Object.fromEntries(
      habits.map((habit) => [habit.id, data.get(`habit-${habit.id}`) === 'on']),
    );
    const result = onSave({
      date: localDateString(),
      weight: data.get('weight'),
      energy: data.get('energy'),
      mood: data.get('mood'),
      notes: data.get('notes'),
      habitResults,
    });
    setSaved(Boolean(result));
  }

  return (
    <form className="panel form-panel" onSubmit={handleSubmit}>
      <div className="panel-heading">
        <div><p className="eyebrow">Daily check-in</p><h2>How are you today?</h2></div>
        <span className={`check-status ${existing ? 'check-status-complete' : ''}`}>
          {existing ? 'Completed' : 'Not complete'}
        </span>
      </div>
      <div className="form-grid">
        <label><span>Weight (kg)</span><input name="weight" type="number" min="1" step="0.1" defaultValue={existing?.weight ?? client.currentWeight ?? ''} /></label>
        <label><span>Energy (1–5)</span><input name="energy" type="number" min="1" max="5" required defaultValue={existing?.energy ?? 3} /></label>
        <label><span>Mood (1–5)</span><input name="mood" type="number" min="1" max="5" required defaultValue={existing?.mood ?? 3} /></label>
        <label className="form-span-2"><span>Notes</span><textarea name="notes" rows="3" defaultValue={existing?.notes ?? ''} placeholder="Anything your coach should know?" /></label>
      </div>
      {habits.length ? (
        <fieldset className="habit-fieldset">
          <legend>Today’s habits</legend>
          {habits.map((habit) => (
            <label className="checkbox-label" key={habit.id}>
              <input
                name={`habit-${habit.id}`}
                type="checkbox"
                defaultChecked={existing?.habitResults?.[habit.id] ?? false}
              />
              <span>{habit.label}</span>
            </label>
          ))}
        </fieldset>
      ) : null}
      <div className="form-actions">
        {saved ? <span className="save-confirmation" role="status">Check-in saved</span> : null}
        <button className="button button-primary" type="submit">
          {existing ? 'Update check-in' : 'Complete check-in'}
        </button>
      </div>
    </form>
  );
}

function WorkoutLogger({ program, exercises, logs, onSave }) {
  const [dayId, setDayId] = useState(program?.days[0]?.id ?? '');
  const [saved, setSaved] = useState(false);
  if (!program) {
    return (
      <article className="panel form-panel">
        <p className="eyebrow">Workout</p>
        <h2>No program assigned</h2>
        <p className="form-help">Ask your coach to assign a program before logging a workout.</p>
      </article>
    );
  }
  const day = program.days.find((item) => item.id === dayId) ?? program.days[0];
  const existingLog = logs.find(
    (log) => log.programDayId === day.id && log.date === localDateString(),
  );
  const completed = Boolean(existingLog);

  function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const result = onSave({
      date: localDateString(),
      programDayId: day.id,
      exerciseResults: day.exercises.map((prescription) => ({
        programExerciseId: prescription.id,
        exerciseId: prescription.exerciseId,
        sets: Array.from({ length: Number(prescription.sets) }, (_, index) => ({
          reps: data.get(`${prescription.id}-set-${index}-reps`),
          weight: data.get(`${prescription.id}-set-${index}-weight`),
          actualRir: data.get(`${prescription.id}-set-${index}-rir`),
        })),
      })),
    });
    setSaved(Boolean(result));
  }

  return (
    <form className="panel form-panel" onSubmit={handleSubmit}>
      <div className="panel-heading">
        <div><p className="eyebrow">Workout log</p><h2>{program.name}</h2></div>
        <span className={`check-status ${completed ? 'check-status-complete' : ''}`}>
          {completed ? 'Completed today' : 'Ready'}
        </span>
      </div>
      <label className="standalone-field">
        <span>Training day</span>
        <select value={day.id} onChange={(event) => { setDayId(event.target.value); setSaved(false); }}>
          {program.days.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <div className="exercise-log-list">
        {day.exercises.map((prescription) => {
          const exercise = exercises.find((item) => item.id === prescription.exerciseId);
          const previous = existingLog?.exerciseResults.find(
            (result) => result.programExerciseId === prescription.id,
          );
          return (
            <fieldset className="client-exercise-log" key={prescription.id}>
              <legend>{exercise?.name ?? 'Exercise'}</legend>
              <div className="prescription-summary">
                <strong>{prescription.sets} × {formatRepRange(prescription)}</strong>
                {prescription.tempo ? <span>Tempo {prescription.tempo}</span> : null}
                {prescription.targetRir !== null ? <span>RIR {prescription.targetRir}</span> : null}
                {prescription.restSeconds ? <span>Rest {prescription.restSeconds}s</span> : null}
              </div>
              {prescription.notes ? <p className="coach-note">Coach note: {prescription.notes}</p> : null}
              <div className="set-log-table">
                <div className="set-log-header" aria-hidden="true">
                  <span>Set</span><span>Target</span><span>Weight</span><span>Reps</span><span>RIR</span>
                </div>
                {Array.from({ length: Number(prescription.sets) }, (_, index) => (
                  <div className="set-log-row" key={index}>
                    <strong>{index + 1}</strong>
                    <span>{formatRepRange(prescription)}</span>
                    <label>
                      <span className="sr-only">{exercise?.name} set {index + 1} weight</span>
                      <input
                        name={`${prescription.id}-set-${index}-weight`}
                        type="number"
                        min="0"
                        step="0.5"
                        defaultValue={previous?.sets?.[index]?.weight ?? ''}
                        aria-label={`${exercise?.name} set ${index + 1} weight`}
                      />
                    </label>
                    <label>
                      <span className="sr-only">{exercise?.name} set {index + 1} reps</span>
                      <input
                        name={`${prescription.id}-set-${index}-reps`}
                        type="number"
                        min="0"
                        defaultValue={previous?.sets?.[index]?.reps ?? ''}
                        aria-label={`${exercise?.name} set ${index + 1} reps`}
                      />
                    </label>
                    <label>
                      <span className="sr-only">{exercise?.name} set {index + 1} actual RIR</span>
                      <input
                        name={`${prescription.id}-set-${index}-rir`}
                        type="number"
                        min="0"
                        max="5"
                        defaultValue={previous?.sets?.[index]?.actualRir ?? ''}
                        aria-label={`${exercise?.name} set ${index + 1} actual RIR`}
                      />
                    </label>
                  </div>
                ))}
              </div>
            </fieldset>
          );
        })}
      </div>
      <div className="form-actions">
        {saved ? <span className="save-confirmation" role="status">Workout saved</span> : null}
        <button className="button button-primary" type="submit">Mark workout complete</button>
      </div>
    </form>
  );
}

function formatRepRange(prescription) {
  return prescription.repsMin === prescription.repsMax
    ? String(prescription.repsMin)
    : `${prescription.repsMin}–${prescription.repsMax}`;
}

function NutritionLogger({ targets, entries, onSave }) {
  const [saved, setSaved] = useState(false);
  const totals = entries.reduce(
    (sum, entry) => ({
      calories: sum.calories + entry.calories,
      protein: sum.protein + entry.protein,
      carbs: sum.carbs + entry.carbs,
      fat: sum.fat + entry.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );

  function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const result = onSave(Object.fromEntries(data));
    if (result) {
      event.currentTarget.reset();
      setSaved(true);
    }
  }

  return (
    <form className="panel form-panel" onSubmit={handleSubmit}>
      <div className="panel-heading">
        <div><p className="eyebrow">Nutrition</p><h2>Log food</h2></div>
        <span className="muted-label">{totals.calories}{targets ? ` / ${targets.calories}` : ''} kcal</span>
      </div>
      <div className="macro-summary" aria-label="Today's nutrition totals">
        <span><strong>{totals.protein}g</strong> protein</span>
        <span><strong>{totals.carbs}g</strong> carbs</span>
        <span><strong>{totals.fat}g</strong> fat</span>
      </div>
      <div className="form-grid nutrition-grid">
        <label className="form-span-2"><span>Food</span><input name="foodName" required placeholder="Chicken and rice" /></label>
        <label><span>Calories</span><input name="calories" type="number" min="0" required /></label>
        <label><span>Protein (g)</span><input name="protein" type="number" min="0" defaultValue="0" /></label>
        <label><span>Carbs (g)</span><input name="carbs" type="number" min="0" defaultValue="0" /></label>
        <label><span>Fat (g)</span><input name="fat" type="number" min="0" defaultValue="0" /></label>
      </div>
      {entries.length ? (
        <ul className="entry-list">
          {entries.map((entry) => <li key={entry.id}><strong>{entry.foodName}</strong><span>{entry.calories} kcal</span></li>)}
        </ul>
      ) : null}
      <div className="form-actions">
        {saved ? <span className="save-confirmation" role="status">Food added</span> : null}
        <button className="button button-primary" type="submit">Add food</button>
      </div>
    </form>
  );
}
