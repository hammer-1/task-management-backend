// src/types/result.ts
// Structured Result / Error model. Services and repositories return a
// discriminated Result<T> instead of throwing across layer boundaries, so every
// caller handles success and failure with one consistent shape. Controllers
// translate the error code into an HTTP status at the edge.

export type ErrorCode =
  | 'VALIDATION_ERROR' // bad/invalid input -> 400, may carry a field name
  | 'AUTHENTICATION_ERROR' // not signed in / invalid / expired session -> 401
  | 'AUTHORIZATION_ERROR' // signed in but role/ownership forbids -> 403
  | 'NOT_FOUND' // target row does not exist -> 404
  | 'INTERNAL_ERROR'; // unexpected -> 500, generic message to client

export interface AppError {
  code: ErrorCode;
  message: string; // safe, human-readable category message
  field?: string; // identifies the offending field for VALIDATION_ERROR
  details?: unknown; // server-only; stripped before sending to the client
}

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; error: AppError };

export const ok = <T>(data: T): Result<T> => ({ ok: true, data });

export const err = (error: AppError): Result<never> => ({ ok: false, error });

// Maps an ErrorCode to its HTTP status. Centralized so controllers stay thin.
export const HTTP_STATUS_BY_CODE: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  AUTHENTICATION_ERROR: 401,
  AUTHORIZATION_ERROR: 403,
  NOT_FOUND: 404,
  INTERNAL_ERROR: 500,
};
