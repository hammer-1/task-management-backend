// src/services/task.service.ts
// Task_Service — the core service. Besides task CRUD it SEQUENCES the matching
// audit_logs write within the same request for create, update, and delete.
//
// This is a deliberate MVP simplification: the task mutation and the audit
// insert run one after the other, NOT inside a single atomic transaction. Under
// normal operation every task change produces a matching audit entry; if the
// audit insert fails it is logged and surfaced as INTERNAL_ERROR.
//
// Row-level authorization for read/update/delete is delegated to authorizeTask,
// which distinguishes "exists but forbidden" (AUTHORIZATION_ERROR) from "does
// not exist" (NOT_FOUND).

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Actor, Task, TaskStatus } from '../types/domain.js';
import { ok, err, type Result } from '../types/result.js';
import { notFoundError, internalError } from '../errors/app-error.js';
import { logError } from '../errors/logger.js';
import { taskRepository } from '../data/task.repository.js';
import { authorizeTask } from './authorization.service.js';
import { record } from './audit.service.js';

export interface CreateTaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  assignedTo?: string | null;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  assignedTo?: string | null;
}

export interface ListTasksFilter {
  status?: TaskStatus;
}

function toAuditState(task: Task): Record<string, unknown> {
  return task as unknown as Record<string, unknown>;
}

export async function create(
  db: SupabaseClient,
  actor: Actor,
  input: CreateTaskInput,
): Promise<Result<Task>> {
  const inserted = await taskRepository.insert(db, {
    title: input.title,
    description: input.description ?? null,
    status: input.status ?? 'To Do',
    assignedTo: input.assignedTo ?? null,
    createdBy: actor.userId,
  });
  if (!inserted.ok) {
    return inserted;
  }

  const task = inserted.data;

  const audit = await record(db, {
    taskId: task.id,
    action: 'create',
    previousState: null,
    newState: toAuditState(task),
    changedBy: actor.userId,
  });
  if (!audit.ok) {
    logError('task.create.audit', audit.error);
    return err(internalError('Could not record the change'));
  }

  return ok(task);
}

export async function list(
  db: SupabaseClient,
  filter?: ListTasksFilter,
): Promise<Result<Task[]>> {
  return taskRepository.list(db, filter);
}

export async function getById(
  db: SupabaseClient,
  actor: Actor,
  taskId: string,
): Promise<Result<Task>> {
  const found = await taskRepository.getById(db, taskId);
  if (!found.ok) {
    return found;
  }
  if (found.data === null) {
    return err(notFoundError('Task not found'));
  }

  const task = found.data;
  const authz = authorizeTask(actor, 'task.read', task);
  if (!authz.ok) {
    return authz;
  }
  return ok(task);
}

export async function update(
  db: SupabaseClient,
  actor: Actor,
  taskId: string,
  input: UpdateTaskInput,
): Promise<Result<Task>> {
  const found = await taskRepository.getById(db, taskId);
  if (!found.ok) {
    return found;
  }
  if (found.data === null) {
    return err(notFoundError('Task not found'));
  }

  const prev = found.data;
  const authz = authorizeTask(actor, 'task.update', prev);
  if (!authz.ok) {
    return authz;
  }

  const updatedResult = await taskRepository.update(db, taskId, {
    ...input,
    updatedAt: new Date(),
  });
  if (!updatedResult.ok) {
    return updatedResult;
  }
  if (updatedResult.data === null) {
    return err(notFoundError('Task not found'));
  }

  const updated = updatedResult.data;

  const audit = await record(db, {
    taskId,
    action: 'update',
    previousState: toAuditState(prev),
    newState: toAuditState(updated),
    changedBy: actor.userId,
  });
  if (!audit.ok) {
    logError('task.update.audit', audit.error);
    return err(internalError('Could not record the change'));
  }

  return ok(updated);
}

export async function remove(
  db: SupabaseClient,
  actor: Actor,
  taskId: string,
): Promise<Result<{ id: string }>> {
  const found = await taskRepository.getById(db, taskId);
  if (!found.ok) {
    return found;
  }
  if (found.data === null) {
    return err(notFoundError('Task not found'));
  }

  const task = found.data;
  const authz = authorizeTask(actor, 'task.delete', task);
  if (!authz.ok) {
    return authz;
  }

  const removed = await taskRepository.remove(db, taskId);
  if (!removed.ok) {
    return removed;
  }

  const audit = await record(db, {
    taskId,
    action: 'delete',
    previousState: toAuditState(task),
    newState: null,
    changedBy: actor.userId,
  });
  if (!audit.ok) {
    logError('task.remove.audit', audit.error);
    return err(internalError('Could not record the change'));
  }

  return ok({ id: taskId });
}

export async function listAudit(
  db: SupabaseClient,
  actor: Actor,
  taskId: string,
): Promise<Result<import('../types/domain.js').AuditLogEntry[]>> {
  // Reuse the read-authorization path: the caller must be able to read the task
  // to read its history. RLS also scopes audit rows independently.
  const access = await getById(db, actor, taskId);
  if (!access.ok) {
    return access;
  }
  const { listForTask } = await import('./audit.service.js');
  return listForTask(db, taskId);
}
