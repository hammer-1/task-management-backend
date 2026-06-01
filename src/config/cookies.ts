// src/config/cookies.ts
// Central cookie names and options. The backend stores the Supabase session as
// two httpOnly cookies so client JavaScript can never read the tokens (XSS
// protection). The refresh cookie is the more sensitive of the two.

import type { CookieOptions } from 'express';
import { env } from './env.js';

export const ACCESS_TOKEN_COOKIE = 'sb-access-token';
export const REFRESH_TOKEN_COOKIE = 'sb-refresh-token';

// Base options shared by both cookies. httpOnly keeps them out of JS; Secure +
// SameSite are driven by env so dev (http, lax) and prod (https, none) both work.
const baseOptions: CookieOptions = {
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: env.COOKIE_SAMESITE,
  path: '/',
};

// Access token: short-lived; sent on every API call.
export const accessTokenCookieOptions: CookieOptions = {
  ...baseOptions,
  // ~1 hour; the actual JWT expiry is authoritative, this just bounds storage.
  maxAge: 60 * 60 * 1000,
};

// Refresh token: longer-lived; used to mint new access tokens.
export const refreshTokenCookieOptions: CookieOptions = {
  ...baseOptions,
  // ~30 days.
  maxAge: 30 * 24 * 60 * 60 * 1000,
};

// Options used when clearing a cookie must match path/sameSite/secure.
export const clearCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: env.COOKIE_SAMESITE,
  path: '/',
};
