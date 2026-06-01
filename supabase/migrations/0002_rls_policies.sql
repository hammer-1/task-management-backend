-- 0002_rls_policies.sql
-- Smart Internal Operations System — auto profile creation trigger, role helper, RLS policies.
-- Requirements: 2.1, 2.2 (auto profile + default role), 2.5 (only Admin updates roles),
-- 3.7 (database-layer RBAC backstop), 5.1, 5.2 (task read scoping),
-- 8.6, 8.7 (audit immutability by construction).

-- ============================================================================
-- Part 1: Automatic profile creation trigger (Req 2.1, 2.2)
-- ============================================================================

-- Ensures exactly one profile per auth.users account with the default 'User' role.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, role)
  values (new.id, 'User')                  -- Req 2.2 default role
  on conflict (id) do nothing;             -- Req 2.1 exactly one
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- Part 2: RLS enablement, role helper, and policies (Req 3.7, 5.1, 5.2, 8.6, 8.7)
-- ============================================================================

alter table public.profiles   enable row level security;
alter table public.tasks      enable row level security;
alter table public.audit_logs enable row level security;

-- Helper: current user's role, evaluated without triggering profiles RLS.
create or replace function public.current_role()
returns text
language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

-- ---------- profiles ----------
-- Authenticated users read their own profile; Admin reads all.
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or public.current_role() = 'Admin');

-- Only Admin may change roles (Req 2.4, 2.5, 3.2, 3.5).
create policy profiles_update_admin on public.profiles for update
  using (public.current_role() = 'Admin')
  with check (public.current_role() = 'Admin');

-- ---------- tasks ----------
-- SELECT scope: Admin/Manager see all; User sees own/assigned (Req 5.1, 5.2).
create policy tasks_select on public.tasks for select
  using (
    public.current_role() in ('Admin', 'Manager')
    or created_by = auth.uid()
    or assigned_to = auth.uid()
  );

-- INSERT: any valid role; creator must be self (Req 3.2-3.4).
create policy tasks_insert on public.tasks for insert
  with check (
    created_by = auth.uid()
    and public.current_role() in ('Admin', 'Manager', 'User')
  );

-- UPDATE: Admin/Manager any; User only own/assigned (Req 3.3, 3.4, 6.7).
create policy tasks_update on public.tasks for update
  using (
    public.current_role() in ('Admin', 'Manager')
    or created_by = auth.uid()
    or assigned_to = auth.uid()
  )
  with check (
    public.current_role() in ('Admin', 'Manager')
    or created_by = auth.uid()
    or assigned_to = auth.uid()
  );

-- DELETE: Admin/Manager any; User only own/assigned (Req 7.1-7.3).
create policy tasks_delete on public.tasks for delete
  using (
    public.current_role() in ('Admin', 'Manager')
    or created_by = auth.uid()
    or assigned_to = auth.uid()
  );

-- ---------- audit_logs ----------
-- Read scope: Admin/Manager read all; Users read entries they generated (Req 8.5).
create policy audit_select on public.audit_logs for select
  using (
    public.current_role() in ('Admin', 'Manager')
    or changed_by = auth.uid()
  );

-- INSERT: an authenticated user may append an entry stamped with their own id.
-- Writes happen only inside a Task_Service operation (Req 8.1-8.4, 8.8).
create policy audit_insert on public.audit_logs for insert
  with check (changed_by = auth.uid());

-- Immutability: there are intentionally NO update or delete policies on
-- audit_logs, so existing entries can never be modified or removed by any
-- application role (Req 8.6, 8.7).
