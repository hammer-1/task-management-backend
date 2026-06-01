// src/services/profile.service.ts
// Profile_Service. Reads the profile list / a single profile and persists role
// assignments. Authorization (only Admin may manage roles) is enforced by the
// controller plus Supabase RLS; this service focuses on persistence semantics
// and NOT_FOUND mapping.
//
// Role assignment is a single update statement: it either succeeds or has no
// effect, so a failed persist leaves the prior role unchanged. On failure the
// service returns an error and never reports success.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Profile, Role } from '../types/domain.js';
import { ok, err, type Result } from '../types/result.js';
import { notFoundError } from '../errors/app-error.js';
import { profileRepository } from '../data/profile.repository.js';

export async function listProfiles(
  db: SupabaseClient,
): Promise<Result<Profile[]>> {
  return profileRepository.list(db);
}

export async function getProfile(
  db: SupabaseClient,
  profileId: string,
): Promise<Result<Profile>> {
  const result = await profileRepository.getById(db, profileId);
  if (!result.ok) {
    return result;
  }
  if (result.data === null) {
    return err(notFoundError('Profile not found'));
  }
  return ok(result.data);
}

export async function assignRole(
  db: SupabaseClient,
  targetUserId: string,
  role: Role,
): Promise<Result<Profile>> {
  const result = await profileRepository.updateRole(db, targetUserId, role);
  if (!result.ok) {
    return result;
  }
  if (result.data === null) {
    return err(notFoundError('Profile not found'));
  }
  return ok(result.data);
}
