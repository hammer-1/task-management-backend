// src/controllers/auth.controller.ts
// CONTROLLER — auth endpoints. Thin: parse input, call the auth service, set or
// clear cookies, send the Result. No business logic here.

import type { Request, Response } from 'express';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  accessTokenCookieOptions,
  refreshTokenCookieOptions,
  clearCookieOptions,
} from '../config/cookies.js';
import { sendResult, sendError } from '../http/respond.js';
import { parseInput } from '../http/validate.js';
import { loginSchema } from '../validation/auth.schema.js';
import { ok } from '../types/result.js';
import * as authService from '../services/auth.service.js';

export async function login(req: Request, res: Response): Promise<void> {
  const parsed = parseInput(loginSchema, req.body);
  if (!parsed.ok) {
    sendError(res, parsed.error);
    return;
  }

  const result = await authService.login(
    parsed.data.email,
    parsed.data.password,
  );
  if (!result.ok) {
    sendError(res, result.error);
    return;
  }

  const { tokens, actor } = result.data;
  res.cookie(ACCESS_TOKEN_COOKIE, tokens.accessToken, accessTokenCookieOptions);
  res.cookie(
    REFRESH_TOKEN_COOKIE,
    tokens.refreshToken,
    refreshTokenCookieOptions,
  );

  sendResult(res, ok(actor));
}

// POST /api/auth/logout — revoke the session and clear cookies.
export async function logout(req: Request, res: Response): Promise<void> {
  const accessToken: string | undefined = req.cookies?.[ACCESS_TOKEN_COOKIE];
  if (accessToken) {
    await authService.logout(accessToken);
  }
  res.clearCookie(ACCESS_TOKEN_COOKIE, clearCookieOptions);
  res.clearCookie(REFRESH_TOKEN_COOKIE, clearCookieOptions);
  sendResult(res, ok(true));
}

// GET /api/auth/me — return the actor resolved by the auth middleware.
export async function me(req: Request, res: Response): Promise<void> {
  // authenticate middleware guarantees req.actor is set.
  sendResult(res, ok(req.actor!));
}
