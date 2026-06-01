// src/middleware/authenticate.ts
// Auth middleware — the security boundary for every protected route.
//
// Flow per request:
//   1. Read the access token from the httpOnly cookie.
//   2. Validate it; resolve the actor (user + role).
//   3. If the access token is missing/expired but a refresh token exists, try
//      to refresh transparently and re-set the cookies (the client never knows).
//   4. Attach req.actor and req.supabase (a client scoped to the valid token,
//      so RLS applies to all downstream queries).
//   5. On failure, clear cookies and return 401.

import type { Request, Response, NextFunction } from 'express';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  accessTokenCookieOptions,
  refreshTokenCookieOptions,
  clearCookieOptions,
} from '../config/cookies.js';
import { createScopedClient } from '../data/supabase/client.js';
import { resolveActor, refresh } from '../services/auth.service.js';
import { sendError } from '../http/respond.js';
import { authenticationError } from '../errors/app-error.js';

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const accessToken: string | undefined = req.cookies?.[ACCESS_TOKEN_COOKIE];
  const refreshToken: string | undefined = req.cookies?.[REFRESH_TOKEN_COOKIE];

  // 1) Try the access token if present.
  if (accessToken) {
    const actorResult = await resolveActor(accessToken);
    if (actorResult.ok) {
      req.actor = actorResult.data;
      req.supabase = createScopedClient(accessToken);
      next();
      return;
    }
  }

  // 2) Access token missing/invalid — attempt a transparent refresh.
  if (refreshToken) {
    const refreshed = await refresh(refreshToken);
    if (refreshed.ok) {
      const { tokens, actor } = refreshed.data;
      res.cookie(
        ACCESS_TOKEN_COOKIE,
        tokens.accessToken,
        accessTokenCookieOptions,
      );
      res.cookie(
        REFRESH_TOKEN_COOKIE,
        tokens.refreshToken,
        refreshTokenCookieOptions,
      );
      req.actor = actor;
      req.supabase = createScopedClient(tokens.accessToken);
      next();
      return;
    }
  }

  // 3) No valid session — clear cookies and reject.
  res.clearCookie(ACCESS_TOKEN_COOKIE, clearCookieOptions);
  res.clearCookie(REFRESH_TOKEN_COOKIE, clearCookieOptions);
  sendError(res, authenticationError('Not authenticated'));
}
