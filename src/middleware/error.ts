// src/middleware/error.ts
// Final safety nets: a 404 handler for unknown routes and a catch-all error
// handler that logs the real error server-side but returns a generic
// INTERNAL_ERROR to the client (never leaks stack traces).

import type { Request, Response, NextFunction } from 'express';
import { sendError } from '../http/respond.js';
import { notFoundError, internalError } from '../errors/app-error.js';
import { logError } from '../errors/logger.js';

export function notFoundHandler(_req: Request, res: Response): void {
  sendError(res, notFoundError('Route not found'));
}

// Express identifies error handlers by their 4-arg signature.
export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  logError('unhandled', error);
  sendError(res, internalError());
}
