-- 0003_town_wiring.sql — Milestone F: wire the town UI to the real schema.
-- Apply after 0001_init.sql and 0002_realtime.sql. Human applies (Gate F) —
-- Claude Code does not run this.
--
-- 1. The town's Gate House distinguishes REJECT (won't ship) from DEFER
--    (revisit later); the Phase-0 enum only had 'held'. Add both values —
--    'held' remains valid for the old dashboard.
-- 2. Every decision now records the human's typed note (the receipt/ledger
--    surface renders it).
-- 3. The HQ outbox files founder-assigned tasks: the owner session needs
--    INSERT on tasks (still RLS-guarded, still just an instruction row —
--    nothing executes without the Orchestrator's own gated flow).

alter type gate_state add value if not exists 'rejected';
alter type gate_state add value if not exists 'deferred';

alter table gates add column if not exists resolution_note text;

grant insert on tasks to authenticated;
create policy tasks_insert on tasks
  for insert to authenticated with check (true);

-- 4. Mailbox read-state. Messages themselves are DERIVED (pending gates,
--    blocked agents, fresh reports) — there is no messages table. This just
--    records which derived-message ids the owner has dismissed, so "unread"
--    survives a reload. Single-tenant: any authenticated row is the owner's.
create table if not exists message_reads (
  message_id text primary key,
  read_at    timestamptz not null default now()
);
alter table message_reads enable row level security;
grant select, insert on message_reads to authenticated;
create policy message_reads_select on message_reads
  for select to authenticated using (true);
create policy message_reads_insert on message_reads
  for insert to authenticated with check (true);
