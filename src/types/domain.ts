// src/types/domain.ts
// Shared domain types — the single source of truth across all backend layers.
// These intentionally mirror the database schema's logical shape while exposing
// camelCase names to the rest of the application.

export type Role = 'Admin' | 'Manager' | 'User';

export type TaskStatus = 'To Do' | 'In Progress' | 'Done';

export type AuditAction = 'create' | 'update' | 'delete';

export interface Profile {
  id: string;
  role: Role;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  assignedTo: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  taskId: string;
  changedBy: string;
  action: AuditAction;
  previousState: Record<string, unknown> | null;
  newState: Record<string, unknown> | null;
  createdAt: string;
}

// The authenticated caller resolved from the session cookie by auth middleware.
export interface Actor {
  userId: string;
  email: string;
  role: Role | null; // null => account has no usable role yet
}
