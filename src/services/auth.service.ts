// src/services/auth.service.ts
// Auth_Service — the only place the backend talks to Supabase Auth.
//
//  - login(): verifies credentials via signInWithPassword and returns the
//    session tokens plus the resolved actor. The controller sets the cookies.
//  - resolveActor(): given an access token, validates it with Supabase and
//    loads the user's role from `profiles`. Used by the auth middleware.
//  - refresh(): exchanges a refresh token for a new session (transparent
//    token refresh handled server-side).

import type { Actor, Role } from '../types/domain.js';
import { ok, err, type Result } from '../types/result.js';
import { authenticationError, internalError } from '../errors/app-error.js';
import { logError } from '../errors/logger.js';
import { createAnonClient, createScopedClient } from '../data/supabase/client.js';

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResult {
  actor: Actor;
  tokens: SessionTokens;
}

// Load the role for a user id using a token-scoped client (RLS lets a user read
// their own profile). A missing profile yields role: null.
async function loadRole(
  accessToken: string,
  userId: string,
): Promise<Role | null> {
  const db = createScopedClient(accessToken);
  const { data } = await db
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle();
  return (data?.role ?? null) as Role | null;
}

export async function login(
  email: string,
  password: string,
): Promise<Result<LoginResult>> {
  try {
    const supabase = createAnonClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    // Generic, non-revealing message regardless of which field was wrong.
    if (error || !data.session || !data.user) {
      return err(authenticationError('Invalid email or password'));
    }

    const role = await loadRole(data.session.access_token, data.user.id);

    return ok({
      actor: {
        userId: data.user.id,
        email: data.user.email ?? email,
        role,
      },
      tokens: {
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
      },
    });
  } catch (error) {
    logError('auth.login', error);
    return err(internalError());
  }
}

// Validate an access token and resolve the actor. Returns AUTHENTICATION_ERROR
// when the token is missing or invalid.
export async function resolveActor(
  accessToken: string,
): Promise<Result<Actor>> {
  try {
    const supabase = createScopedClient(accessToken);
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(accessToken);

    if (error || !user) {
      return err(authenticationError('Not authenticated'));
    }

    const role = await loadRole(accessToken, user.id);
    return ok({ userId: user.id, email: user.email ?? '', role });
  } catch (error) {
    logError('auth.resolveActor', error);
    return err(internalError('Could not resolve the current session'));
  }
}

// Exchange a refresh token for a fresh session. Used by the middleware when the
// access token has expired.
export async function refresh(
  refreshToken: string,
): Promise<Result<LoginResult>> {
  try {
    const supabase = createAnonClient();
    const { data, error } = await supabase.auth.refreshSession({
      refresh_token: refreshToken,
    });

    if (error || !data.session || !data.user) {
      return err(authenticationError('Session expired'));
    }

    const role = await loadRole(data.session.access_token, data.user.id);

    return ok({
      actor: {
        userId: data.user.id,
        email: data.user.email ?? '',
        role,
      },
      tokens: {
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
      },
    });
  } catch (error) {
    logError('auth.refresh', error);
    return err(internalError());
  }
}

// Best-effort sign-out. The session lives in cookies; clearing them is the
// controller's job. We also tell Supabase to revoke the token.
export async function logout(accessToken: string): Promise<Result<true>> {
  try {
    const supabase = createScopedClient(accessToken);
    await supabase.auth.signOut();
    return ok(true);
  } catch (error) {
    logError('auth.logout', error);
    // Even if revocation fails, the controller still clears cookies.
    return ok(true);
  }
}
