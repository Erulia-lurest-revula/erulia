-- seed.sql — the 10-agent Phase-0 fleet (from IMPLEMENTATION-PLAN.md §2) + 1 demo
-- gate, so the approve/hold/edit mechanic is testable end-to-end at Gate E.
-- Run after 0001_init.sql.
--
-- Scopes are only 'read-only' or 'draft' — nothing is 'act' in this slice.
-- Ledger is the one live agent (read-only). Statuses start 'idle' except:
--   - signal-post = 'attention' (it owns the pending demo gate below)
-- Ledger flips itself to 'healthy' the first time its worker runs (Milestone C).

insert into agents (id, name, kind, "group", status, model, trigger, scope) values
  ('command-center', 'Command Center', 'orchestrator',     'core',      'idle',      'opus',   'heartbeat 30m + 06:30',  'read-only'),
  ('signal-post',    'Signal Post',    'community',         'marketing', 'attention', 'haiku',  'daily 06:00',            'read-only'),
  ('studio',         'Studio',         'content',           'marketing', 'idle',      'sonnet', 'Mon/Wed/Fri',            'draft'),
  ('beacon',         'Beacon',         'geo-aeo',           'marketing', 'idle',      'sonnet', 'weekly + monthly scan',  'draft'),
  ('chronicle',      'Chronicle',      'build-in-public',   'marketing', 'idle',      'sonnet', 'Tue/Thu/Sat',            'draft'),
  ('ledger',         'Ledger',         'feedback',          'product',   'idle',      'sonnet', 'weekly · Sun 05:00 CET', 'read-only'),
  ('workshop',       'Workshop',       'product-ops',       'product',   'idle',      'sonnet', 'on deploy + daily',      'draft'),
  ('chamber',        'Chamber',        'meetings',          'product',   'idle',      'sonnet', 'calendar-triggered',     'read-only'),
  ('archive',        'Archive',        'knowledge',         'knowledge', 'idle',      'sonnet', 'weekly',                 'draft'),
  ('watchtower',     'Watchtower',     'strategy',          'knowledge', 'idle',      'opus',   'weekly + monthly',       'read-only')
on conflict (id) do nothing;

-- One demo gate: Signal Post drafted community replies awaiting review. Signal
-- Post never posts — the human posts manually after approval. The executor is
-- intentionally NOT built in this slice; the gate exists purely so the dashboard
-- approve/hold/edit flow can be exercised against real data at Gate E.
insert into gates (agent_id, kind, hard, summary, payload, state) values
  (
    'signal-post',
    'social_post',
    true,
    '3 drafted replies ready for r/GetStudying threads — review wording before you post them yourself',
    jsonb_build_object(
      'channel',    'reddit',
      'subreddit',  'r/GetStudying',
      'replies',    jsonb_build_array(
        'Have you tried breaking the material into "can I explain this out loud" checks? That is roughly what we are building toward.',
        'The readiness question is the whole point — happy to share how we are approaching it if useful.',
        'Spaced repetition helped me here; the trick was tracking what I could actually recall unprompted.'
      ),
      'draft_note', 'Human posts manually after approval — no auto-posting exists in this slice.'
    ),
    'pending'
  );
