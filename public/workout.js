'use strict';

const STORAGE_KEY = 'ade-workouts';

const form = document.getElementById('workout-form');
const dateInput = document.getElementById('workout-date');
const exercisesContainer = document.getElementById('exercises-container');
const emptyState = document.getElementById('empty-state');
const addExerciseButton = document.getElementById('add-exercise');
const formError = document.getElementById('form-error');
const summarySection = document.getElementById('workout-summary');
const summaryContent = document.getElementById('summary-content');

let exerciseCounter = 0;

function todayIsoDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 10);
}

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function showError(message) {
  formError.textContent = message;
  formError.hidden = !message;
}

function updateEmptyState() {
  const hasExercises = exercisesContainer.children.length > 0;
  emptyState.hidden = hasExercises;
}

function createSetRow(exerciseId, setIndex, reps = '', weight = '') {
  const row = document.createElement('div');
  row.className = 'set-row';
  row.dataset.setIndex = String(setIndex);

  row.innerHTML = `
    <span class="set-label">Set ${setIndex + 1}</span>
    <div class="set-fields">
      <div class="field-group field-group-inline">
        <label for="reps-${exerciseId}-${setIndex}">Reps</label>
        <input
          id="reps-${exerciseId}-${setIndex}"
          class="set-reps"
          type="number"
          inputmode="numeric"
          min="1"
          step="1"
          placeholder="0"
          value="${reps}"
        >
      </div>
      <div class="field-group field-group-inline">
        <label for="weight-${exerciseId}-${setIndex}">Weight</label>
        <div class="weight-input">
          <input
            id="weight-${exerciseId}-${setIndex}"
            class="set-weight"
            type="number"
            inputmode="decimal"
            min="0"
            step="0.5"
            placeholder="0"
            value="${weight}"
          >
          <span class="weight-unit" aria-hidden="true">lbs</span>
        </div>
      </div>
    </div>
    <button type="button" class="btn btn-danger btn-icon remove-set" aria-label="Remove set ${setIndex + 1}">Remove</button>
  `;

  row.querySelector('.remove-set').addEventListener('click', () => {
    const card = row.closest('.exercise-card');
    if (card.querySelectorAll('.set-row').length <= 1) {
      return;
    }
    row.remove();
    renumberSets(card);
  });

  return row;
}

function renumberSets(card) {
  card.querySelectorAll('.set-row').forEach((row, index) => {
    row.dataset.setIndex = String(index);
    row.querySelector('.set-label').textContent = `Set ${index + 1}`;
    const removeButton = row.querySelector('.remove-set');
    removeButton.setAttribute('aria-label', `Remove set ${index + 1}`);
  });
}

function createExerciseCard(name = '', sets = [{ reps: '', weight: '' }]) {
  exerciseCounter += 1;
  const exerciseId = exerciseCounter;

  const card = document.createElement('article');
  card.className = 'exercise-card';
  card.dataset.exerciseId = String(exerciseId);

  card.innerHTML = `
    <div class="exercise-card-header">
      <div class="field-group">
        <label for="exercise-name-${exerciseId}">Exercise</label>
        <input
          id="exercise-name-${exerciseId}"
          class="exercise-name"
          type="text"
          placeholder="Bench press"
          value="${escapeAttr(name)}"
          required
        >
      </div>
      <button type="button" class="btn btn-danger remove-exercise">Remove exercise</button>
    </div>
    <div class="sets-container"></div>
    <button type="button" class="btn btn-secondary add-set">Add set</button>
  `;

  const setsContainer = card.querySelector('.sets-container');
  sets.forEach((set, index) => {
    setsContainer.appendChild(createSetRow(exerciseId, index, set.reps, set.weight));
  });

  card.querySelector('.add-set').addEventListener('click', () => {
    const nextIndex = setsContainer.children.length;
    setsContainer.appendChild(createSetRow(exerciseId, nextIndex));
  });

  card.querySelector('.remove-exercise').addEventListener('click', () => {
    card.remove();
    updateEmptyState();
  });

  return card;
}

