import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { createRepository } from './data/repository';
import { createMemoryStorage } from './data/storage';

function setup(storage = createMemoryStorage()) {
  const repository = createRepository({
    storage,
    now: () => new Date(),
  });
  return { storage, repository, user: userEvent.setup() };
}

describe('application shell', () => {
  it('switches into the selected simulated client and persists the session', async () => {
    const { user, repository, storage } = setup();
    render(<App repository={repository} />);

    await user.selectOptions(screen.getAllByLabelText('Viewing as')[0], 'client_noah');

    expect(await screen.findByText(/previewing the app as Noah Williams/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /welcome back, noah/i })).toBeInTheDocument();

    const reloaded = createRepository({ storage });
    expect(reloaded.load().store.activeSession).toEqual({
      role: 'client',
      clientId: 'client_noah',
    });
  });

  it('requires confirmation before resetting demo data', async () => {
    const { user, repository } = setup();
    render(<App repository={repository} />);

    await user.click(screen.getByRole('button', { name: 'Reset demo data' }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Keep my changes' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Keep my changes' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('shows a recovery state for corrupt saved JSON', () => {
    globalThis.history.replaceState({}, '', '/coach');
    const storage = createMemoryStorage({ 'ade-fitness:mvp': '{broken' });
    const repository = createRepository({ storage });

    render(<App repository={repository} />);

    expect(screen.getByRole('alert')).toHaveTextContent(/damaged demo data/i);
    expect(screen.getByRole('heading', { name: /good morning/i })).toBeInTheDocument();
  });

  it('lets a client complete a check-in and reflects it in coach view', async () => {
    globalThis.history.replaceState({}, '', '/client/client_noah');
    const { user, repository } = setup();
    repository.updateSession({ role: 'client', clientId: 'client_noah' });
    render(<App repository={repository} />);

    await user.clear(screen.getByLabelText('Weight (kg)'));
    await user.type(screen.getByLabelText('Weight (kg)'), '88.4');
    await user.type(screen.getByLabelText('Notes'), 'Ready to train');
    await user.click(screen.getByRole('button', { name: 'Complete check-in' }));
    expect(await screen.findByText('Check-in saved')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Return to coach' }));
    expect(screen.getByText('2 of 3 complete')).toBeInTheDocument();
    expect(
      screen.getByText((_, element) => element.tagName === 'BLOCKQUOTE' && element.textContent.includes('Ready to train')),
    ).toBeInTheDocument();
  });

  it('lets a coach build, assign, and preview a prescribed workout', async () => {
    globalThis.history.replaceState({}, '', '/coach/programs/new');
    const { user, repository } = setup();
    render(<App repository={repository} />);

    await user.type(screen.getByLabelText('Program name'), 'Tempo foundations');
    await user.click(screen.getByRole('button', { name: 'Custom exercise' }));
    await user.type(screen.getByLabelText('Name'), 'Half-kneeling press');
    await user.type(screen.getByLabelText('Muscle groups'), 'Shoulders, Core');
    await user.type(screen.getByLabelText('Instructions'), 'Stay tall and press without rotating.');
    await user.type(screen.getByLabelText('Demo URL'), 'https://example.test/press');
    await user.click(screen.getByRole('button', { name: 'Create and add' }));

    await user.type(screen.getByLabelText('Tempo'), '3-1-1-0');
    await user.click(screen.getByRole('button', { name: 'Create program' }));
    expect(await screen.findByRole('heading', { name: 'Tempo foundations' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Back to programs' }));
    const programCard = screen.getByRole('heading', { name: 'Tempo foundations' }).closest('article');
    await user.selectOptions(
      within(programCard).getByLabelText('Assign Tempo foundations to client'),
      'client_noah',
    );
    await user.click(within(programCard).getByRole('button', { name: 'Assign' }));

    await user.selectOptions(screen.getAllByLabelText('Viewing as')[0], 'client_noah');
    expect(await screen.findAllByRole('heading', { name: 'Tempo foundations' })).toHaveLength(2);
    expect(screen.getByText('Half-kneeling press')).toBeInTheDocument();
    expect(screen.getByText('Tempo 3-1-1-0')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Half-kneeling press set 1 weight'), '16');
    await user.type(screen.getByLabelText('Half-kneeling press set 1 reps'), '10');
    await user.type(screen.getByLabelText('Half-kneeling press set 1 actual RIR'), '2');
    await user.click(screen.getByRole('button', { name: 'Mark workout complete' }));
    expect(await screen.findByText('Workout saved')).toBeInTheDocument();
    expect(repository.load().store.workoutLogs.at(-1).exerciseResults[0].sets[0]).toEqual({
      setNumber: 1,
      weight: 16,
      reps: 10,
      actualRir: 2,
    });
  });
});
