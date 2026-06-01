// src/services/authorization.service.ts
// Authorization_Service — a pure, side-effect-free decision component. It
// evaluates the requesting actor's role (and, for `User`, row-level ownership)
// against an operation and returns a permit/deny Result.
//
// Authorization is enforced twice and independently: this in-process service
// returns precise, code-bearing errors (AUTHORIZATION_ERROR, distinct from
// NOT_FOUND and VALIDATION_ERROR), and Supabase RLS is the authoritative
// database backstop.

import type { Actor, Task } from '../types/domain.js';
import { ok, err, type Result } from '../types/result.js';
import { authorizationError } from '../errors/app-error.js';

export type Operation =
  | 'profile.manage'
  | 'role.assign'
  | 'task.create'
  | 'task.read'
  | 'task.update'
  | 'task.delete'
  | 'task.assign'
  | 'task.list';

// Operations reserved for Admin only — Manager and User are denied these.
const ADMIN_ONLY_OPERATIONS: ReadonlySet<Operation> = new Set<Operation>([
  'profile.manage',
  'role.assign',
]);

// Row-scoped task operations whose access depends on ownership for a `User`.
const ROW_SCOPED_OPERATIONS: ReadonlySet<Operation> = new Set<Operation>([
  'task.read',
  'task.update',
  'task.delete',
]);

// Operation-level authorization (no specific row in scope).
export function authorize(actor: Actor, op: Operation): Result<true> {
  if (actor.role === null) {
    return err(authorizationError('No valid role'));
  }
  if (actor.role === 'Admin') {
    return ok(true);
  }
  // Manager and User are denied the Admin-only profile/role operations;
  // every task.* operation is permitted at the operation level.
  if (ADMIN_ONLY_OPERATIONS.has(op)) {
    return err(
      authorizationError('You are not allowed to perform this operation'),
    );
  }
  return ok(true);
}

// Row-scoped authorization for a specific task.
export function authorizeTask(
  actor: Actor,
  op: Operation,
  task: Task,
): Result<true> {
  if (actor.role === null) {
    return err(authorizationError('No valid role'));
  }
  if (actor.role === 'Admin' || actor.role === 'Manager') {
    return ok(true);
  }
  if (!ROW_SCOPED_OPERATIONS.has(op)) {
    return authorize(actor, op);
  }
  // A `User` may only act on a task they created or are assigned to.
  const isOwner =
    task.createdBy === actor.userId || task.assignedTo === actor.userId;
  if (!isOwner) {
    return err(authorizationError('You are not allowed to access this task'));
  }
  return ok(true);
}
