# Erulia Agent Ops

Phase 0 slice: a Supabase schema, one read-only agent (**Ledger**), the Next.js
command-center dashboard, and the gate approve/hold mechanic. See
[`BUILD-BRIEF.md`](./BUILD-BRIEF.md) for the full spec and hard constraints.

## Stack

- Next.js (App Router) + React + TypeScript **strict**
- Supabase (EU) — `@supabase/ssr` + `@supabase/supabase-js`
- Anthropic SDK (`@anthropic-ai/sdk`) — model routing in `lib/anthropic.ts`
- Vitest for unit tests

## Setup

```bash
npm install
cp .env.example .env.local   # then fill in real values (never commit .env.local)
npm run dev
```

Required env vars are documented in [`.env.example`](./.env.example). Missing
secrets fail loudly at runtime via `requireEnv` (`lib/env.ts`) — they are never
defaulted or invented.

## Scripts

| Script              | What it does                          |
| ------------------- | ------------------------------------- |
| `npm run dev`       | Local dev server                      |
| `npm run dev:mock`  | Dev server with the town in mock mode |
| `npm run build`     | Production build                      |
| `npm run typecheck` | `tsc --noEmit` (strict)               |
| `npm run test`      | Vitest unit tests                     |

## Command Center town (`/town`)

A Stardew-style walkable view of the agent fleet (Phaser 3 canvas + React DOM
overlays). Every backend interaction goes through the single adapter interface
at **`lib/command-center/adapter.ts`** (this repo has no `src/` — top-level
`lib/` is the convention; per the Gate UI-A ruling this path is canonical).
Provider selection via `NEXT_PUBLIC_CC_PROVIDER`:

- `mock` — deterministic in-memory fixture (`mock-provider.ts`), dev-only.
  `/town` skips the Supabase session check only in this explicit mode, and
  never in production: production builds refuse any provider except `http`
  (guard in `next.config.mjs`).
- `http` — typed stub (`http-provider.ts`) wired to the real API later;
  `/town` is auth-gated like the rest of the app.

Agent names render exclusively from `lib/command-center/roster.ts` (verbatim
§2 roster; `tests/roster.test.ts` guards against drift from `supabase/seed.sql`).
All art is isolated behind `lib/command-center/tileset-manifest.ts` and
credited in [`ASSETS.md`](./ASSETS.md).

### Controls

WASD/arrows move · **E**/Space interact · **Tab** quest log (click a quest to
get guided to its building) · **M** map overview toggle · **P** phone (spawn
rides) · mouse wheel zoom · **Esc** close. HUD badges deep-link to panels —
walking is flavor, never a requirement. Settings (player's house desk):
sound, time-of-day, shirt/hat, motion, text speed.

### The adapter contract

`CommandCenterAdapter` (in `adapter.ts`) is the entire backend surface:

| Method | Feeds |
| --- | --- |
| `getAgents()` | villager states, terminals, briefing |
| `getTasks()` | quest log |
| `getGates(filter)` / `getGate(id)` | Gate House queue + document view |
| `approveGate/rejectGate/deferGate(id, note)` | typed-confirmation decisions → receipt |
| `getLedger(query)` | Archive search, town XP, friendship hearts |
| `getMetrics()` | notice-board cards vs kill criteria |
| `getMessages()` / `markMessageRead(id)` | mailbox + HUD badge |
| `getSeason()` | HUD season label |
| `getRoadmap()` | HQ planning board (done / in flight / ahead) |
| `requestTask(request)` | HQ outbox — founder assigns a queued task (never executes) |

**The real backend is wired (Milestone F).** `HttpProvider` talks to Next.js
routes under `app/api/command-center/*`; each is owner-gated server-side
(`ownerOr401`) and reads/writes through owner-scoped RLS. Rows are shaped into
the adapter contract by the pure, unit-tested mappers in
`lib/command-center/server/mapping.ts` — the 5-state villager machine and the
ledger derive from real rows only, never simulated. Gate approval writes the
audited `agent_runs` row (`approved_by = auth.uid()`, enforced by the RLS
`WITH CHECK`); reject/defer park the gate with the human's note. `requestTask`
inserts a `queued` task tagged `requested_by=founder` — it never triggers
execution.

**To go live (Gate F — human steps):**
1. Apply `supabase/migrations/0003_town_wiring.sql` to the Supabase EU project
   (adds `rejected`/`deferred` gate states, `gates.resolution_note`, the
   `tasks` insert policy, and the `message_reads` table). Keep
   `lib/supabase/types.ts` in lock-step (already updated to match).
2. Provide `.env.local` with the Supabase URL + anon key (and the
   `NEXT_PUBLIC_SUPABASE_*` mirrors so the browser session works).
3. Set `NEXT_PUBLIC_CC_PROVIDER=http`. `/town` is then auth-gated like the
   dashboard; the mock stays the dev fixture (`npm run dev:mock`).

Mock mode needs none of this and is unaffected.

## Milestone status

- [x] **A — Scaffold + config**
- [x] **B — Supabase schema + types + seed** *(awaiting Gate B: human applies the migration)*
- [x] **C — Ledger agent (read-only worker)**
- [x] **D — n8n trigger**
- [x] **E — Command center dashboard + gate mechanic** *(awaiting Gate E: human reviews preview deploy)*

Work proceeds **one milestone per PR**, stopping at each 🛑 GATE for human
sign-off. Do not proceed past a failing typecheck or test.

## Safety posture (from the brief)

- Ledger is **read-only** — it reports, it never acts.
- Any side-effect (posting, email, deploy, spend) is **draft → `gates` row →
  human approve** in the dashboard. No executors are built in this slice.
- Server worker uses the Supabase **service role** key (server-only). Dashboard
  uses the **anon** key under owner-scoped RLS.
- PII stays in-region; identifiers are pseudonymized; raw emails never reach the
  model. Confirm Anthropic zero-retention before real data flows.
