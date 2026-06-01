// src/http/validate.ts
// Helper to parse a request payload with a Zod schema and convert a failure
// into a VALIDATION_ERROR whose `field` is the first offending path/message.
// Returns a Result so controllers can short-circuit without throwing.

import type { ZodType, ZodError } from 'zod';
import { err, ok, type Result } from '../types/result.js';
import { validationError } from '../errors/app-error.js';

function firstField(error: ZodError): string | undefined {
  const issue = error.issues[0];
  return (issue?.path?.[0] as string | undefined) ?? issue?.message;
}

export function parseInput<T>(schema: ZodType<T>, raw: unknown): Result<T> {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return err(validationError('Invalid input', firstField(parsed.error)));
  }
  return ok(parsed.data);
}
