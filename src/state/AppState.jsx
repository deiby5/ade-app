import { createContext, useContext, useMemo, useReducer } from 'react';
import { repository as defaultRepository } from '../data/repository';

const AppStateContext = createContext(null);

function reducer(state, action) {
  switch (action.type) {
    case 'replace':
      return {
        ...state,
        store: action.payload.store,
        storageStatus: action.payload.storageStatus,
        error: null,
      };
    case 'error':
      return { ...state, error: action.message };
    case 'clear-error':
      return { ...state, error: null };
    default:
      return state;
  }
}

export function AppStateProvider({ children, repository = defaultRepository }) {
  const [state, dispatch] = useReducer(
    reducer,
    null,
    () => ({ ...repository.load(), error: null }),
  );

  const actions = useMemo(
    () => {
      function run(operation) {
        try {
          const result = operation();
          dispatch({ type: 'replace', payload: result });
          return result;
        } catch (error) {
          dispatch({ type: 'error', message: error.message });
          return null;
        }
      }

      return {
        switchToCoach() {
          return run(() => repository.updateSession({ role: 'coach', clientId: null }));
        },
        switchToClient(clientId) {
          return run(() => repository.updateSession({ role: 'client', clientId }));
        },
        createClient(input) {
          return run(() => repository.clients.create(input));
        },
        updateClient(clientId, changes) {
          return run(() => repository.clients.update(clientId, changes));
        },
        saveClientSetup(clientId, input) {
          return run(() => repository.clients.saveSetup(clientId, input));
        },
        saveCheckIn(clientId, input) {
          return run(() => repository.checkIns.save(clientId, input));
        },
        saveWorkout(clientId, input) {
          return run(() => repository.workouts.save(clientId, input));
        },
        addNutrition(clientId, input) {
          return run(() => repository.nutrition.create(clientId, input));
        },
        createExercise(input) {
          return run(() => repository.exercises.create(input));
        },
        updateExercise(exerciseId, input) {
          return run(() => repository.exercises.update(exerciseId, input));
        },
        createProgram(input) {
          return run(() => repository.programs.create(input));
        },
        updateProgram(programId, input) {
          return run(() => repository.programs.update(programId, input));
        },
        duplicateProgram(programId) {
          return run(() => repository.programs.duplicate(programId));
        },
        archiveProgram(programId) {
          return run(() => repository.programs.archive(programId));
        },
        assignProgram(programId, clientId, startsOn) {
          return run(() => repository.programs.assign(programId, clientId, startsOn));
        },
        resetDemoData() {
          dispatch({ type: 'replace', payload: repository.resetDemoData() });
        },
        clearError() {
          dispatch({ type: 'clear-error' });
        },
      };
    },
    [repository],
  );

  const value = useMemo(() => ({ ...state, actions }), [actions, state]);
  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error('useAppState must be used inside AppStateProvider.');
  }
  return context;
}
