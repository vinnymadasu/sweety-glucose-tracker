import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { config, ROOT_DIR } from './config.js';
import { HttpError } from './lib/errors.js';
import { authRouter } from './auth/routes.js';
import { readingsRouter } from './readings/routes.js';
import { reportsRouter } from './reports/routes.js';

const CLIENT_DIST = path.join(ROOT_DIR, 'client', 'dist');

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  // Only matters when the React app runs on another origin; in development Vite proxies /api.
  app.use(cors({ origin: config.clientOrigin, credentials: true }));
  app.use(express.json({ limit: '20kb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRouter);
  app.use('/api/readings', readingsRouter);
  app.use('/api/reports', reportsRouter);
  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found.')));

  // After `npm run build`, the same server also serves the React app (used by docker compose).
  if (fs.existsSync(path.join(CLIENT_DIST, 'index.html'))) {
    app.use(express.static(CLIENT_DIST));
    app.use((req, res, next) => (req.method === 'GET' ? res.sendFile(path.join(CLIENT_DIST, 'index.html')) : next()));
  }

  // Express 5 sends errors thrown in async handlers here.
  app.use((error, _req, res, _next) => {
    if (error instanceof HttpError) {
      return res.status(error.status).json({ message: error.message, ...(error.errors && { errors: error.errors }) });
    }
    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({ message: 'The request body is not valid JSON.' });
    }
    if (!config.isTest) console.error(error);
    return res.status(500).json({ message: 'Something went wrong. Please try again.' });
  });

  return app;
}
