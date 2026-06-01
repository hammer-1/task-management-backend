// src/data/supabase/client.ts
// The ONLY place Supabase clients are constructed. Two factories:
//
//  1. createAnonClient()  — anon key, no user session. Used only for the login
//     call (signInWithPassword) where there is no token yet.
//
//  2. createScopedClient(accessToken) — anon key PLUS the signed-in user's JWT
//     attached as the Authorization header. This is the heart of the design:
//     because the user's token rides along, `auth.uid()` inside Postgres
//     resolves to that user and Row Level Security applies to every query.
//     We deliberately NEVER use the service-role key for user-facing
//     operations, so RLS is always the database-layer backstop.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from '../../config/env.js';

// A plain anon client. No session is persisted (the backend is stateless;
// sessions live in cookies on the client side).
export function createAnonClient(): SupabaseClient {
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

// A request-scoped client bound to the caller's access token. Every PostgREST
// request carries the user's JWT, so RLS evaluates policies as that user.
export function createScopedClient(accessToken: string): SupabaseClient {
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    global: {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
