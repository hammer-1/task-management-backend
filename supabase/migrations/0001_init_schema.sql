-- 0001_init_schema.sql
-- Smart Internal Operations System — initial schema, constraints, FK actions, indexes.
-- Requirements: 9.1-9.10 (data model & indexing), 2.3 (role values), 2.6 (profile FK to identity store).

-- profiles: extends auth.users with a role (Req 9.1, 2.1, 2.3, 2.6)
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,  -- Req 2.6, 9.1
  role        text not null default 'User'
               check (role in ('Admin', 'Manager', 'User')),       -- Req 2.3
  created_at  timestamptz not null default now()
);

-- tasks (Req 9.2, 9.7)
create table public.tasks (
  id           uuid primary key default gen_random_uuid(),
  title        text not null
                check (char_length(btrim(title)) between 1 and 200), -- Req 4.4, 9.2
  description  text
                check (description is null or char_length(description) <= 2000), -- Req 9.2
  status       text not null default 'To Do'
                check (status in ('To Do', 'In Progress', 'Done')),  -- Req 9.7
  -- Removing a referenced profile must not orphan a task; SET NULL keeps
  -- referential integrity for the optional assignee (Req 9.8).
  assigned_to  uuid references public.profiles (id) on delete set null,
  -- Creator is required; RESTRICT prevents deleting a profile that still owns
  -- tasks, so no task references a non-existent creator (Req 9.8, 9.9).
  created_by   uuid not null references public.profiles (id) on delete restrict,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- audit_logs (Req 9.3). NO FK from task_id to tasks, so rows are retained after
-- the task is deleted (Req 9.10, 8.3). task_id is a plain uuid reference (Req 8.5).
create table public.audit_logs (
  id              uuid primary key default gen_random_uuid(),
  task_id         uuid not null,                                   -- Req 8.5, 9.10
  changed_by      uuid not null references public.profiles (id) on delete restrict,
  action          text not null check (action in ('create', 'update', 'delete')),
  previous_state  jsonb,                                           -- null for create
  new_state       jsonb,                                           -- null for delete
  created_at      timestamptz not null default now()               -- Req 8.4
);

-- Indexes (Req 9.4, 9.5, 9.6)
create index idx_tasks_status       on public.tasks (status);        -- Req 9.4
create index idx_tasks_assigned_to  on public.tasks (assigned_to);   -- Req 9.5
create index idx_audit_logs_task_id on public.audit_logs (task_id);  -- Req 9.6
