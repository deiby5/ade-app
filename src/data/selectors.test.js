import { describe, expect, it } from 'vitest';
import { createSeedStore } from './seed';
import {
  selectActiveClient,
  selectActiveProgram,
  selectClientSummary,
  selectProgramSummaries,
  selectWeightSeries,
} from './selectors';

const store = createSeedStore(new Date('2026-07-24T09:00:00.000Z'));

describe('derived selectors', () => {
  it('derives client and check-in counts without storing duplicates', () => {
    expect(selectClientSummary(store, '2026-07-24')).toEqual({
      total: 3,
      newClients: 2,
      checkedIn: 1,
      awaitingCheckIn: 2,
    });
  });

  it('resolves active relationships and ordered weight data', () => {
    expect(selectActiveClient(store)?.id).toBe('client_maya');
    expect(selectActiveProgram(store, 'client_maya')?.name).toBe('Strength Foundations');
    expect(selectWeightSeries(store, 'client_maya').map((entry) => entry.value)).toEqual([
      78.4,
      76.2,
      74.8,
    ]);
  });

  it('derives program day and active-client counts', () => {
    expect(selectProgramSummaries(store)[0]).toMatchObject({
      id: 'program_foundations',
      dayCount: 3,
      clientCount: 1,
    });
  });
});
