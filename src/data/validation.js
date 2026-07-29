import { COLLECTION_NAMES } from './constants';

export function validateStore(store) {
  if (!store || typeof store !== 'object' || Array.isArray(store)) {
    throw new Error('Stored demo data is not an object.');
  }

  if (!store.activeSession || !['coach', 'client'].includes(store.activeSession.role)) {
    throw new Error('Stored demo data has an invalid active session.');
  }

  for (const collection of COLLECTION_NAMES) {
    if (!Array.isArray(store[collection])) {
      throw new Error(`Stored collection "${collection}" is invalid.`);
    }
  }

  const clientIds = new Set(store.clients.map((client) => client.id));
  const exerciseIds = new Set(store.exercises.map((exercise) => exercise.id));
  const programIds = new Set(store.programs.map((program) => program.id));
  const hasBrokenAssignment = store.programAssignments.some(
    (assignment) => !clientIds.has(assignment.clientId) || !programIds.has(assignment.programId),
  );

  if (hasBrokenAssignment) {
    throw new Error('Stored assignments contain broken relationships.');
  }

  for (const program of store.programs) {
    if (!Array.isArray(program.days)) {
      throw new Error('Stored programs contain invalid training days.');
    }
    for (const day of program.days) {
      if (!Array.isArray(day.exercises)) {
        throw new Error('Stored program days contain invalid exercises.');
      }
      if (day.exercises.some((item) => !exerciseIds.has(item.exerciseId))) {
        throw new Error('Stored programs reference an exercise that no longer exists.');
      }
    }
  }

  if (
    store.activeSession.role === 'client' &&
    !clientIds.has(store.activeSession.clientId)
  ) {
    throw new Error('The selected client no longer exists.');
  }

  return store;
}
