// src/services/audit.service.ts
// Audit_Service — append + read only. There is intentionally NO update or
// delete surface; audit entries are immutable by construction and the database
// enforces this (SELECT/INSERT policies only).
//
// `record` is called by the Task_Service within the same request as the task
// mutation it describes. `listForTask` is the read surface for an audit-history
// view; RLS scopes the returned rows.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { AuditAction, AuditLogEntry } from '../types/domain.js';
import type { Result } from '../types/result.js';
import { auditRepository } from '../data/audit.repository.js';

export interface RecordAuditInput {
  taskId: string;
  action: AuditAction;
  previousState: Record<string, unknown> | null;
  newState: Record<string, unknown> | null;
  changedBy: string;
}

export async function record(
  db: SupabaseClient,
  input: RecordAuditInput,
): Promise<Result<AuditLogEntry>> {
  return auditRepository.insert(db, {
    taskId: input.taskId,
    changedBy: input.changedBy,
    action: input.action,
    previousState: input.previousState,
    newState: input.newState,
  });
}

export async function listForTask(
  db: SupabaseClient,
  taskId: string,
): Promise<Result<AuditLogEntry[]>> {
  return auditRepository.listForTask(db, taskId);
}
