-- supabase/seed.sql
-- Dummy / development seed data for the Smart Internal Operations System.
--
-- HOW TO RUN
--   Paste this whole file into the Supabase Dashboard -> SQL Editor and run it.
--   The SQL Editor runs with elevated privileges, which is required because the
--   script inserts into the `auth` schema to create login accounts.
--
-- PREREQUISITES
--   Migrations 0001_init_schema.sql and 0002_rls_policies.sql must already be
--   applied (the profiles / tasks / audit_logs tables and the handle_new_user
--   trigger must exist).
--
-- WHAT IT CREATES
--   3 login accounts (all share the password:  Password123! ):
--     admin@example.com    -> role Admin
--     manager@example.com  -> role Manager
--     user@example.com     -> role User
--   4 tasks across the three statuses, plus matching 'create' audit entries.
--
-- IDEMPOTENT
--   Re-running is safe: it upserts by fixed UUIDs and cleans the sample tasks
--   first. It will NOT duplicate users or tasks.

-- Fixed UUIDs so the script is repeatable and tasks can reference users/audit.
-- Users
--   Admin   : 11111111-1111-1111-1111-111111111111
--   Manager : 22222222-2222-2222-2222-222222222222
--   User    : 33333333-3333-3333-3333-333333333333

begin;

-- ---------------------------------------------------------------------------
-- 1) Auth accounts. The handle_new_user trigger creates a 'User' profile for
--    each new auth.users row automatically.
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_app_meta_data,
  raw_user_meta_data,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change
)
values
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111',
   'authenticated', 'authenticated', 'admin@example.com',
   extensions.crypt('Password123!', extensions.gen_salt('bf')),
   now(), now(), now(),
   '{"provider":"email","providers":["email"]}', '{}', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222',
   'authenticated', 'authenticated', 'manager@example.com',
   extensions.crypt('Password123!', extensions.gen_salt('bf')),
   now(), now(), now(),
   '{"provider":"email","providers":["email"]}', '{}', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-3333-3333-333333333333',
   'authenticated', 'authenticated', 'user@example.com',
   extensions.crypt('Password123!', extensions.gen_salt('bf')),
   now(), now(), now(),
   '{"provider":"email","providers":["email"]}', '{}', '', '', '', '')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 2) Email identities (required for email/password sign-in in current GoTrue).
-- ---------------------------------------------------------------------------
insert into auth.identities (
  id,
  user_id,
  provider_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
)
values
  (gen_random_uuid(), '11111111-1111-1111-1111-111111111111',
   '11111111-1111-1111-1111-111111111111',
   '{"sub":"11111111-1111-1111-1111-111111111111","email":"admin@example.com","email_verified":true}',
   'email', now(), now(), now()),
  (gen_random_uuid(), '22222222-2222-2222-2222-222222222222',
   '22222222-2222-2222-2222-222222222222',
   '{"sub":"22222222-2222-2222-2222-222222222222","email":"manager@example.com","email_verified":true}',
   'email', now(), now(), now()),
  (gen_random_uuid(), '33333333-3333-3333-3333-333333333333',
   '33333333-3333-3333-3333-333333333333',
   '{"sub":"33333333-3333-3333-3333-333333333333","email":"user@example.com","email_verified":true}',
   'email', now(), now(), now())
on conflict (provider_id, provider) do nothing;

-- ---------------------------------------------------------------------------
-- 3) Profiles + roles. The trigger may have already created these as 'User';
--    upsert so the roles are set correctly either way.
-- ---------------------------------------------------------------------------
insert into public.profiles (id, role)
values
  ('11111111-1111-1111-1111-111111111111', 'Admin'),
  ('22222222-2222-2222-2222-222222222222', 'Manager'),
  ('33333333-3333-3333-3333-333333333333', 'User')
on conflict (id) do update set role = excluded.role;

-- ---------------------------------------------------------------------------
-- 4) Sample tasks. Clean any previous sample rows (by fixed UUID) first so the
--    seed is repeatable, then insert a fresh set across all three statuses.
-- ---------------------------------------------------------------------------
delete from public.audit_logs
where task_id in (
  'aaaaaaa1-0000-0000-0000-000000000001',
  'aaaaaaa1-0000-0000-0000-000000000002',
  'aaaaaaa1-0000-0000-0000-000000000003',
  'aaaaaaa1-0000-0000-0000-000000000004'
);

delete from public.tasks
where id in (
  'aaaaaaa1-0000-0000-0000-000000000001',
  'aaaaaaa1-0000-0000-0000-000000000002',
  'aaaaaaa1-0000-0000-0000-000000000003',
  'aaaaaaa1-0000-0000-0000-000000000004'
);

insert into public.tasks (id, title, description, status, assigned_to, created_by)
values
  ('aaaaaaa1-0000-0000-0000-000000000001',
   'Set up onboarding checklist',
   'Draft the standard onboarding steps for new hires.',
   'To Do',
   '33333333-3333-3333-3333-333333333333',  -- assigned to User
   '22222222-2222-2222-2222-222222222222'), -- created by Manager
  ('aaaaaaa1-0000-0000-0000-000000000002',
   'Review Q3 vendor invoices',
   'Cross-check invoices against purchase orders.',
   'In Progress',
   '22222222-2222-2222-2222-222222222222',  -- assigned to Manager
   '11111111-1111-1111-1111-111111111111'), -- created by Admin
  ('aaaaaaa1-0000-0000-0000-000000000003',
   'Archive last year''s reports',
   'Move 2025 operational reports into cold storage.',
   'Done',
   null,                                     -- unassigned
   '11111111-1111-1111-1111-111111111111'), -- created by Admin
  ('aaaaaaa1-0000-0000-0000-000000000004',
   'Fix broken dashboard link',
   'The Tasks link on the dashboard 404s for some users.',
   'To Do',
   '33333333-3333-3333-3333-333333333333',  -- assigned to User
   '33333333-3333-3333-3333-333333333333'); -- created by User

-- ---------------------------------------------------------------------------
-- 5) Matching 'create' audit entries (previous_state null, new_state = row).
-- ---------------------------------------------------------------------------
insert into public.audit_logs (task_id, changed_by, action, previous_state, new_state)
select
  t.id,
  t.created_by,
  'create',
  null,
  to_jsonb(t)
from public.tasks t
where t.id in (
  'aaaaaaa1-0000-0000-0000-000000000001',
  'aaaaaaa1-0000-0000-0000-000000000002',
  'aaaaaaa1-0000-0000-0000-000000000003',
  'aaaaaaa1-0000-0000-0000-000000000004'
);

commit;

-- Sign in with any of:
--   admin@example.com   / Password123!
--   manager@example.com / Password123!
--   user@example.com    / Password123!
