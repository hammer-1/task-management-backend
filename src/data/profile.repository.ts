// src/data/profile.repository.ts
// DATA-ACCESS LAYER — the only place profile rows are read/written.
//
// Receives a request-scoped Supabase client (RLS applies), maps snake_case rows
// to the camelCase Profile type, and translates DB errors via mapDbError. No
// authorization logic — the service decides NOT_FOUND vs forbidden.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Profile, Role } from '../types/domain.js';
import { ok, err, type Result } from '../types/result.js';
import { mapDbError } from '../errors/map-db-error.js';

interface ProfileRow {
  id: string;
  role: Role;
  created_at: string;
}

function mapRowToProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    role: row.role,
    createdAt: row.created_at,
  };
}

export const profileRepository = {
  async list(db: SupabaseClient): Promise<Result<Profile[]>> {
    const { data, error } = await db
      .from('profiles')
      .select('id, role, created_at');

    if (error) {
      return err(mapDbError(error));
    }
    const rows = (data ?? []) as ProfileRow[];
    return ok(rows.map(mapRowToProfile));
  },

  async getById(
    db: SupabaseClient,
    id: string,
  ): Promise<Result<Profile | null>> {
    const { data, error } = await db
      .from('profiles')
      .select('id, role, created_at')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      return err(mapDbError(error));
    }
    return ok(data ? mapRowToProfile(data as ProfileRow) : null);
  },

  async updateRole(
    db: SupabaseClient,
    id: string,
    role: Role,
  ): Promise<Result<Profile | null>> {
    const { data, error } = await db
      .from('profiles')
      .update({ role })
      .eq('id', id)
      .select('id, role, created_at')
      .maybeSingle();

    if (error) {
      return err(mapDbError(error));
    }
    return ok(data ? mapRowToProfile(data as ProfileRow) : null);
  },
};