function escapeAttr(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function collectFormData() {
  const exercises = [];

  exercisesContainer.querySelectorAll('.exercise-card').forEach((card) => {
    const name = card.querySelector('.exercise-name').value.trim();
    const sets = [];

    card.querySelectorAll('.set-row').forEach((row) => {
      const repsValue = row.querySelector('.set-reps').value.trim();
      const weightValue = row.querySelector('.set-weight').value.trim();
      sets.push({
        reps: repsValue === '' ? '' : Number.parseInt(repsValue, 10),
        weight: weightValue === '' ? '' : Number.parseFloat(weightValue),
      });
    });

    exercises.push({ name, sets });
  });

  return { exercises };
}

function validateWorkout(data) {
  if (data.exercises.length === 0) {
    return 'Add at least one exercise before saving.';
  }

  for (const exercise of data.exercises) {
    if (!exercise.name) {
      return 'Every exercise needs a name.';
    }

    const hasValidSet = exercise.sets.some(
      (set) => Number.isInteger(set.reps) && set.reps > 0,
    );
    if (!hasValidSet) {
      return `Add at least one set with reps greater than 0 for "${exercise.name}".`;
    }
  }

  return '';
}

function renderSummary(data) {
  if (!data.exercises.length) {
    summarySection.hidden = true;
    summaryContent.replaceChildren();
    return;
  }

  summarySection.hidden = false;
  summaryContent.replaceChildren();

  data.exercises.forEach((exercise) => {
    const item = document.createElement('article');
    item.className = 'summary-item';

    const title = document.createElement('h3');
    title.textContent = exercise.name;
    item.appendChild(title);

    const list = document.createElement('ul');
    list.className = 'summary-sets';

    exercise.sets.forEach((set, index) => {
      if (!Number.isInteger(set.reps) || set.reps <= 0) {
        return;
      }

      const entry = document.createElement('li');
      const weightText =
        typeof set.weight === 'number' && set.weight > 0 ? ` @ ${set.weight} lbs` : '';
      entry.textContent = `Set ${index + 1}: ${set.reps} reps${weightText}`;
      list.appendChild(entry);
    });

    item.appendChild(list);
    summaryContent.appendChild(item);
  });
}

function loadWorkoutForDate(date) {
  exercisesContainer.replaceChildren();
  showError('');

  const store = readStore();
  const workout = store[date];

  if (!workout || !Array.isArray(workout.exercises) || workout.exercises.length === 0) {
    updateEmptyState();
    summarySection.hidden = true;
    summaryContent.replaceChildren();
    return;
  }

  workout.exercises.forEach((exercise) => {
    const sets = Array.isArray(exercise.sets) && exercise.sets.length > 0
      ? exercise.sets.map((set) => ({
          reps: set.reps ?? '',
          weight: set.weight ?? '',
        }))
      : [{ reps: '', weight: '' }];
    exercisesContainer.appendChild(createExerciseCard(exercise.name || '', sets));
  });

  updateEmptyState();
  renderSummary(workout);
}

function saveWorkout() {
  showError('');

  const date = dateInput.value;
  if (!date) {
    showError('Choose a date before saving.');
    return;
  }

  const data = collectFormData();
  const validationError = validateWorkout(data);
  if (validationError) {
    showError(validationError);
    return;
  }

  try {
    const store = readStore();
    store[date] = data;
    writeStore(store);
    renderSummary(data);
  } catch {
    showError('Could not save workout. Storage may be unavailable in this browser.');
  }
}

addExerciseButton.addEventListener('click', () => {
  exercisesContainer.appendChild(createExerciseCard());
  updateEmptyState();
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  saveWorkout();
});

dateInput.addEventListener('change', () => {
  loadWorkoutForDate(dateInput.value);
});

dateInput.value = todayIsoDate();
loadWorkoutForDate(dateInput.value);
