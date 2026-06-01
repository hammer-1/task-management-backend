// src/controllers/profile.controller.ts
// CONTROLLER — profile/role endpoints (Admin-only management). Validate input
// -> authorize -> delegate to the Profile_Service with the request-scoped
// client -> send Result. RLS is the database backstop.

import type { Request, Response } from 'express';
import { sendResult, sendError } from '../http/respond.js';
import { parseInput } from '../http/validate.js';
import { validationError } from '../errors/app-error.js';
import { authorize } from '../services/authorization.service.js';
import * as profileService from '../services/profile.service.js';
import { assignRoleSchema } from '../validation/profile.schema.js';

// GET /api/profiles  (Admin)
export async function listProfiles(
  req: Request,
  res: Response,
): Promise<void> {
  const authz = authorize(req.actor!, 'profile.manage');
  if (!authz.ok) {
    sendError(res, authz.error);
    return;
  }
  const result = await profileService.listProfiles(req.supabase!);
  sendResult(res, result);
}

// GET /api/profiles/:id  (Admin or self via RLS)
export async function getProfile(req: Request, res: Response): Promise<void> {
  const id = req.params.id;
  if (!id) {
    sendError(res, validationError('Invalid input', 'id'));
    return;
  }
  const result = await profileService.getProfile(req.supabase!, id);
  sendResult(res, result);
}

// PATCH /api/profiles/:id/role  (Admin only)
export async function assignRole(req: Request, res: Response): Promise<void> {
  const id = req.params.id;
  if (!id) {
    sendError(res, validationError('Invalid input', 'id'));
    return;
  }
  const parsed = parseInput(assignRoleSchema, req.body);
  if (!parsed.ok) {
    sendError(res, parsed.error);
    return;
  }

  const authz = authorize(req.actor!, 'role.assign');
  if (!authz.ok) {
    sendError(res, authz.error);
    return;
  }

  const result = await profileService.assignRole(
    req.supabase!,
    id,
    parsed.data.role,
  );
  sendResult(res, result);
}
