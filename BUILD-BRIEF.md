# Erulia Agent Ops — Claude Code Build Brief (Phase 0 slice)

> **How to use this.** Save as `BUILD-BRIEF.md` in the repo root and point Claude Code at it. Work **one milestone at a time**. At every 🛑 GATE, stop and hand back to the human — do not continue until they confirm the DoD checklist. Reference design: `erulia-command-center.html` (the approved mockup) — port its tokens, layout, and tick-rule signature into React.

---

## 1 · Mission & scope

**This brief builds** the first working slice: a Supabase schema, one live agent (**Ledger** — feedback clustering, read-only), the Next.js **command center** dashboard reading from that schema, and the **gate approve/hold** mechanic. Everything else is added later by repeating the agent template in §6.

**This brief does NOT build:** any auto-posting, auto-email, auto-deploy, autonomous spend, or the other nine agents. Ledger is deliberately read-only — lowest risk, highest signal — so we prove the spine before granting any agent the ability to act.

---

## 2 · Operating rules for you, Claude Code

These are hard constraints. If a task appears to require breaking one, **STOP and ask** — do not improvise around it.

- **Never commit secrets.** Read all keys from `process.env`. Create `.env.example` (placeholders only); never create or commit `.env.local`. If a required env var is missing at runtime, fail loudly with a named error — never invent a value.
- **Never touch production.** Generate SQL migration files; the human applies them. Do not run destructive DB commands against any remote database. Do not deploy to Vercel prod — push to a branch and open a PR; the human promotes.
- **Least privilege, as written.** The server worker uses the Supabase **service role** key (server-only, never shipped to the browser). The dashboard uses the **anon** key with owner-scoped RLS. Do not widen RLS or Postgres grants beyond §4.
- **No side-effects without a gate.** Do not implement Reddit/social posting, email broadcast, deploy triggers, DNS, or spend. Actions like these are always **draft → row in `gates`**, resolved by a human in the dashboard.
- **PII minimization.** Ledger reads user data (signups/feedback = PII) that stays in-region (Supabase EU). Pass only the fields the model needs; pseudonymize identifiers; never send raw emails to the model. Confirm zero-retention is set on the Anthropic account before real data flows.
- **Stop-and-ask triggers:** missing secret, ambiguous scope, any new external endpoint, any PII leaving the region, anything that would send data somewhere the human didn't specify.
- **Hygiene:** TypeScript strict, conventional commits, **one milestone per PR**, tests + a screenshot at each gate. Don't proceed past a failing typecheck or test.

---

## 3 · Prereqs the human provides before you start

| Env var | Used by | Source |
|---|---|---|
| `SUPABASE_URL` | both | Supabase EU project |
| `SUPABASE_ANON_KEY` | browser | Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | Supabase (never expose) |
| `ANTHROPIC_API_KEY` | Ledger worker | Anthropic console (zero-retention on) |
| `POSTHOG_API_KEY` | Ledger worker | PostHog EU (read) |
| `AGENT_RUN_SECRET` | trigger → route auth | generate a random string |

Assume these are set in `.env.local` (local) and Vercel/n8n env (deployed). Document every one in `.env.example`.

---

## 4 · Repo layout to create

```
/app
  /(dashboard)/page.tsx                 # command center (server component)
  /api/agents/ledger/run/route.ts       # Ledger worker entrypoint (server)
  /api/gates/[id]/resolve/route.ts      # approve | hold | edit
/components/command-center/             # Map, TickRule, GateList, AgentDetail, Feed
/lib/supabase/server.ts  /lib/supabase/client.ts
/lib/anthropic.ts                       # thin Claude API client + model routing
/lib/agents/ledger.ts                   # pure, testable Ledger logic
/lib/agents/_template.ts                # the agent contract (see §6)
/supabase/migrations/0001_init.sql
/supabase/seed.sql                      # 10 agent rows + 1 demo gate
/n8n/ledger.workflow.json
/tests/ledger.test.ts
.env.example
```

**Schema (`0001_init.sql`).** Tables, with RLS enabled and owner-scoped policies:

