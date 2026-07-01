# Erulia Agent Ops — Implementation Plan

**What this is:** a private, always-on agent workforce that produces *reviewed inputs to your decisions* — briefings, drafts, monitoring, reports — never autonomous external actions. Every side-effect that touches the outside world or user data is human-gated. It reuses your existing stack, bills through the API (compliant, capped), and runs EU-hosted.

**What it is not:** the "make money while you sleep" swarm. No auto-posting, no auto-trading, no autonomous spend. The value is leverage on your judgment, not a replacement for it.

---

## 0 · Non-negotiables

- **Compliant billing.** Agents run on the Claude API with a hard monthly cap — *not* the subscription-auth trick (banned for third-party agents in Feb 2026 and being metered out). Predictable cost, zero account risk.
- **EU-hosted.** VPS in Hetzner (DE); state in Supabase EU; analytics PostHog EU. The feedback agent touches PII → GDPR applies by design, not as an afterthought.
- **Least privilege + human gates.** Each agent gets the minimum scope. Six actions **never** auto-fire: social/Reddit posting, email broadcast, production deploy, DNS changes, PII export, any spend.

---

## 1 · Stack (reuse what you own)

| Layer | Choice | Note |
|---|---|---|
| Runtime | Claude API (Opus / Sonnet / Haiku) + Claude Code for repo tasks | capped, prompt-cached |
| Orchestration | **n8n** (already in stack) | schedules, routes, runs the gate webhooks. Chosen over OpenClaw: no third-party gateway holding all your logins, EU-controlled, and OpenClaw shipped a critical RCE this year |
| State | Supabase EU (owned) | `agents`, `agent_runs`, `gates`, `briefings`, `tasks` |
| Dashboard | Next.js on Vercel (owned) | the command center (separate file) |
| Comms | Telegram bot + Resend (owned) | briefings out, gate pings |
| Video | Higgsfield (MCP-native) → n8n post-processing | Claude scripts → Higgsfield generates → n8n resizes/captions/routes → you approve |
| Analytics | PostHog EU (owned) | feedback + drop-off signal |

*OpenClaw stays an option only if you later want a chat-driven (Telegram/WhatsApp) control surface — but it doesn't change anything below.*

---

## 2 · Agent roster

Each building on the dashboard is one agent. Scope is least-privilege by default.

| Building | Agent | Job | Trigger | Scope | Hard gate |
|---|---|---|---|---|---|
| **Command Center** | Orchestrator | dispatch, enforce gates, compile the 07:00 briefing, track kill-criteria | heartbeat 30m + 06:30 | read all state | — |
| **Signal Post** | Community | surface ≥3 on-ICP subreddit threads/day + draft replies; track the 90/10 runway | daily 06:00 | read-only web / Reddit | **never posts** |
| **Studio** | Content | Readiness-Score hooks, scripts, shot lists → Higgsfield clips | Mon/Wed/Fri | Higgsfield gen + n8n | approve before publish |
| **Beacon** | GEO/AEO | draft comparison + methodology pages; monitor ~20 category prompts for citation presence | weekly + monthly scan | read-only, draft to PR | approve PR |
| **Ledger** | Feedback | cluster waitlist + feedback + PostHog into weekly themes and drop-off report | weekly (Sun) | read Supabase/PostHog, PII-scoped | PII stays in-region |
| **Workshop** | Product-ops | flag regressions, stale docs (Expo/mobile), broken citation anchors (whisper-1 timestamps); draft fixes | on deploy + daily | read repo/analytics, draft PR | **no deploy** |
| **Chronicle** | Build-in-public | turn real progress into 3×/wk post drafts → waitlist | Tue/Thu/Sat | draft only | approve before post |
| **Chamber** | Meetings | pre-meeting briefs, notes, action items → tracker | calendar-triggered | read calendar/docs | — |
| **Archive** | Knowledge | maintain the SKILL.md library; synthesize learnings into reusable skills | weekly | read/write vault repo | approve merges |
| **Watchtower** | Strategy | competitor moves, channel experiments, monthly portfolio re-balance vs kill-criteria | weekly + monthly | read-only web | recommendations only |

---

## 3 · Gate model

Three permission tiers: **read-only** (monitor), **draft** (produce, stage for review), **act** (only after a logged human Approve). The six hard-gated actions are always **draft** at most — they land in *Needs your decision* on the dashboard with **Approve / Hold / Edit**. Nothing external happens without a row in `agent_runs` recording who approved it and when.

---

## 4 · Cost control

- **Model routing (difficulty lanes):** Haiku for monitoring/routing, Sonnet for drafting/reports, Opus only for Orchestrator + Watchtower reasoning.
- **Prompt caching** on the stable system/context prefix; **hard monthly cap** in the API console with an alert at 70%.
- **Ballpark:** scoped this way, a solo ops stack runs in the low tens of $/month — not the runaway figures unscoped agent swarms produce.

---

## 5 · Phasing (mapped to your launch sequence)

**Phase 0 — now → Erulia hub live.** Command Center + Ledger + Signal Post (read-only) + Chronicle.
*Why now:* the waitlist needs warm content, and the community runway needs 45–90 days *before* you can post — so start that clock today.
**DoD:** briefing lands 07:00 CET · Ledger produces a weekly themes report · Signal Post surfaces ≥3 threads/day with drafts · Chronicle drafts 3×/wk · zero un-approved side-effects.

**Phase 1 — Lurest launch.** + Studio (Higgsfield) + Beacon (GEO) + Workshop.
**DoD:** Studio ships ≥3 review-ready clips/wk · Beacon monitors ≥20 category prompts and drafts ≥2 comparison pages · Workshop flags regressions on every deploy.

**Phase 2 — Revula launch + flywheel.** + Chamber + Watchtower + Archive (full).
**DoD:** Chamber briefs every meeting · Watchtower delivers the monthly re-balance against portfolio kill-criteria · Archive keeps the skill library current · cross-product hand-off events instrumented.

---

## 6 · Build order (standing it up)

1. Hetzner VPS, hardened (SSH keys, firewall, non-root).
2. Supabase schema: `agents`, `agent_runs`, `gates`, `briefings`, `tasks`.
3. n8n: one scheduled workflow → one agent end-to-end — **Ledger first** (highest signal, lowest risk).
4. Dashboard reads Supabase (the command center file).
5. Add gate **Approve / Hold** actions (dashboard → Supabase → n8n resume).
6. Add remaining agents, phase by phase.

---

## 7 · Acceptance criteria (measurable)

- Morning briefing delivered by 07:00 CET, reviewable in under 5 minutes.
- Every external side-effect carries a logged human approval — target 100%, no exceptions.
- Each marketing agent inherits its route's `KILL IF` from `distribution-portfolio-plan.md`; reviewed monthly by Watchtower.
- API spend ≤ cap, every month.
