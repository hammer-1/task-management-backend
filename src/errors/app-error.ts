// src/errors/app-error.ts
// AppError constructor helpers, one per ErrorCode.
//
// `details` is server-only context for logging/diagnostics. It exists on the
// AppError object but is stripped before the response is serialized to the
// client (see the response serializer / error middleware). Only `internalError`
// accepts `details`.

import type { AppError } from '../types/result.js';

export function validationError(message: string, field?: string): AppError {
  return field !== undefined
    ? { code: 'VALIDATION_ERROR', message, field }
    : { code: 'VALIDATION_ERROR', message };
}

export function authenticationError(message: string): AppError {
  return { code: 'AUTHENTICATION_ERROR', message };
}

export function authorizationError(message: string): AppError {
  return { code: 'AUTHORIZATION_ERROR', message };
}

export function notFoundError(message: string): AppError {
  return { code: 'NOT_FOUND', message };
}

export function internalError(
  message = 'Something went wrong. Please try again.',
  details?: unknown,
): AppError {
  return details !== undefined
    ? { code: 'INTERNAL_ERROR', message, details }
    : { code: 'INTERNAL_ERROR', message };
}
