import { COLLECTION_NAMES, CURRENT_SCHEMA_VERSION } from './constants';

const migrations = {
  0(store) {
    const next = {
      ...store,
      clients: store.clients ?? store.people ?? [],
      activeSession: store.activeSession ?? { role: 'coach', clientId: null },
      schemaVersion: 1,
    };
    delete next.people;
    return next;
  },
  1(store) {
    return {
      ...store,
      schemaVersion: 2,
      programs: (store.programs ?? []).map((program) => ({
        ...program,
        days: (program.days ?? []).map((day) => ({
          ...day,
          exercises: day.exercises ?? (day.exerciseIds ?? []).map((exerciseId, index) => ({
            id: `${day.id}_exercise_${index + 1}`,
            exerciseId,
            order: index,
            sets: 3,
            repsMin: 8,
            repsMax: 10,
            tempo: '',
            targetRir: null,
            restSeconds: 90,
            notes: '',
          })),
          exerciseIds: undefined,
        })),
      })),
    };
  },
};

export function migrateStore(input) {
  let store = structuredClone(input);
  const originalVersion = Number.isInteger(store.schemaVersion) ? store.schemaVersion : 0;

  if (originalVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error('This demo data was created by a newer version of the application.');
  }

  let version = originalVersion;
  while (version < CURRENT_SCHEMA_VERSION) {
    const migrate = migrations[version];
    if (!migrate) {
      throw new Error(`No migration is available from schema version ${version}.`);
    }
    store = migrate(store);
    version = store.schemaVersion;
  }

  for (const collection of COLLECTION_NAMES) {
    store[collection] ??= [];
  }

  return { store, migrated: originalVersion !== CURRENT_SCHEMA_VERSION };
}
