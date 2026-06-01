// src/http/respond.ts
// Single place that writes a Result<T> to an Express response. It maps the
// error code to an HTTP status and strips server-only `details` so internal
// information never reaches the client.

import type { Response } from 'express';
import {
  HTTP_STATUS_BY_CODE,
  type AppError,
  type Result,
} from '../types/result.js';

export function sendResult<T>(res: Response, result: Result<T>): void {
  if (result.ok) {
    res.status(200).json({ ok: true, data: result.data });
    return;
  }
  sendError(res, result.error);
}

export function sendError(res: Response, error: AppError): void {
  const status = HTTP_STATUS_BY_CODE[error.code] ?? 500;
  // Strip `details` (server-only) before serializing.
  const safeError: AppError = error.field
    ? { code: error.code, message: error.message, field: error.field }
    : { code: error.code, message: error.message };
  res.status(status).json({ ok: false, error: safeError });
}
