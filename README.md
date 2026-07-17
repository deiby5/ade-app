# ADE App

Basic server-rendered Node.js application.

## Stack

- Node.js 24 LTS
- Express
- Helmet
- Plain JavaScript
- Server-rendered HTML
- CSS
- Minimal client-side JavaScript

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

## Routes

- `/` renders the main HTML page.
- `/workout` renders a mobile-friendly daily strength workout log. Workouts are saved in browser localStorage on the current device only.
- `/health` returns a JSON health check.

## Production

- [Deployment guide](docs/deployment.md)
- [GCP production runbook](docs/gcp-production-runbook.md)
