// src/http/types.ts
// Augments Express's Request with the fields our auth middleware attaches:
//   - actor: the resolved, authenticated caller
//   - supabase: a request-scoped Supabase client bound to the caller's JWT
//     (so RLS applies). Controllers/services use req.supabase for all queries.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Actor } from '../types/domain.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      actor?: Actor;
      supabase?: SupabaseClient;
    }
  }
}

export {};
