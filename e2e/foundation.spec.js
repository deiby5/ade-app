import { expect, test } from '@playwright/test';

test('simulated role selection survives a page reload and reset restores coach view', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Viewing as').first().selectOption('client_maya');
  await expect(page.getByText(/previewing the app as Maya Chen/i)).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: /welcome back, maya/i })).toBeVisible();

  await page.getByRole('button', { name: 'Reset' }).click();
  await page.getByRole('button', { name: 'Reset demo data' }).last().click();
  await expect(page.getByRole('heading', { name: /good morning, alex/i })).toBeVisible();
});

test('coach configures a client and sees client input immediately', async ({ page }) => {
  await page.goto('/coach');
  await page.getByRole('button', { name: 'Add client' }).click();
  await page.getByLabel('Name').fill('Jordan Taylor');
  await page.getByLabel('Email').fill('jordan@example.test');
  await page.getByLabel('Starting weight (kg)').fill('82');
  await page.getByLabel('Primary goal').fill('Build consistency');
  await page.getByRole('button', { name: 'Create client' }).click();

  await expect(page.getByRole('heading', { name: 'Jordan Taylor' })).toBeVisible();
  await page.getByLabel('Daily habits one per line').fill('Morning walk\nDrink water');
  await page.getByLabel('Workout program').selectOption('program_foundations');
  await page.getByLabel('Calories').fill('2200');
  await page.getByLabel('Protein (g)').fill('160');
  await page.getByRole('button', { name: 'Save coaching setup' }).click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'Preview as client' }).click();
  const checkInForm = page
    .getByRole('heading', { name: 'How are you today?' })
    .locator('xpath=ancestor::form');
  await checkInForm.getByLabel('Notes').fill('First test check-in');
  await checkInForm.getByLabel('Morning walk').check();
  await checkInForm.getByRole('button', { name: 'Complete check-in' }).click();
  await expect(checkInForm.getByText('Check-in saved')).toBeVisible();

  await page.getByRole('button', { name: 'Mark workout complete' }).click();
  await expect(page.getByText('Workout saved')).toBeVisible();
  await page.getByLabel('Food').fill('Test breakfast');
  await page.getByLabel('Calories').last().fill('450');
  await page.getByRole('button', { name: 'Add food' }).click();
  await expect(page.getByText('Test breakfast')).toBeVisible();

  await page.getByRole('button', { name: 'Return to coach' }).click();
  await expect(page.getByText(/First test check-in/)).toBeVisible();
  await expect(page.getByText('2 of 4 complete')).toBeVisible();
});

test('coach builds a prescribed program and client logs individual sets', async ({ page }) => {
  await page.goto('/coach/programs/new');
  await page.getByLabel('Program name').fill('Browser-tested strength');
  await page.getByRole('button', { name: 'Custom exercise' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Tall-kneeling press');
  await page.getByLabel('Muscle groups').fill('Shoulders, Core');
  await page.getByLabel('Instructions').fill('Stay tall and avoid rotating.');
  await page.getByRole('button', { name: 'Create and add' }).click();
  await page.getByLabel('Tempo').fill('3-1-1-0');
  await page.getByRole('button', { name: 'Create program' }).click();
  await expect(page.getByRole('heading', { name: 'Browser-tested strength' })).toBeVisible();

  await page.getByRole('link', { name: 'Back to programs' }).click();
  const card = page
    .getByRole('heading', { name: 'Browser-tested strength' })
    .locator('xpath=ancestor::article');
  await card.getByLabel('Assign Browser-tested strength to client').selectOption('client_noah');
  await card.getByRole('button', { name: 'Assign' }).click();

  await page.getByLabel('Viewing as').first().selectOption('client_noah');
  await expect(page.getByRole('heading', { name: 'Browser-tested strength' })).toHaveCount(2);
  await page.getByLabel('Tall-kneeling press set 1 weight').fill('18');
  await page.getByLabel('Tall-kneeling press set 1 reps').fill('10');
  await page.getByLabel('Tall-kneeling press set 1 actual RIR').fill('2');
  await page.getByRole('button', { name: 'Mark workout complete' }).click();
  await expect(page.getByText('Workout saved')).toBeVisible();

  await page.reload();
  await expect(page.getByLabel('Tall-kneeling press set 1 weight')).toHaveValue('18');
  await expect(page.getByText('Completed today')).toBeVisible();
});
