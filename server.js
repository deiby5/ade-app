'use strict';

const express = require('express');
const helmet = require('helmet');
const path = require('node:path');

const app = express();
const port = Number.parseInt(process.env.PORT || '3000', 10);
const host = process.env.HOST || '127.0.0.1';
const publicDir = path.join(__dirname, 'public');

app.disable('x-powered-by');

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'default-src': ["'self'"],
        'script-src': ["'self'"],
        'style-src': ["'self'"],
        'img-src': ["'self'", 'data:'],
      },
    },
  }),
);

app.use(express.urlencoded({ extended: false }));
app.use(express.static(publicDir, { extensions: ['html'], maxAge: '1h' }));

app.get('/health', (req, res) => {
  res.status(200).json({
    ok: true,
    service: 'ade-app',
    node: process.version,
    uptime: process.uptime(),
  });
});

app.get('/', (req, res) => {
  res.type('html').send(renderPage());
});

app.get('/workout', (req, res) => {
  res.type('html').send(renderWorkoutPage());
});

app.use((req, res) => {
  res.status(404).type('html').send(
    renderPage({
      title: 'Page not found',
      heading: 'Page not found',
      intro: 'The page you requested does not exist.',
      statusCode: 404,
    }),
  );
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).type('html').send(
    renderPage({
      title: 'Server error',
      heading: 'Something went wrong',
      intro: 'Please try again in a moment.',
      statusCode: 500,
    }),
  );
});

function renderPage({
  title = 'ADE App',
  heading = 'ADE App',
  intro = 'A small server-rendered Node.js app running on Express with Helmet.',
  statusCode = 200,
} = {}) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light dark">
    <title>${escapeHtml(title)}</title>
    <link rel="stylesheet" href="/styles.css">
    <script src="/app.js" defer></script>
  </head>
  <body>
    <main class="page-shell">
      <section class="intro-panel" aria-labelledby="page-title">
        <p class="eyebrow">Node.js 24 LTS · Express · Helmet</p>
        <h1 id="page-title">${escapeHtml(heading)}</h1>
        <p class="lede">${escapeHtml(intro)}</p>
        <p class="page-nav"><a href="/workout">Log workout</a></p>
        <dl class="status-grid" aria-label="Application details">
          <div>
            <dt>Status</dt>
            <dd>${statusCode === 200 ? 'Ready' : escapeHtml(String(statusCode))}</dd>
          </div>
          <div>
            <dt>Rendering</dt>
            <dd>Server HTML</dd>
          </div>
          <div>
            <dt>Client JS</dt>
            <dd><span id="client-status">Loading</span></dd>
          </div>
        </dl>
      </section>
    </main>
  </body>
</html>`;
}

function renderWorkoutPage() {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light dark">
    <title>Daily Workout</title>
    <link rel="stylesheet" href="/styles.css">
    <script src="/workout.js" defer></script>
  </head>
  <body>
    <main class="workout-shell">
      <header class="workout-header">
        <p class="eyebrow"><a class="back-link" href="/">ADE App</a></p>
        <h1 id="workout-title">Daily Workout</h1>
        <p class="lede">Log strength training for the day. Saved on this device only.</p>
      </header>

      <form id="workout-form" class="workout-form" novalidate>
        <div class="field-group">
          <label for="workout-date">Date</label>
          <input id="workout-date" name="date" type="date" required>
        </div>

        <div id="exercises-container" class="exercises-container" aria-live="polite"></div>

        <p id="empty-state" class="empty-state">No exercises yet. Add your first exercise below.</p>

        <button type="button" id="add-exercise" class="btn btn-secondary">Add exercise</button>

        <div class="save-bar">
          <p id="form-error" class="form-error" role="alert" hidden></p>
          <button type="submit" class="btn btn-primary">Save workout</button>
        </div>
      </form>

      <section id="workout-summary" class="workout-summary" aria-labelledby="summary-title" hidden>
        <h2 id="summary-title">Saved workout</h2>
        <div id="summary-content"></div>
      </section>
    </main>
  </body>
</html>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

if (require.main === module) {
  app.listen(port, host, () => {
    console.log(`ADE app listening at http://${host}:${port}`);
  });
}

module.exports = app;
