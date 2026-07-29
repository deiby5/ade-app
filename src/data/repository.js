import { CURRENT_SCHEMA_VERSION, STORAGE_KEY } from './constants';
import { localDateString } from './date';
import { createId } from './ids';
import { migrateStore } from './migrations';
import { createSeedStore } from './seed';
import { createBrowserStorage, createMemoryStorage } from './storage';
import { validateStore } from './validation';

function status(kind = 'ready', message = '') {
  return { kind, message };
}

function numberInRange(value, { min = 0, max = Number.MAX_SAFE_INTEGER, fallback = 0 } = {}) {
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? number : fallback;
}

export function createRepository({
  storage,
  now = () => new Date(),
  seedFactory = createSeedStore,
} = {}) {
  let adapter = storage;
  let memoryStore = null;
  let storageStatus = status();

  if (!adapter) {
    try {
      adapter = createBrowserStorage();
    } catch {
      adapter = createMemoryStorage();
      storageStatus = status(
        'unavailable',
        'Browser storage is unavailable. Changes will last only until this tab is closed.',
      );
    }
  }

  function persist(store) {
    const next = {
      ...store,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      lastUpdatedAt: now().toISOString(),
    };
    memoryStore = next;

    try {
      adapter.setItem(STORAGE_KEY, JSON.stringify(next));
      if (storageStatus.kind === 'write-error') {
        storageStatus = status();
      }
    } catch {
      storageStatus = status(
        'write-error',
        'Your latest change could not be saved. Browser storage may be full or blocked.',
      );
    }

    return structuredClone(next);
  }

  function load() {
    if (memoryStore) {
      return { store: structuredClone(memoryStore), storageStatus };
    }

    let raw;
    try {
      raw = adapter.getItem(STORAGE_KEY);
    } catch {
      adapter = createMemoryStorage();
      storageStatus = status(
        'unavailable',
        'Browser storage is unavailable. Changes will last only until this tab is closed.',
      );
      const seeded = persist(seedFactory(now()));
      return { store: seeded, storageStatus };
    }

    if (raw === null) {
      const seeded = persist(seedFactory(now()));
      return { store: seeded, storageStatus };
    }

    try {
      const parsed = JSON.parse(raw);
      const { store, migrated } = migrateStore(parsed);
      validateStore(store);
      const loaded = migrated ? persist(store) : structuredClone(store);
      memoryStore = loaded;
      return {
        store: loaded,
        storageStatus: migrated
          ? status('migrated', 'Your saved demo data was upgraded to the latest format.')
          : storageStatus,
      };
    } catch {
      const recoveryStatus = status(
        'recovered',
        'Damaged demo data was detected and replaced with a fresh workspace.',
      );
      storageStatus = recoveryStatus;
      const seeded = persist(seedFactory(now()));
      if (storageStatus.kind !== 'write-error') storageStatus = recoveryStatus;
      return { store: seeded, storageStatus };
    }
  }

  function getStore() {
    return load().store;
  }

  function saveStore(store) {
    validateStore(store);
    return { store: persist(store), storageStatus };
  }

  function updateSession(activeSession) {
    const store = getStore();
    if (activeSession.role === 'client') {
      const clientExists = store.clients.some((client) => client.id === activeSession.clientId);
      if (!clientExists) {
        throw new Error('Choose an existing client before switching views.');
      }
    }
    return saveStore({ ...store, activeSession });
  }

  function listClients() {
    return getStore().clients;
  }

  function getClient(clientId) {
    return getStore().clients.find((client) => client.id === clientId) ?? null;
  }

  function createClient(input) {
    const name = input.name?.trim();
    const email = input.email?.trim();
    if (!name || !email) {
      throw new Error('Name and email are required.');
    }
    const store = getStore();
    const client = {
      id: createId('client'),
      name,
      email,
      status: 'active',
      joinedAt: input.joinedAt,
      startingWeight: input.startingWeight ?? null,
      currentWeight: input.currentWeight ?? input.startingWeight ?? null,
      goals: input.goals ?? [],
      profile: input.profile ?? {},
      nutritionTargets: null,
      habitIds: [],
      supplementListId: null,
    };
    return { client, ...saveStore({ ...store, clients: [...store.clients, client] }) };
  }

  function updateClient(clientId, changes) {
    const store = getStore();
    if (!store.clients.some((client) => client.id === clientId)) {
      throw new Error('Client not found.');
    }
    const clients = store.clients.map((client) =>
      client.id === clientId ? { ...client, ...changes, id: client.id } : client,
    );
    return saveStore({ ...store, clients });
  }

  function deleteClient(clientId) {
    const store = getStore();
    const clients = store.clients.filter((client) => client.id !== clientId);
    const programAssignments = store.programAssignments.map((assignment) =>
      assignment.clientId === clientId ? { ...assignment, active: false } : assignment,
    );
    const activeSession =
      store.activeSession.clientId === clientId
        ? { role: 'coach', clientId: clients[0]?.id ?? null }
        : store.activeSession;
    return saveStore({ ...store, clients, programAssignments, activeSession });
  }

  function createExercise(input) {
    const store = getStore();
    const name = input.name?.trim();
    if (!name) throw new Error('Exercise name is required.');
    const exercise = {
      id: createId('exercise'),
      name,
      category: input.category?.trim() || 'Strength',
      muscleGroups: Array.isArray(input.muscleGroups)
        ? input.muscleGroups.map((item) => item.trim()).filter(Boolean)
        : String(input.muscleGroups ?? '').split(',').map((item) => item.trim()).filter(Boolean),
      instructions: input.instructions?.trim() ?? '',
      demoUrl: input.demoUrl?.trim() ?? '',
      isCustom: true,
    };
    return { exercise, ...saveStore({ ...store, exercises: [...store.exercises, exercise] }) };
  }

  function updateExercise(exerciseId, changes) {
    const store = getStore();
    const current = store.exercises.find((exercise) => exercise.id === exerciseId);
    if (!current) throw new Error('Exercise not found.');
    const name = changes.name === undefined ? current.name : changes.name?.trim();
    if (!name) throw new Error('Exercise name is required.');
    const exercises = store.exercises.map((exercise) =>
      exercise.id === exerciseId
        ? {
            ...exercise,
            ...changes,
            id: exercise.id,
            name,
            muscleGroups: Array.isArray(changes.muscleGroups)
              ? changes.muscleGroups.map((item) => item.trim()).filter(Boolean)
              : exercise.muscleGroups,
          }
        : exercise,
    );
    return saveStore({ ...store, exercises });
  }

  function normalizeProgram(store, input, existing = null) {
    const name = input.name?.trim();
    if (!name) throw new Error('Program name is required.');
    if (!Array.isArray(input.days) || input.days.length === 0) {
      throw new Error('Add at least one training day.');
    }

    const knownExerciseIds = new Set(store.exercises.map((exercise) => exercise.id));
    const days = input.days.map((day, dayIndex) => {
      const exercises = (day.exercises ?? []).map((item, exerciseIndex) => {
        if (!knownExerciseIds.has(item.exerciseId)) {
          throw new Error('Choose an exercise from the exercise library.');
        }
        const sets = numberInRange(item.sets, { min: 1, max: 20, fallback: 0 });
        const repsMin = numberInRange(item.repsMin, { min: 1, max: 999, fallback: 0 });
        const repsMax = numberInRange(item.repsMax, { min: 1, max: 999, fallback: 0 });
        const tempo = item.tempo?.trim().toUpperCase() ?? '';
        const targetRir =
          item.targetRir === '' || item.targetRir === null || item.targetRir === undefined
            ? null
            : numberInRange(item.targetRir, { min: 0, max: 5, fallback: -1 });
        if (!sets || !repsMin || !repsMax || repsMax < repsMin) {
          throw new Error('Each exercise needs valid sets and a valid rep range.');
        }
        if (tempo && !/^[0-9X]-[0-9X]-[0-9X]-[0-9X]$/.test(tempo)) {
          throw new Error('Tempo must use four phases, for example 3-1-1-0.');
        }
        if (targetRir === -1) throw new Error('RIR must be between 0 and 5.');
        return {
          id: item.id || createId('prescription'),
          exerciseId: item.exerciseId,
          order: exerciseIndex,
          sets,
          repsMin,
          repsMax,
          tempo,
          targetRir,
          restSeconds: numberInRange(item.restSeconds, { min: 0, max: 3600, fallback: 0 }),
          notes: item.notes?.trim() ?? '',
        };
      });
      if (exercises.length === 0) {
        throw new Error(`Add at least one exercise to ${day.name?.trim() || `Day ${dayIndex + 1}`}.`);
      }
      return {
        id: day.id || createId('day'),
        name: day.name?.trim() || `Day ${dayIndex + 1}`,
        exercises,
      };
    });

    return {
      id: existing?.id ?? createId('program'),
      name,
      description: input.description?.trim() ?? '',
      days,
      createdAt: existing?.createdAt ?? now().toISOString(),
      updatedAt: now().toISOString(),
      archivedAt: existing?.archivedAt ?? null,
    };
  }

  function listPrograms() {
    return getStore().programs;
  }

  function getProgram(programId) {
    return getStore().programs.find((program) => program.id === programId) ?? null;
  }

  function createProgram(input) {
    const store = getStore();
    const program = normalizeProgram(store, input);
    return { program, ...saveStore({ ...store, programs: [...store.programs, program] }) };
  }

  function updateProgram(programId, input) {
    const store = getStore();
    const current = store.programs.find((program) => program.id === programId);
    if (!current) throw new Error('Program not found.');
    const program = normalizeProgram(store, input, current);
    const programs = store.programs.map((item) => (item.id === programId ? program : item));
    return { program, ...saveStore({ ...store, programs }) };
  }

  function duplicateProgram(programId) {
    const store = getStore();
    const current = store.programs.find((program) => program.id === programId);
    if (!current || current.archivedAt) throw new Error('Program not found.');
    const program = normalizeProgram(store, {
      ...current,
      name: `${current.name} copy`,
      days: current.days.map((day) => ({
        ...day,
        id: null,
        exercises: day.exercises.map((item) => ({ ...item, id: null })),
      })),
    });
    return { program, ...saveStore({ ...store, programs: [...store.programs, program] }) };
  }

  function archiveProgram(programId) {
    const store = getStore();
    if (!store.programs.some((program) => program.id === programId)) {
      throw new Error('Program not found.');
    }
    const archivedAt = now().toISOString();
    const programs = store.programs.map((program) =>
      program.id === programId ? { ...program, archivedAt, updatedAt: archivedAt } : program,
    );
    const programAssignments = store.programAssignments.map((assignment) =>
      assignment.programId === programId ? { ...assignment, active: false } : assignment,
    );
    return saveStore({ ...store, programs, programAssignments });
  }

  function assignProgram(programId, clientId, startsOn) {
    const store = getStore();
    const program = store.programs.find((item) => item.id === programId && !item.archivedAt);
    if (!program) throw new Error('Program not found.');
    if (!store.clients.some((client) => client.id === clientId)) {
      throw new Error('Client not found.');
    }
    let programAssignments = store.programAssignments.map((assignment) =>
      assignment.clientId === clientId ? { ...assignment, active: false } : assignment,
    );
    const current = store.programAssignments.find(
      (assignment) => assignment.clientId === clientId && assignment.programId === programId,
    );
    const assignment = {
      id: current?.id ?? createId('assignment'),
      clientId,
      programId,
      startsOn: startsOn || localDateString(now()),
      active: true,
    };
    programAssignments = [
      ...programAssignments.filter((item) => item.id !== assignment.id),
      assignment,
    ];
    return { assignment, ...saveStore({ ...store, programAssignments }) };
  }

  function saveClientSetup(clientId, input) {
    const store = getStore();
    const client = store.clients.find((item) => item.id === clientId);
    if (!client) throw new Error('Client not found.');

    const habitLabels = (input.habits ?? []).map((label) => label.trim()).filter(Boolean);
    const existingHabits = store.habitDefinitions.filter((habit) => habit.clientId === clientId);
    const habitDefinitions = [
      ...store.habitDefinitions.filter((habit) => habit.clientId !== clientId),
      ...habitLabels.map((label, index) => ({
        id: existingHabits[index]?.id ?? createId('habit'),
        clientId,
        label,
        target: null,
        active: true,
      })),
    ];
    const habitIds = habitDefinitions
      .filter((habit) => habit.clientId === clientId)
      .map((habit) => habit.id);
    const nutritionTargets = input.nutritionTargets?.calories
      ? {
          calories: Number(input.nutritionTargets.calories),
          protein: Number(input.nutritionTargets.protein || 0),
          carbs: Number(input.nutritionTargets.carbs || 0),
          fat: Number(input.nutritionTargets.fat || 0),
        }
      : null;
    const clients = store.clients.map((item) =>
      item.id === clientId
        ? {
            ...item,
            goals: (input.goals ?? item.goals).map((goal) => goal.trim()).filter(Boolean),
            nutritionTargets,
            habitIds,
          }
        : item,
    );

    let programAssignments = store.programAssignments.map((assignment) =>
      assignment.clientId === clientId ? { ...assignment, active: false } : assignment,
    );
    if (input.programId) {
      const program = store.programs.find(
        (item) => item.id === input.programId && !item.archivedAt,
      );
      if (!program?.days.length) throw new Error('Choose a program with at least one day.');
      const current = store.programAssignments.find(
        (assignment) =>
          assignment.clientId === clientId && assignment.programId === input.programId,
      );
      const assignment = {
        id: current?.id ?? createId('assignment'),
        clientId,
        programId: input.programId,
        startsOn: input.startsOn || localDateString(now()),
        active: true,
      };
      programAssignments = [
        ...programAssignments.filter((item) => item.id !== assignment.id),
        assignment,
      ];
    }

    return saveStore({ ...store, clients, habitDefinitions, programAssignments });
  }

  function saveDailyCheckIn(clientId, input) {
    const store = getStore();
    if (!store.clients.some((client) => client.id === clientId)) {
      throw new Error('Client not found.');
    }
    const date = input.date || localDateString(now());
    const weight = Number(input.weight);
    const checkIn = {
      id:
        store.dailyCheckIns.find((item) => item.clientId === clientId && item.date === date)?.id ??
        createId('checkin'),
      clientId,
      date,
      weight: Number.isFinite(weight) && weight > 0 ? weight : null,
      energy: Number(input.energy),
      mood: Number(input.mood),
      notes: input.notes?.trim() ?? '',
      habitResults: input.habitResults ?? {},
    };
    const dailyCheckIns = [
      ...store.dailyCheckIns.filter(
        (item) => !(item.clientId === clientId && item.date === date),
      ),
      checkIn,
    ];
    let weightEntries = store.weightEntries;
    let clients = store.clients;
    if (checkIn.weight) {
      const existingWeight = weightEntries.find(
        (item) => item.clientId === clientId && item.date === date,
      );
      weightEntries = [
        ...weightEntries.filter(
          (item) => !(item.clientId === clientId && item.date === date),
        ),
        {
          id: existingWeight?.id ?? createId('weight'),
          clientId,
          date,
          value: checkIn.weight,
          source: 'check-in',
        },
      ];
      clients = clients.map((client) =>
        client.id === clientId ? { ...client, currentWeight: checkIn.weight } : client,
      );
    }
    return saveStore({ ...store, clients, dailyCheckIns, weightEntries });
  }

  function saveWorkoutLog(clientId, input) {
    const store = getStore();
    const assignment = store.programAssignments.find(
      (item) => item.clientId === clientId && item.active,
    );
    if (!assignment) throw new Error('No active workout is assigned.');
    const program = store.programs.find((item) => item.id === assignment.programId);
    const programDay = program?.days.find((day) => day.id === input.programDayId);
    if (!programDay) {
      throw new Error('Choose a day from the assigned workout program.');
    }
    const date = input.date || localDateString(now());
    const existing = store.workoutLogs.find(
      (item) =>
        item.clientId === clientId &&
        item.programDayId === input.programDayId &&
        item.date === date,
    );
    const workoutLog = {
      id: existing?.id ?? createId('workout'),
      clientId,
      assignmentId: assignment.id,
      programDayId: input.programDayId,
      date,
      exerciseResults: (input.exerciseResults ?? []).map((result) => {
        const prescription = programDay.exercises.find(
          (item) => item.id === result.programExerciseId,
        );
        if (!prescription || prescription.exerciseId !== result.exerciseId) {
          throw new Error('Workout results do not match the assigned program.');
        }
        return {
          programExerciseId: prescription.id,
          exerciseId: prescription.exerciseId,
          prescription: structuredClone(prescription),
          sets: (result.sets ?? []).map((set, index) => ({
            setNumber: index + 1,
            reps: numberInRange(set.reps, { min: 0, max: 999, fallback: 0 }),
            weight: numberInRange(set.weight, { min: 0, max: 9999, fallback: 0 }),
            actualRir:
              set.actualRir === '' || set.actualRir === null || set.actualRir === undefined
                ? null
                : numberInRange(set.actualRir, { min: 0, max: 5, fallback: null }),
          })),
        };
      }),
      completedAt: now().toISOString(),
    };
    const workoutLogs = [
      ...store.workoutLogs.filter((item) => item.id !== workoutLog.id),
      workoutLog,
    ];
    return saveStore({ ...store, workoutLogs });
  }

  function addNutritionEntry(clientId, input) {
    const store = getStore();
    if (!store.clients.some((client) => client.id === clientId)) {
      throw new Error('Client not found.');
    }
    if (!input.foodName?.trim()) throw new Error('Food name is required.');
    const nutritionEntry = {
      id: createId('nutrition'),
      clientId,
      date: input.date || localDateString(now()),
      foodName: input.foodName.trim(),
      calories: Number(input.calories || 0),
      protein: Number(input.protein || 0),
      carbs: Number(input.carbs || 0),
      fat: Number(input.fat || 0),
    };
    return {
      nutritionEntry,
      ...saveStore({
        ...store,
        nutritionEntries: [...store.nutritionEntries, nutritionEntry],
      }),
    };
  }

  function resetDemoData() {
    const resetStatus = status('reset', 'Demo data has been reset.');
    storageStatus = resetStatus;
    const store = persist(seedFactory(now()));
    if (storageStatus.kind !== 'write-error') storageStatus = resetStatus;
    return { store, storageStatus };
  }

  return {
    load,
    saveStore,
    updateSession,
    resetDemoData,
    clients: {
      list: listClients,
      get: getClient,
      create: createClient,
      update: updateClient,
      delete: deleteClient,
      saveSetup: saveClientSetup,
    },
    exercises: {
      list: () => getStore().exercises,
      create: createExercise,
      update: updateExercise,
    },
    programs: {
      list: listPrograms,
      get: getProgram,
      create: createProgram,
      update: updateProgram,
      duplicate: duplicateProgram,
      archive: archiveProgram,
      assign: assignProgram,
    },
    checkIns: { save: saveDailyCheckIn },
    workouts: { save: saveWorkoutLog },
    nutrition: { create: addNutritionEntry },
  };
}

export const repository = createRepository();
