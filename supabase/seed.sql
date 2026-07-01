-- seed.sql — 10 agents + 1 demo gate, so the approve/hold/edit mechanic is
-- testable end-to-end at Gate E. Run after 0001_init.sql.
--
-- NOTE: agent names / kinds / scopes below are a sensible Phase-0 fleet
-- INFERRED from the brief (Ledger is the one live, read-only agent; §6 names
-- Signal Post, Studio, Beacon). Reconcile against the real product plan before
-- Gate E — editing these rows is cosmetic and changes nothing structural.
-- Scopes are only 'read-only' or 'draft' — nothing is 'act' in this slice.

insert into agents (id, name, kind, "group", status, model, trigger, scope) values
  ('ledger',      'Ledger',      'feedback-clustering',  'product',   'healthy',   'sonnet', 'weekly · Sun 05:00 CET', 'read-only'),
  ('warden',      'Warden',      'health-monitoring',    'core',      'healthy',   'haiku',  'hourly',                 'read-only'),
  ('tally',       'Tally',       'metrics-reporting',    'core',      'healthy',   'haiku',  'daily · 06:00 CET',      'read-only'),
  ('compass',     'Compass',     'roadmap-synthesis',    'product',   'healthy',   'sonnet', 'weekly · Mon 07:00 CET', 'read-only'),
  ('almanac',     'Almanac',     'knowledge-curation',   'knowledge', 'idle',      'haiku',  'on-demand',              'read-only'),
  ('signal-post', 'Signal Post', 'social-drafting',      'marketing', 'attention', 'sonnet', 'daily · 09:00 CET',      'draft'),
  ('beacon',      'Beacon',      'outreach-drafting',    'marketing', 'idle',      'sonnet', 'weekly · Tue 08:00 CET', 'draft'),
  ('studio',      'Studio',      'creative-asset-draft', 'marketing', 'idle',      'opus',   'on-demand',              'draft'),
  ('quill',       'Quill',       'content-drafting',     'knowledge', 'idle',      'sonnet', 'weekly · Wed 10:00 CET', 'draft'),
  ('herald',      'Herald',      'changelog-drafting',   'marketing', 'idle',      'sonnet', 'on-release',             'draft')
on conflict (id) do nothing;

-- One demo gate: Signal Post has drafted a community post awaiting approval.
-- Its executor is intentionally NOT built in this slice — the gate exists purely
-- so the dashboard approve / hold / edit flow can be exercised against real data.
insert into gates (agent_id, kind, hard, summary, payload, state) values
  (
    'signal-post',
    'social_post',
    false,
    'Draft community post for r/gamedev — approve to queue for manual posting',
    jsonb_build_object(
      'channel',    'reddit',
      'subreddit',  'r/gamedev',
      'title',      'We are building an AI-run game studio in the open',
      'body',       'Sharing our week-1 devlog and what the agents shipped this cycle. Honest feedback welcome.',
      'draft_note', 'Human posts manually after approval — no auto-posting exists in this slice.'
    ),
    'pending'
  );
