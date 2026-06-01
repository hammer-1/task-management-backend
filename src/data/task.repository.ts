// src/data/task.repository.ts
// DATA-ACCESS LAYER — the only place task rows are read/written.
//
// Each method receives a request-scoped Supabase client (RLS applies to the
// caller), runs the query, maps between snake_case columns and the camelCase
// Task domain type, and translates DB errors via mapDbError. No authorization
// logic lives here — services decide NOT_FOUND vs forbidden.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Task, TaskStatus } from '../types/domain.js';
import { ok, err, type Result } from '../types/result.js';
import { mapDbError } from '../errors/map-db-error.js';

interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  assigned_to: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

function mapRowToTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    assignedTo: row.assigned_to,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface InsertTaskPayload {
  title: string;
  description: string | null;
  status: TaskStatus;
  assignedTo: string | null;
  createdBy: string;
}

export type UpdateTaskPayload = Partial<{
  title: string;
  description: string | null;
  status: TaskStatus;
  assignedTo: string | null;
}> & { updatedAt: Date | string };

export const taskRepository = {
  async insert(
    db: SupabaseClient,
    payload: InsertTaskPayload,
  ): Promise<Result<Task>> {
    const { data, error } = await db
      .from('tasks')
      .insert({
        title: payload.title,
        description: payload.description,
        status: payload.status,
        assigned_to: payload.assignedTo,
        created_by: payload.createdBy,
      })
      .select('*')
      .single();

    if (error) {
      return err(mapDbError(error));
    }
    return ok(mapRowToTask(data as TaskRow));
  },

  async update(
    db: SupabaseClient,
    id: string,
    payload: UpdateTaskPayload,
  ): Promise<Result<Task | null>> {
    const updates: Record<string, unknown> = {
      updated_at:
        payload.updatedAt instanceof Date
          ? payload.updatedAt.toISOString()
          : payload.updatedAt,
    };

    if (payload.title !== undefined) updates.title = payload.title;
    if (payload.description !== undefined)
      updates.description = payload.description;
    if (payload.status !== undefined) updates.status = payload.status;
    if (payload.assignedTo !== undefined)
      updates.assigned_to = payload.assignedTo;

    const { data, error } = await db
      .from('tasks')
      .update(updates)
      .eq('id', id)
      .select('*')
      .maybeSingle();

    if (error) {
      return err(mapDbError(error));
    }
    // No row matched -> ok(null); the service decides NOT_FOUND.
    return ok(data ? mapRowToTask(data as TaskRow) : null);
  },

  async remove(db: SupabaseClient, id: string): Promise<Result<true>> {
    const { error } = await db.from('tasks').delete().eq('id', id);
    if (error) {
      return err(mapDbError(error));
    }
    return ok(true);
  },

  async list(
    db: SupabaseClient,
    filter?: { status?: TaskStatus },
  ): Promise<Result<Task[]>> {
    // RLS scopes the rows to what the caller may read.
    let query = db.from('tasks').select('*');
    if (filter?.status) {
      query = query.eq('status', filter.status);
    }

    const { data, error } = await query.order('created_at', {
      ascending: false,
    });

    if (error) {
      return err(mapDbError(error));
    }
    const rows = (data ?? []) as TaskRow[];
    return ok(rows.map(mapRowToTask));
  },

  async getById(db: SupabaseClient, id: string): Promise<Result<Task | null>> {
    const { data, error } = await db
      .from('tasks')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      return err(mapDbError(error));
    }
    return ok(data ? mapRowToTask(data as TaskRow) : null);
  },
};
