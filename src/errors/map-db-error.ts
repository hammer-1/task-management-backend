// src/errors/map-db-error.ts
// Translate a Postgres / Supabase error shape into a structured AppError.
// Postgres errors carry a string `code`; PostgREST surfaces `PGRST116` when a
// single-row query matches no rows. The original error is captured in `details`
// (server-only) for the default INTERNAL_ERROR case.

import type { AppError } from '../types/result.js';
import { internalError, notFoundError, validationError } from './app-error.js';

function extractCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code: unknown }).code;
    if (typeof code === 'string') {
      return code;
    }
  }
  return undefined;
}

function extractMessage(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = (error as { message: unknown }).message;
    if (typeof message === 'string') {
      return message;
    }
  }
  return undefined;
}

export function mapDbError(error: unknown): AppError {
  const code = extractCode(error);

  switch (code) {
    // check_violation — a schema CHECK constraint failed (title length,
    // status/role/action enum, description length).
    case '23514':
      return validationError(
        extractMessage(error) ?? 'A value violates a database constraint',
      );

    // foreign_key_violation — a referenced row does not exist
    // (e.g. assignee or created_by not found).
    case '23503':
      return validationError(
        extractMessage(error) ?? 'A referenced record does not exist',
      );

    // unique_violation — a uniqueness constraint was violated.
    case '23505':
      return validationError(
        extractMessage(error) ?? 'A record with this value already exists',
      );

    // PostgREST: single-row query matched no rows.
    case 'PGRST116':
      return notFoundError('The requested record was not found');

    default:
      // Unknown / unexpected fault: keep the original error server-side in
      // details and surface a generic INTERNAL_ERROR.
      return internalError('An unexpected database error occurred', error);
  }
}
