// src/data/audit.repository.ts
// DATA-ACCESS LAYER — the only place audit_logs rows are read/written.
//
// Append + read only (no update/delete surface — entries are immutable by
// construction; the database enforces this via a SELECT/INSERT-only RLS policy
// set). Receives a request-scoped client, maps snake_case <-> camelCase, and
// translates DB errors via mapDbError.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { AuditAction, AuditLogEntry } from '../types/domain.js';
import { ok, err, type Result } from '../types/result.js';
import { mapDbError } from '../errors/map-db-error.js';

interface AuditLogRow {
  id: string;
  task_id: string;
  changed_by: string;
  action: AuditAction;
  previous_state: Record<string, unknown> | null;
  new_state: Record<string, unknown> | null;
  created_at: string;
}

function mapRowToAudit(row: AuditLogRow): AuditLogEntry {
  return {
    id: row.id,
    taskId: row.task_id,
    changedBy: row.changed_by,
    action: row.action,
    previousState: row.previous_state,
    newState: row.new_state,
    createdAt: row.created_at,
  };
}

export interface InsertAuditEntry {
  taskId: string;
  changedBy: string;
  action: AuditAction;
  previousState: Record<string, unknown> | null;
  newState: Record<string, unknown> | null;
}

export const auditRepository = {
  async insert(
    db: SupabaseClient,
    entry: InsertAuditEntry,
  ): Promise<Result<AuditLogEntry>> {
    const { data, error } = await db
      .from('audit_logs')
      .insert({
        task_id: entry.taskId,
        changed_by: entry.changedBy,
        action: entry.action,
        previous_state: entry.previousState,
        new_state: entry.newState,
      })
      .select('*')
      .single();

    if (error) {
      return err(mapDbError(error));
    }
    return ok(mapRowToAudit(data as AuditLogRow));
  },

  async listForTask(
    db: SupabaseClient,
    taskId: string,
  ): Promise<Result<AuditLogEntry[]>> {
    const { data, error } = await db
      .from('audit_logs')
      .select('*')
      .eq('task_id', taskId)
      .order('created_at', { ascending: false });

    if (error) {
      return err(mapDbError(error));
    }
    const rows = (data ?? []) as AuditLogRow[];
    return ok(rows.map(mapRowToAudit));
  },
};
