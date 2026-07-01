-- 0001_init.sql — Erulia Agent Ops, Phase 0 schema
--
-- Auth model: SINGLE-TENANT. Supabase Auth (magic-link), public signups
-- disabled, one owner. RLS is default-DENY on every table; the `authenticated`
-- role (the signed-in owner) is granted only the specific verbs the dashboard
-- uses. The Ledger worker connects with the service_role key, which bypasses
-- RLS entirely.
--
-- This migration references auth.uid() and the authenticated/anon/service_role
-- roles that Supabase provides. Apply via the Supabase SQL editor or CLI — the
-- human applies it (Gate B), Claude Code does not.

-- ─── Enums ──────────────────────────────────────────────────────────────
create type agent_group  as enum ('core', 'marketing', 'product', 'knowledge');
create type agent_model  as enum ('haiku', 'sonnet', 'opus');
create type agent_scope  as enum ('read-only', 'draft', 'act');
create type agent_status as enum ('healthy', 'attention', 'idle', 'issue');
create type gate_state   as enum ('pending', 'approved', 'held', 'editing', 'expired');

-- ─── Tables ─────────────────────────────────────────────────────────────
create table agents (
  id          text primary key,
  name        text not null,
  kind        text not null,
  "group"     agent_group not null,
  status      agent_status not null default 'idle',
  model       agent_model not null,
  trigger     text,
  scope       agent_scope not null default 'read-only',
  last_run_at timestamptz,
  created_at  timestamptz not null default now()
);

create table agent_runs (
  id          uuid primary key default gen_random_uuid(),
  agent_id    text not null references agents (id) on delete cascade,
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  status      text not null default 'running'
                check (status in ('running', 'success', 'error')),
  summary     text,
  tokens_in   integer,
  tokens_out  integer,
  cost_usd    numeric(10, 4),
  approved_by uuid,        -- holds auth.uid() on gate-approval audit rows
  approved_at timestamptz
);

create table gates (
  id          uuid primary key default gen_random_uuid(),
  agent_id    text not null references agents (id) on delete cascade,
  kind        text not null,
  hard        boolean not null default false,
  summary     text not null,
  payload     jsonb not null default '{}'::jsonb,
  state       gate_state not null default 'pending',
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid         -- holds auth.uid() of the human who resolved it
);

create table briefings (
  id         uuid primary key default gen_random_uuid(),
  cycle_date date not null,
  items      jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table reports (
  id         uuid primary key default gen_random_uuid(),
  agent_id   text not null references agents (id) on delete cascade,
  period     text not null,
  body       jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table tasks (
  id       uuid primary key default gen_random_uuid(),
  agent_id text not null references agents (id) on delete cascade,
  title    text not null,
  state    text not null default 'open'
             check (state in ('open', 'doing', 'blocked', 'done')),
  due_at   timestamptz,
  meta     jsonb not null default '{}'::jsonb
);

-- ─── Indexes (dashboard read paths) ─────────────────────────────────────
create index agent_runs_agent_started_idx on agent_runs (agent_id, started_at desc);
create index agent_runs_started_idx       on agent_runs (started_at desc);
create index gates_pending_idx            on gates (created_at desc) where state = 'pending';
create index reports_agent_created_idx    on reports (agent_id, created_at desc);
create index tasks_agent_idx              on tasks (agent_id);

-- ─── Row Level Security ─────────────────────────────────────────────────
-- Enable RLS on every table => default DENY. Nothing is readable or writable
-- until an explicit policy allows it.
alter table agents     enable row level security;
alter table agent_runs enable row level security;
alter table gates      enable row level security;
alter table briefings  enable row level security;
alter table reports    enable row level security;
alter table tasks      enable row level security;

-- Table privileges: the signed-in owner (authenticated) gets only the verbs the
-- dashboard uses. The worker (service_role) bypasses RLS and needs no policy.
grant select, update on agents     to authenticated;
grant select, insert on agent_runs to authenticated;
grant select, update on gates      to authenticated;
grant select         on briefings  to authenticated;
grant select         on reports    to authenticated;
grant select         on tasks      to authenticated;

-- Policies — single-tenant: any authenticated session is the owner, so the
-- predicate is role membership, not a per-row owner_id.

-- agents: read the fleet; update status (a gate approval flips it).
create policy agents_select on agents
  for select to authenticated using (true);
create policy agents_update on agents
  for update to authenticated using (true) with check (true);

-- agent_runs: read the audit log; insert approval rows. The WITH CHECK ties
-- every authenticated-written row to the actor (auth.uid()), so approvals are
-- always attributable — the audit cannot be forged to another identity.
create policy agent_runs_select on agent_runs
  for select to authenticated using (true);
create policy agent_runs_insert on agent_runs
  for insert to authenticated with check (approved_by = auth.uid());

-- gates: read the queue; resolve (approve / hold / edit).
create policy gates_select on gates
  for select to authenticated using (true);
create policy gates_update on gates
  for update to authenticated using (true) with check (true);

-- read-only dashboard surfaces.
create policy briefings_select on briefings
  for select to authenticated using (true);
create policy reports_select on reports
  for select to authenticated using (true);
create policy tasks_select on tasks
  for select to authenticated using (true);
