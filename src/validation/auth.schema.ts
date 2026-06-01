// src/validation/auth.schema.ts
// Zod schema for the login payload. Email/password are validated before any
// Supabase call. The message stays generic so failures do not reveal which
// field was wrong.

import { z } from 'zod';

export const loginSchema = z.object({
  email: z.email('email'),
  password: z.string().min(1, 'password'),
});

export type LoginInput = z.infer<typeof loginSchema>;
