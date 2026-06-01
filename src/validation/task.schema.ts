// src/validation/task.schema.ts
// Zod schemas for task input. Field-level messages carry the offending field
// name, which the controller copies into AppError.field so validation errors
// identify the invalid input.

import { z } from 'zod';

export const taskStatusSchema = z.enum(['To Do', 'In Progress', 'Done']);

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'title').max(200, 'title'),
  description: z.string().max(2000).optional(),
  status: taskStatusSchema.optional(), // default applied in the service
  assignedTo: z.uuid().nullable().optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1, 'title').max(200, 'title').optional(),
  description: z.string().max(2000).nullable().optional(),
  status: taskStatusSchema.optional(),
  assignedTo: z.uuid().nullable().optional(),
});

export const listFilterSchema = z.object({
  status: taskStatusSchema.optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListFilterInput = z.infer<typeof listFilterSchema>;
