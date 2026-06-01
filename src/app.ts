// src/app.ts
// Builds the Express application: middleware stack, route mounting, and the
// final 404 + error handlers. Kept separate from server.ts so the app can be
// imported by tests without binding a port.

import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { env } from './config/env.js';
import './http/types.js'; // applies the Request augmentation
import { authRouter } from './routes/auth.routes.js';
import { taskRouter } from './routes/task.routes.js';
import { profileRouter } from './routes/profile.routes.js';
import { notFoundHandler, errorHandler } from './middleware/error.js';

export function createApp() {
  const app = express();

  // CORS must allow credentials so the browser sends/receives the auth cookies.
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    }),
  );

  app.use(express.json());
  app.use(cookieParser());

  // Liveness probe (unauthenticated).
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, data: { status: 'up' } });
  });

  // Feature routes.
  app.use('/api/auth', authRouter);
  app.use('/api/tasks', taskRouter);
  app.use('/api/profiles', profileRouter);

  // Fallbacks: unknown route -> 404, any thrown error -> generic 500.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
