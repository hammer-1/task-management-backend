// src/validation/profile.schema.ts
// Zod schema for role assignment. The role enum rejects any value outside
// Admin/Manager/User and identifies the `role` field on failure.

import { z } from 'zod';

export const assignRoleSchema = z.object({
  role: z.enum(['Admin', 'Manager', 'User']),
});

export type AssignRoleInput = z.infer<typeof assignRoleSchema>;
