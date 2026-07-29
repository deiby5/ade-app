'use strict';

const express = require('express');
const helmet = require('helmet');
const path = require('node:path');

const port = Number.parseInt(process.env.PORT || '3000', 10);
const host = process.env.HOST || '127.0.0.1';
function createApp({ staticDir = path.join(__dirname, 'dist') } = {}) {
  const app = express();
  const indexFile = path.join(staticDir, 'index.html');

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

  app.get('/health', (req, res) => {
    res.status(200).json({
      ok: true,
      service: 'ade-app',
      node: process.version,
      uptime: process.uptime(),
    });
  });

  app.use(express.static(staticDir, { index: false, maxAge: '1h' }));

  app.get('/{*splat}', (req, res, next) => {
    res.sendFile(indexFile, (error) => {
      if (error) next(error);
    });
  });

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({
      ok: false,
      error: 'The application could not be loaded.',
    });
  });

  return app;
}

const app = createApp();

if (require.main === module) {
  app.listen(port, host, () => {
    console.log(`ADE app listening at http://${host}:${port}`);
  });
}

module.exports = app;
module.exports.createApp = createApp;
