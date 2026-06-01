// src/controllers/task.controller.ts
// CONTROLLER — task endpoints. Each handler: validate input -> authorize at the
// operation level -> delegate to the Task_Service using the request-scoped
// client (req.supabase) -> send the Result. Row-level authorization and the
// audit sequencing live in the service.

import type { Request, Response } from 'express';
import { sendResult, sendError } from '../http/respond.js';
import { parseInput } from '../http/validate.js';
import { validationError } from '../errors/app-error.js';
import { authorize } from '../services/authorization.service.js';
import * as taskService from '../services/task.service.js';
import {
  createTaskSchema,
  updateTaskSchema,
  listFilterSchema,
} from '../validation/task.schema.js';

// GET /api/tasks?status=...
export async function listTasks(req: Request, res: Response): Promise<void> {
  const parsed = parseInput(listFilterSchema, req.query);
  if (!parsed.ok) {
    sendError(res, parsed.error);
    return;
  }

  const authz = authorize(req.actor!, 'task.list');
  if (!authz.ok) {
    sendError(res, authz.error);
    return;
  }

  const result = await taskService.list(req.supabase!, parsed.data);
  sendResult(res, result);
}

// POST /api/tasks
export async function createTask(req: Request, res: Response): Promise<void> {
  const parsed = parseInput(createTaskSchema, req.body);
  if (!parsed.ok) {
    sendError(res, parsed.error);
    return;
  }

  const authz = authorize(req.actor!, 'task.create');
  if (!authz.ok) {
    sendError(res, authz.error);
    return;
  }

  const result = await taskService.create(req.supabase!, req.actor!, parsed.data);
  sendResult(res, result);
}

// GET /api/tasks/:id
export async function getTask(req: Request, res: Response): Promise<void> {
  const id = req.params.id;
  if (!id) {
    sendError(res, validationError('Invalid input', 'id'));
    return;
  }
  const result = await taskService.getById(req.supabase!, req.actor!, id);
  sendResult(res, result);
}

// PATCH /api/tasks/:id  (also used by drag-and-drop for status changes)
export async function updateTask(req: Request, res: Response): Promise<void> {
  const id = req.params.id;
  if (!id) {
    sendError(res, validationError('Invalid input', 'id'));
    return;
  }
  const parsed = parseInput(updateTaskSchema, req.body);
  if (!parsed.ok) {
    sendError(res, parsed.error);
    return;
  }
  const result = await taskService.update(
    req.supabase!,
    req.actor!,
    id,
    parsed.data,
  );
  sendResult(res, result);
}

// DELETE /api/tasks/:id
export async function deleteTask(req: Request, res: Response): Promise<void> {
  const id = req.params.id;
  if (!id) {
    sendError(res, validationError('Invalid input', 'id'));
    return;
  }
  const result = await taskService.remove(req.supabase!, req.actor!, id);
  sendResult(res, result);
}

// GET /api/tasks/:id/audit
export async function listTaskAudit(
  req: Request,
  res: Response,
): Promise<void> {
  const id = req.params.id;
  if (!id) {
    sendError(res, validationError('Invalid input', 'id'));
    return;
  }
  const result = await taskService.listAudit(req.supabase!, req.actor!, id);
  sendResult(res, result);
}
