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
| `npm run build`     | Production build                      |
| `npm run typecheck` | `tsc --noEmit` (strict)               |
| `npm run test`      | Vitest unit tests                     |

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
