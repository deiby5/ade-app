# ADE App

Local-first fitness coaching prototype for testing the coach/client workflow before
authentication and a backend are introduced.

## Stack

- Node.js 24 LTS
- Express
- Helmet
- Plain JavaScript
- React and React Router
- Browser `localStorage` persistence
- CSS

## Local Development

Use Node 24:

```bash
nvm use
```

Install dependencies:

```bash
npm install
```

Start the app:

```bash
npm start
```

For watch mode:

```bash
npm run dev
```

The app listens on `http://127.0.0.1:3000` by default.

For the Vite development server, use `npm run dev` and open
`http://127.0.0.1:5173`.

## Test workflow

1. Open the coach dashboard and use **Add client** to create a test client.
2. Select the client in **Client pulse**.
3. Configure goals, daily habits, nutrition targets, and an assigned workout
   program, then save the coaching setup.
4. Choose **Preview as client** (or use the **Viewing as** switcher).
5. As the client, complete the daily check-in, log a workout, and add food.
6. Return to the coach view to verify that check-in totals, the latest check-in,
   client weight, and the configured plan update immediately.
7. Reload the page to confirm the data persists.
8. Use **Reset demo data** to return to a known starting state.

To test workout programming, open **Programs**, create or edit a program, add
exercises and their prescribed sets, rep range, tempo, RIR, rest, and notes,
then assign the program to a client. The simulated client can log weight, reps,
and actual RIR for each set.

All data stays in the current browser on the current device. Use invented test data
only; this prototype is not suitable for sensitive health or client information.

## Routes

- `/` routes to the current simulated role.
- `/coach` renders the coach dashboard and client setup tools.
- `/coach/programs` renders the saved-program library and assignment tools.
- `/coach/programs/new` creates a prescribed workout program.
- `/coach/programs/:programId/edit` edits a workout program.
- `/client/:clientId` renders the selected client's dashboard and input forms.
- `/health` returns a JSON health check.

## Verification

```bash
npm run check
npm run test:e2e
```

## Production

- [Deployment guide](docs/deployment.md)
- [GCP production runbook](docs/gcp-production-runbook.md)