- `agents` — `id text pk, name, kind, group, status (healthy|attention|idle|issue), model, trigger, scope, last_run_at, created_at`
- `agent_runs` — `id uuid pk, agent_id fk, started_at, finished_at, status, summary, tokens_in, tokens_out, cost_usd, approved_by, approved_at` *(the audit log — every gated action gets a row recording who approved it)*
- `gates` — `id uuid pk, agent_id fk, kind, hard bool, summary, payload jsonb, state (pending|approved|held|editing|expired), created_at, resolved_at, resolved_by`
- `briefings` — `id uuid pk, cycle_date, items jsonb, created_at`
- `reports` — `id uuid pk, agent_id fk, period, body jsonb, created_at` *(Ledger's weekly themes land here)*
- `tasks` — `id uuid pk, agent_id fk, title, state, due_at, meta jsonb`

---

## 5 · Milestones

### Milestone A — Scaffold + config
**Goal:** Next.js App Router + TS strict, Supabase clients, `.env.example`, empty typed schema helpers.
**DoD:** ▢ `npm run typecheck` passes ▢ `.env.example` lists all §3 vars ▢ no secrets in git ▢ app boots to a placeholder page.
🛑 **GATE A** — human confirms boot + clean env.

### Milestone B — Supabase schema + types + seed
**Goal:** Write `0001_init.sql` (§4) with RLS + owner policies; generate TS types; write `seed.sql` with the 10 agent rows (names/scopes from the plan) and **one demo gate** so the mechanic is testable.
**DoD:** ▢ migration applies cleanly on a scratch DB ▢ RLS on for every table ▢ types generated ▢ seed inserts 10 agents + 1 gate.
🛑 **GATE B** — **human applies the migration** to the Supabase EU project and confirms via screenshot. (You do not apply it.)

### Milestone C — Ledger agent (read-only worker)
**Goal:** `lib/agents/ledger.ts` — pure function: takes last-7-day feedback + signups + PostHog events, calls Claude (**Sonnet**, via `lib/anthropic.ts`) with a clustering prompt, returns `{ themes, dropoff, sample_quotes }`. `route.ts` wraps it: auth via `AGENT_RUN_SECRET` header → run → write a `reports` row + an `agent_runs` row + update `agents.last_run_at`/`status`. **No gate** — Ledger only reports.
**Implementation notes:** model routing lives in `lib/anthropic.ts` (Haiku/Sonnet/Opus by task); PII-minimize inputs; deterministic output shape.
**DoD:** ▢ `tests/ledger.test.ts` passes with a mocked model response ▢ calling the route with the secret writes exactly one `reports` + one `agent_runs` row ▢ wrong/absent secret → 401 ▢ no raw email sent to the model.
🛑 **GATE C** — human runs the route locally against seed data, confirms the report row + content.

### Milestone D — n8n trigger
**Goal:** `n8n/ledger.workflow.json` — Schedule Trigger (weekly Sun 05:00 CET) → HTTP Request to `/api/agents/ledger/run` with the secret header. Include a `README` block: import steps + which credential to attach.
**Note:** node versions/credentials are environment-specific — treat import as a human step. (Alternative documented: Vercel Cron instead of n8n for this one route.)
**DoD:** ▢ workflow JSON is importable ▢ setup steps documented ▢ dry-run instructions included.
🛑 **GATE D** — human imports, attaches credentials, runs once, screenshots a green execution.

### Milestone E — Command center dashboard + gate mechanic
**Goal:** Port `erulia-command-center.html` to `/(dashboard)/page.tsx` + components. Read `agents` (map + buildings), `gates` (Needs your decision), `agent_runs` (Activity feed), latest `reports` in agent detail. Keep the CSS tokens, the status-color semantics (green = healthy/approved only), and the tick-rule.
Wire `/api/gates/[id]/resolve`: **Approve** → `gates.state='approved'` + `agent_runs` approval row (`approved_by`, `approved_at`) + flip agent status; **Hold** → `held`; **Edit** → `editing`. Add Supabase Realtime so the queue updates live.
**DoD:** ▢ dashboard renders 10 agents from the DB (not hardcoded) ▢ approving the demo gate updates its row, writes the audit row, and flips status ▢ realtime reflects the change without reload ▢ keyboard focus visible, reduced-motion respected ▢ builds on a **preview** deploy.
🛑 **GATE E** — human reviews the preview deploy and promotes to prod themselves.

---

## 6 · Reusable agent template (for every later agent)

`lib/agents/_template.ts` defines the contract so Signal Post, Studio, Beacon, etc. are drop-in:

```ts
export interface Agent {
  id: string; kind: string; group: 'core'|'marketing'|'product'|'knowledge';
  model: 'haiku'|'sonnet'|'opus';          // difficulty lane
  scope: 'read-only'|'draft'|'act';         // never default to 'act'
  run(ctx: RunContext): Promise<RunResult>; // pure; returns report and/or a Gate
}
// A 'draft'/'act' agent NEVER performs the side-effect itself.
// It returns a Gate { kind, hard, summary, payload }. The dashboard resolves it.
// After human Approve, a separate, explicitly-scoped executor performs the action
// and writes the approving agent_runs row. No executor is built in this brief.
```

To add an agent later: implement `run()`, register a row in `agents`, add its trigger workflow, and — only if it acts — build its gated executor as a **new** milestone with its own GATE.

---

## 7 · Acceptance criteria (measurable)

- Dashboard renders all 10 agents from the database; zero hardcoded agent state.
- Resolving the demo gate writes an `agent_runs` row with a non-null `approved_by` — **every gated action is auditable, no exceptions.**
- Ledger route is idempotent-safe and rejects unauthenticated calls (401).
- No secret present anywhere in git history; `.env.example` complete.
- `typecheck` + tests green; production untouched until the human promotes.

---

## 8 · Human action log (only the human does these)

1. Create the Supabase **EU** project; provide all §3 keys.
2. Apply migrations (Gate B); run the seed.
3. Set env in Vercel + n8n; connect PostHog (read).
4. Import the n8n workflow, attach credentials, run once (Gate D).
5. Review the preview deploy and promote to prod (Gate E).
6. *(Later, never automated)* do the actual Reddit posting, email broadcasts, and prod deploys yourself.

*VPS (Hetzner) is optional for this slice — Supabase is managed and the worker runs on Vercel. Bring the VPS in only when you self-host n8n or move workers off Vercel.*
