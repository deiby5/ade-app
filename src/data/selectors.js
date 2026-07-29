import { localDateString } from './date';

export function selectActiveClient(store) {
  return store.clients.find((client) => client.id === store.activeSession.clientId) ?? null;
}

export function selectClientSummary(store, today = localDateString()) {
  const activeClients = store.clients.filter((client) => client.status === 'active');
  const checkedInIds = new Set(
    store.dailyCheckIns
      .filter((checkIn) => checkIn.date === today)
      .map((checkIn) => checkIn.clientId),
  );
  const newThreshold = new Date(`${today}T12:00:00`);
  newThreshold.setDate(newThreshold.getDate() - 14);

  return {
    total: activeClients.length,
    newClients: activeClients.filter(
      (client) => new Date(`${client.joinedAt}T12:00:00`) >= newThreshold,
    ).length,
    checkedIn: activeClients.filter((client) => checkedInIds.has(client.id)).length,
    awaitingCheckIn: activeClients.filter((client) => !checkedInIds.has(client.id)).length,
  };
}

export function selectActiveProgram(store, clientId) {
  const assignment = store.programAssignments.find(
    (item) => item.clientId === clientId && item.active,
  );
  if (!assignment) return null;
  return store.programs.find((program) => program.id === assignment.programId) ?? null;
}

export function selectProgramSummaries(store) {
  return store.programs
    .filter((program) => !program.archivedAt)
    .map((program) => ({
      ...program,
      dayCount: program.days.length,
      clientCount: new Set(
        store.programAssignments
          .filter((assignment) => assignment.programId === program.id && assignment.active)
          .map((assignment) => assignment.clientId),
      ).size,
    }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function selectWeightSeries(store, clientId) {
  return store.weightEntries
    .filter((entry) => entry.clientId === clientId)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(({ date, value }) => ({ date, value }));
}
