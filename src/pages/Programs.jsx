import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { localDateString } from '../data/date';
import { selectProgramSummaries } from '../data/selectors';
import { useAppState } from '../state/AppState';

function draftId(prefix) {
  return `${prefix}_${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
}

export function ProgramsPage() {
  const { store, actions } = useAppState();
  const programs = selectProgramSummaries(store);

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Programming</p>
          <h1>Workout programs</h1>
          <p className="page-intro">Build reusable plans and assign a clear prescription to each client.</p>
        </div>
        <Link className="button button-primary" to="/coach/programs/new">Create program</Link>
      </header>

      {programs.length ? (
        <section className="program-grid" aria-label="Saved workout programs">
          {programs.map((program) => (
            <article className="panel program-card" key={program.id}>
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Workout program</p>
                  <h2>{program.name}</h2>
                </div>
                <span className="muted-label">{program.dayCount} {program.dayCount === 1 ? 'day' : 'days'}</span>
              </div>
              <p className="program-description">{program.description || 'No program description yet.'}</p>
              <div className="program-metrics">
                <span><strong>{program.clientCount}</strong> active clients</span>
                <span><strong>{program.days.reduce((sum, day) => sum + day.exercises.length, 0)}</strong> exercises</span>
              </div>
              <form
                className="assignment-row"
                onSubmit={(event) => {
                  event.preventDefault();
                  const data = new FormData(event.currentTarget);
                  actions.assignProgram(program.id, data.get('clientId'), data.get('startsOn'));
                }}
              >
                <label>
                  <span>Assign to</span>
                  <select name="clientId" aria-label={`Assign ${program.name} to client`} required defaultValue="">
                    <option value="" disabled>Select client</option>
                    {store.clients.map((client) => (
                      <option value={client.id} key={client.id}>{client.name}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Starts</span>
                  <input name="startsOn" type="date" defaultValue={localDateString()} />
                </label>
                <button className="button button-primary button-compact" type="submit">Assign</button>
              </form>
              <div className="card-actions">
                <Link className="button button-secondary button-compact" to={`/coach/programs/${program.id}/edit`}>
                  Edit
                </Link>
                <button
                  className="button button-secondary button-compact"
                  type="button"
                  onClick={() => actions.duplicateProgram(program.id)}
                >
                  Duplicate
                </button>
                <button
                  className="button button-danger button-compact"
                  type="button"
                  onClick={() => {
                    if (globalThis.confirm(`Archive "${program.name}"? Existing workout logs will be preserved.`)) {
                      actions.archiveProgram(program.id);
                    }
                  }}
                >
                  Archive
                </button>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section className="panel empty-state">
          <h2>No workout programs yet</h2>
          <p>Create a program to start assigning structured workouts.</p>
          <Link className="button button-primary" to="/coach/programs/new">Create your first program</Link>
        </section>
      )}
    </>
  );
}

export function ProgramBuilderPage() {
  const { programId } = useParams();
  const { store } = useAppState();
  const program = programId ? store.programs.find((item) => item.id === programId && !item.archivedAt) : null;

  if (programId && !program) return <Navigate to="/coach/programs" replace />;
  return <ProgramBuilder key={program?.id ?? 'new'} program={program} />;
}

function ProgramBuilder({ program }) {
  const { store, actions } = useAppState();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(false);
  const [draft, setDraft] = useState(() => {
    const savedDays = program?.days?.length
      ? program.days.map((day) => ({
          ...day,
          exercises: day.exercises.map((item) => ({ ...item })),
        }))
      : [{ id: draftId('day'), name: 'Day 1', exercises: [] }];
    return {
      name: program?.name ?? '',
      description: program?.description ?? '',
      days: savedDays,
    };
  });
  const [selectedDayId, setSelectedDayId] = useState(draft.days[0].id);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [muscle, setMuscle] = useState('');
  const [customOpen, setCustomOpen] = useState(false);

  const categories = useMemo(
    () => [...new Set(store.exercises.map((exercise) => exercise.category))].sort(),
    [store.exercises],
  );
  const muscles = useMemo(
    () => [...new Set(store.exercises.flatMap((exercise) => exercise.muscleGroups))].sort(),
    [store.exercises],
  );
  const filteredExercises = store.exercises.filter((exercise) => {
    const query = search.trim().toLowerCase();
    return (
      (!query || exercise.name.toLowerCase().includes(query)) &&
      (!category || exercise.category === category) &&
      (!muscle || exercise.muscleGroups.includes(muscle))
    );
  });

  function updateDay(dayId, updater) {
    setSaved(false);
    setDraft((current) => ({
      ...current,
      days: current.days.map((day) => (day.id === dayId ? updater(day) : day)),
    }));
  }

  function addExercise(exerciseId) {
    updateDay(selectedDayId, (day) => ({
      ...day,
      exercises: [
        ...day.exercises,
        {
          id: draftId('prescription'),
          exerciseId,
          order: day.exercises.length,
          sets: 3,
          repsMin: 8,
          repsMax: 10,
          tempo: '',
          targetRir: 2,
          restSeconds: 90,
          notes: '',
        },
      ],
    }));
  }

  function moveExercise(dayId, index, direction) {
    updateDay(dayId, (day) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= day.exercises.length) return day;
      const exercises = [...day.exercises];
      [exercises[index], exercises[nextIndex]] = [exercises[nextIndex], exercises[index]];
      return { ...day, exercises: exercises.map((item, order) => ({ ...item, order })) };
    });
  }

  function saveProgram() {
    const result = program
      ? actions.updateProgram(program.id, draft)
      : actions.createProgram(draft);
    if (result?.program) {
      setSaved(true);
      if (!program) navigate(`/coach/programs/${result.program.id}/edit`, { replace: true });
    }
  }

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">{program ? 'Edit program' : 'New program'}</p>
          <h1>{program ? program.name : 'Build a workout program'}</h1>
          <p className="page-intro">Prescribe the details a client needs before they begin logging.</p>
        </div>
        <Link className="button button-secondary" to="/coach/programs">Back to programs</Link>
      </header>

      <div className="builder-layout">
        <div className="builder-main">
          <section className="panel form-panel">
            <div className="form-grid">
              <label>
                <span>Program name</span>
                <input
                  required
                  value={draft.name}
                  onChange={(event) => { setSaved(false); setDraft({ ...draft, name: event.target.value }); }}
                  placeholder="Strength Foundations"
                />
              </label>
              <label className="form-span-2">
                <span>Description</span>
                <textarea
                  rows="2"
                  value={draft.description}
                  onChange={(event) => { setSaved(false); setDraft({ ...draft, description: event.target.value }); }}
                  placeholder="Who this program is for and what it develops"
                />
              </label>
            </div>
          </section>

          {draft.days.map((day, dayIndex) => (
            <section className="panel workout-day-editor" key={day.id}>
              <div className="day-editor-heading">
                <label>
                  <span>Training day {dayIndex + 1}</span>
                  <input
                    value={day.name}
                    onChange={(event) => updateDay(day.id, (current) => ({ ...current, name: event.target.value }))}
                    aria-label={`Training day ${dayIndex + 1} name`}
                  />
                </label>
                <div className="card-actions">
                  <button
                    className="button button-secondary button-compact"
                    type="button"
                    onClick={() => setSelectedDayId(day.id)}
                  >
                    Add exercise
                  </button>
                  {draft.days.length > 1 ? (
                    <button
                      className="button button-danger button-compact"
                      type="button"
                      onClick={() => {
                        setDraft((current) => ({ ...current, days: current.days.filter((item) => item.id !== day.id) }));
                        if (selectedDayId === day.id) setSelectedDayId(draft.days.find((item) => item.id !== day.id)?.id);
                      }}
                    >
                      Remove day
                    </button>
                  ) : null}
                </div>
              </div>

              {day.exercises.length ? (
                <div className="prescription-list">
                  {day.exercises.map((prescription, index) => {
                    const exercise = store.exercises.find((item) => item.id === prescription.exerciseId);
                    return (
                      <article className="prescription-editor" key={prescription.id}>
                        <div className="prescription-heading">
                          <div>
                            <strong>{exercise?.name ?? 'Unknown exercise'}</strong>
                            <small>{exercise?.category} · {exercise?.muscleGroups.join(', ')}</small>
                          </div>
                          <div className="icon-actions">
                            <button type="button" onClick={() => moveExercise(day.id, index, -1)} disabled={index === 0} aria-label={`Move ${exercise?.name} up`}>↑</button>
                            <button type="button" onClick={() => moveExercise(day.id, index, 1)} disabled={index === day.exercises.length - 1} aria-label={`Move ${exercise?.name} down`}>↓</button>
                            <button
                              type="button"
                              onClick={() => updateDay(day.id, (current) => ({
                                ...current,
                                exercises: current.exercises.filter((item) => item.id !== prescription.id),
                              }))}
                              aria-label={`Remove ${exercise?.name}`}
                            >
                              ×
                            </button>
                          </div>
                        </div>
                        <div className="prescription-fields">
                          <label><span>Sets</span><input type="number" min="1" max="20" value={prescription.sets} onChange={(event) => updatePrescription(updateDay, day.id, prescription.id, 'sets', event.target.value)} /></label>
                          <label><span>Reps from</span><input type="number" min="1" value={prescription.repsMin} onChange={(event) => updatePrescription(updateDay, day.id, prescription.id, 'repsMin', event.target.value)} /></label>
                          <label><span>Reps to</span><input type="number" min="1" value={prescription.repsMax} onChange={(event) => updatePrescription(updateDay, day.id, prescription.id, 'repsMax', event.target.value)} /></label>
                          <label><span>Tempo</span><input value={prescription.tempo} onChange={(event) => updatePrescription(updateDay, day.id, prescription.id, 'tempo', event.target.value)} placeholder="3-1-1-0" pattern="[0-9Xx]-[0-9Xx]-[0-9Xx]-[0-9Xx]" /></label>
                          <label><span>RIR</span><input type="number" min="0" max="5" value={prescription.targetRir ?? ''} onChange={(event) => updatePrescription(updateDay, day.id, prescription.id, 'targetRir', event.target.value)} /></label>
                          <label><span>Rest (sec)</span><input type="number" min="0" max="3600" value={prescription.restSeconds} onChange={(event) => updatePrescription(updateDay, day.id, prescription.id, 'restSeconds', event.target.value)} /></label>
                          <label className="prescription-notes"><span>Coach notes</span><input value={prescription.notes} onChange={(event) => updatePrescription(updateDay, day.id, prescription.id, 'notes', event.target.value)} placeholder="Technique cue or progression note" /></label>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="empty-state compact-empty">
                  <p>No exercises yet. Choose “Add exercise” to build this day.</p>
                </div>
              )}
            </section>
          ))}

          <button
            className="button button-secondary"
            type="button"
            onClick={() => {
              const day = { id: draftId('day'), name: `Day ${draft.days.length + 1}`, exercises: [] };
              setDraft((current) => ({ ...current, days: [...current.days, day] }));
              setSelectedDayId(day.id);
              setSaved(false);
            }}
          >
            Add training day
          </button>

          <div className="sticky-save">
            {saved ? <span className="save-confirmation" role="status">Program saved</span> : null}
            <button className="button button-primary" type="button" onClick={saveProgram}>
              {program ? 'Save program' : 'Create program'}
            </button>
          </div>
        </div>

        <aside className="panel exercise-picker">
          <div className="panel-heading">
            <div><p className="eyebrow">Exercise library</p><h2>Add to workout</h2></div>
            <button className="text-button" type="button" onClick={() => setCustomOpen((open) => !open)}>
              {customOpen ? 'Close' : 'Custom exercise'}
            </button>
          </div>
          <label className="standalone-field">
            <span>Add to</span>
            <select value={selectedDayId} onChange={(event) => setSelectedDayId(event.target.value)}>
              {draft.days.map((day) => <option value={day.id} key={day.id}>{day.name}</option>)}
            </select>
          </label>
          {customOpen ? (
            <CustomExerciseForm
              onSave={(input) => {
                const result = actions.createExercise(input);
                if (result?.exercise) {
                  addExercise(result.exercise.id);
                  setCustomOpen(false);
                }
              }}
            />
          ) : null}
          <div className="exercise-filters">
            <label><span>Search</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Exercise name" /></label>
            <label><span>Category</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label><span>Muscle</span><select value={muscle} onChange={(event) => setMuscle(event.target.value)}><option value="">All</option>{muscles.map((item) => <option key={item}>{item}</option>)}</select></label>
          </div>
          <div className="exercise-picker-results">
            {filteredExercises.map((exercise) => (
              <article className="exercise-picker-item" key={exercise.id}>
                <div><strong>{exercise.name}</strong><small>{exercise.category} · {exercise.muscleGroups.join(', ')}</small></div>
                <button className="button button-secondary button-compact" type="button" onClick={() => addExercise(exercise.id)}>Add</button>
                <details>
                  <summary>Details and demo</summary>
                  <p>{exercise.instructions || 'No instructions provided.'}</p>
                  {exercise.demoUrl ? <a href={exercise.demoUrl} target="_blank" rel="noreferrer">Open demo video</a> : <span>No demo video</span>}
                </details>
              </article>
            ))}
            {!filteredExercises.length ? <p className="form-help">No exercises match these filters.</p> : null}
          </div>
        </aside>
      </div>
    </>
  );
}

function updatePrescription(updateDay, dayId, prescriptionId, field, value) {
  updateDay(dayId, (day) => ({
    ...day,
    exercises: day.exercises.map((item) =>
      item.id === prescriptionId ? { ...item, [field]: value } : item,
    ),
  }));
}

function CustomExerciseForm({ onSave }) {
  return (
    <form
      className="custom-exercise-form"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        onSave(Object.fromEntries(data));
      }}
    >
      <label><span>Name</span><input name="name" required /></label>
      <label><span>Category</span><select name="category"><option>Strength</option><option>Warm-up</option><option>Cardio</option><option>Cool-down</option></select></label>
      <label><span>Muscle groups</span><input name="muscleGroups" placeholder="Back, Biceps" /></label>
      <label><span>Instructions</span><textarea name="instructions" rows="2" /></label>
      <label><span>Demo URL</span><input name="demoUrl" type="url" placeholder="https://…" /></label>
      <button className="button button-primary button-compact" type="submit">Create and add</button>
    </form>
  );
}
