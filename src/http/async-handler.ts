// src/http/async-handler.ts
// Wraps an async Express handler so any thrown/rejected error is forwarded to
// the error middleware instead of crashing the process or hanging the request.

import type { Request, Response, NextFunction, RequestHandler } from 'express';

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}
