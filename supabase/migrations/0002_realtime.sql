-- 0002_realtime.sql — enable Supabase Realtime for the dashboard's live tables.
--
-- Realtime respects RLS: the browser subscribes with the owner's authenticated
-- session, so it only receives changes to rows the owner can already SELECT.
-- Supabase-specific (relies on the managed `supabase_realtime` publication).
-- Idempotent — safe to re-run.

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'agents'
  ) then
    alter publication supabase_realtime add table public.agents;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'gates'
  ) then
    alter publication supabase_realtime add table public.gates;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'agent_runs'
  ) then
    alter publication supabase_realtime add table public.agent_runs;
  end if;
end $$;
