// src/errors/logger.ts
// Server-side error logging. Records full error detail in the server logs only;
// it never sends anything to the client. Client-facing messages stay generic.

export function logError(scope: string, error: unknown): void {
  // eslint-disable-next-line no-console
  console.error(`[${scope}]`, error);
}
