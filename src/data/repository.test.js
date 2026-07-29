import { describe, expect, it, vi } from 'vitest';
import { CURRENT_SCHEMA_VERSION, STORAGE_KEY } from './constants';
import { createRepository } from './repository';
import { createSeedStore } from './seed';
import { createMemoryStorage } from './storage';

const NOW = new Date('2026-07-24T09:00:00.000Z');
const now = () => new Date(NOW);

describe('local data repository', () => {
  it('seeds only when no store exists', () => {
    const storage = createMemoryStorage();
    const seedFactory = vi.fn(createSeedStore);
    const first = createRepository({ storage, now, seedFactory });
    first.load();
    const second = createRepository({ storage, now, seedFactory });
    second.load();

    expect(seedFactory).toHaveBeenCalledTimes(1);
    expect(second.clients.list()).toHaveLength(3);
  });

  it('persists client CRUD across repository reloads', () => {
    const storage = createMemoryStorage();
    const repository = createRepository({ storage, now });
    repository.load();

    const { client } = repository.clients.create({
      name: '  Rowan Stone ',
      email: ' rowan@example.test ',
      joinedAt: '2026-07-24',
      startingWeight: 81,
    });
    repository.clients.update(client.id, { currentWeight: 79.5 });

    const reloaded = createRepository({ storage, now });
    expect(reloaded.clients.get(client.id)).toMatchObject({
      name: 'Rowan Stone',
      email: 'rowan@example.test',
      currentWeight: 79.5,
    });

    reloaded.clients.delete(client.id);
    expect(createRepository({ storage, now }).clients.get(client.id)).toBeNull();
  });

  it('recovers corrupt JSON with fresh demo data', () => {
    const storage = createMemoryStorage({ [STORAGE_KEY]: '{not-json' });
    const repository = createRepository({ storage, now });
    const result = repository.load();

    expect(result.store.clients).toHaveLength(3);
    expect(result.storageStatus.kind).toBe('recovered');
    expect(JSON.parse(storage.getItem(STORAGE_KEY)).schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
  });

  it('migrates a version zero store', () => {
    const seed = createSeedStore(NOW);
    const legacy = {
      ...seed,
      schemaVersion: 0,
      people: seed.clients,
      programs: seed.programs.map((program) => ({
        ...program,
        days: program.days.map((day) => ({
          id: day.id,
          name: day.name,
          exerciseIds: day.exercises.map((item) => item.exerciseId),
        })),
      })),
    };
    delete legacy.clients;
    const storage = createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(legacy) });

    const result = createRepository({ storage, now }).load();

    expect(result.storageStatus.kind).toBe('migrated');
    expect(result.store.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(result.store.clients[0].name).toBe('Maya Chen');
    expect(result.store.programs[0].days[0].exercises[0]).toMatchObject({
      exerciseId: 'exercise_goblet_squat',
      sets: 3,
    });
  });

  it('surfaces quota errors while keeping the current tab usable', () => {
    const memory = createMemoryStorage();
    let writes = 0;
    const storage = {
      getItem: memory.getItem,
      removeItem: memory.removeItem,
      setItem(key, value) {
        writes += 1;
        if (writes > 1) throw new DOMException('Quota exceeded', 'QuotaExceededError');
        memory.setItem(key, value);
      },
    };
    const repository = createRepository({ storage, now });
    repository.load();

    const result = repository.updateSession({ role: 'client', clientId: 'client_maya' });

    expect(result.store.activeSession.role).toBe('client');
    expect(result.storageStatus.kind).toBe('write-error');
  });

  it('falls back to an in-memory workspace when storage is unavailable', () => {
    const storage = {
      getItem() {
        throw new DOMException('Blocked', 'SecurityError');
      },
      setItem() {
        throw new DOMException('Blocked', 'SecurityError');
      },
      removeItem() {},
    };

    const result = createRepository({ storage, now }).load();

    expect(result.store.clients).toHaveLength(3);
    expect(result.storageStatus.kind).toBe('unavailable');
  });

  it('validates client input', () => {
    const repository = createRepository({ storage: createMemoryStorage(), now });
    repository.load();
    expect(() => repository.clients.create({ name: '', email: '' })).toThrow(
      'Name and email are required.',
    );
  });

  it('persists a check-in and updates the client weight without duplicating the day', () => {
    const storage = createMemoryStorage();
    const repository = createRepository({ storage, now });
    repository.load();

    repository.checkIns.save('client_noah', {
      date: '2026-07-24',
      weight: 88.7,
      energy: 4,
      mood: 5,
      notes: 'Strong session.',
      habitResults: { habit_noah_walk: true },
    });
    repository.checkIns.save('client_noah', {
      date: '2026-07-24',
      weight: 88.5,
      energy: 5,
      mood: 5,
      notes: 'Updated note.',
      habitResults: { habit_noah_walk: true },
    });

    const store = createRepository({ storage, now }).load().store;
    expect(
      store.dailyCheckIns.filter(
        (item) => item.clientId === 'client_noah' && item.date === '2026-07-24',
      ),
    ).toHaveLength(1);
    expect(store.clients.find((client) => client.id === 'client_noah').currentWeight).toBe(88.5);
    expect(
      store.weightEntries.find(
        (item) => item.clientId === 'client_noah' && item.date === '2026-07-24',
      ).value,
    ).toBe(88.5);
  });

  it('saves coach setup and client nutrition and workout input', () => {
    const repository = createRepository({ storage: createMemoryStorage(), now });
    repository.load();

    repository.clients.saveSetup('client_noah', {
      goals: ['Get stronger'],
      habits: ['Readiness walk', 'Drink water'],
      programId: 'program_foundations',
      startsOn: '2026-07-24',
      nutritionTargets: { calories: 2300, protein: 170, carbs: 220, fat: 75 },
    });
    repository.nutrition.create('client_noah', {
      foodName: 'Breakfast bowl',
      calories: 510,
      protein: 32,
      carbs: 61,
      fat: 15,
    });
    repository.workouts.save('client_noah', {
      programDayId: 'day_foundations_1',
      exerciseResults: [{
        programExerciseId: 'prescription_foundations_1_squat',
        exerciseId: 'exercise_goblet_squat',
        sets: [
          { reps: 10, weight: 20, actualRir: 2 },
          { reps: 10, weight: 20, actualRir: 2 },
          { reps: 9, weight: 20, actualRir: 1 },
        ],
      }],
    });

    const store = repository.load().store;
    const client = store.clients.find((item) => item.id === 'client_noah');
    expect(client.goals).toEqual(['Get stronger']);
    expect(client.habitIds).toHaveLength(2);
    expect(client.nutritionTargets.calories).toBe(2300);
    expect(store.nutritionEntries.at(-1).foodName).toBe('Breakfast bowl');
    expect(store.workoutLogs.at(-1).completedAt).toBe(NOW.toISOString());
    expect(store.workoutLogs.at(-1).exerciseResults[0].prescription.tempo).toBe('3-1-1-0');
  });

  it('creates, duplicates, assigns, and archives prescribed workout programs', () => {
    const repository = createRepository({ storage: createMemoryStorage(), now });
    repository.load();

    const { exercise } = repository.exercises.create({
      name: 'Cable pulldown',
      category: 'Strength',
      muscleGroups: 'Back, Biceps',
      instructions: 'Drive the elbows toward the ribs.',
      demoUrl: 'https://example.test/pulldown',
    });
    const { program } = repository.programs.create({
      name: 'Back builder',
      description: 'A focused pulling session.',
      days: [{
        name: 'Pull',
        exercises: [{
          exerciseId: exercise.id,
          sets: 4,
          repsMin: 8,
          repsMax: 12,
          tempo: '2-1-1-0',
          targetRir: 2,
          restSeconds: 90,
          notes: 'Keep the torso still.',
        }],
      }],
    });
    repository.programs.assign(program.id, 'client_noah', '2026-07-28');
    const duplicate = repository.programs.duplicate(program.id).program;

    let store = repository.load().store;
    expect(store.exercises.find((item) => item.id === exercise.id).isCustom).toBe(true);
    expect(store.programAssignments.find(
      (item) => item.clientId === 'client_noah' && item.active,
    )).toMatchObject({ programId: program.id, startsOn: '2026-07-28' });
    expect(duplicate.name).toBe('Back builder copy');
    expect(duplicate.days[0].exercises[0].id).not.toBe(program.days[0].exercises[0].id);

    repository.programs.archive(program.id);
    store = repository.load().store;
    expect(store.programs.find((item) => item.id === program.id).archivedAt).toBeTruthy();
    expect(store.programAssignments.find((item) => item.programId === program.id).active).toBe(false);
  });
});
