/**
 * The §2 agent roster — pasted verbatim from IMPLEMENTATION-PLAN.md §2
 * ("Agent roster"). Single source of truth for every villager, house sign,
 * portrait, and dialogue in the town. Ids match `agents.id` in
 * supabase/seed.sql so the HttpProvider can key on them later.
 *
 * Do NOT add, rename, or invent agents here — the roster is owned by the
 * implementation plan.
 */

export type AgentGroup = "core" | "marketing" | "product" | "knowledge";

export interface RosterAgent {
  /** Stable key — matches `agents.id` in the Supabase seed. */
  id: string;
  /** Building name on the dashboard / town map (§2 "Building" column). */
  building: string;
  /** Agent role (§2 "Agent" column). */
  agent: string;
  /** §2 "Job" column, verbatim. */
  job: string;
  /** §2 "Trigger" column, verbatim. */
  trigger: string;
  /** §2 "Scope" column, verbatim. */
  scope: string;
  /** §2 "Hard gate" column, verbatim ("—" = none). */
  hardGate: string;
  /** District grouping (from supabase/seed.sql). */
  group: AgentGroup;
}

export const AGENT_ROSTER: readonly RosterAgent[] = [
  {
    id: "command-center",
    building: "Command Center",
    agent: "Orchestrator",
    job: "dispatch, enforce gates, compile the 07:00 briefing, track kill-criteria",
    trigger: "heartbeat 30m + 06:30",
    scope: "read all state",
    hardGate: "—",
    group: "core",
  },
  {
    id: "signal-post",
    building: "Signal Post",
    agent: "Community",
    job: "surface ≥3 on-ICP subreddit threads/day + draft replies; track the 90/10 runway",
    trigger: "daily 06:00",
    scope: "read-only web / Reddit",
    hardGate: "never posts",
    group: "marketing",
  },
  {
    id: "studio",
    building: "Studio",
    agent: "Content",
    job: "Readiness-Score hooks, scripts, shot lists → Higgsfield clips",
    trigger: "Mon/Wed/Fri",
    scope: "Higgsfield gen + n8n",
    hardGate: "approve before publish",
    group: "marketing",
  },
  {
    id: "beacon",
    building: "Beacon",
    agent: "GEO/AEO",
    job: "draft comparison + methodology pages; monitor ~20 category prompts for citation presence",
    trigger: "weekly + monthly scan",
    scope: "read-only, draft to PR",
    hardGate: "approve PR",
    group: "marketing",
  },
  {
    id: "ledger",
    building: "Ledger",
    agent: "Feedback",
    job: "cluster waitlist + feedback + PostHog into weekly themes and drop-off report",
    trigger: "weekly (Sun)",
    scope: "read Supabase/PostHog, PII-scoped",
    hardGate: "PII stays in-region",
    group: "product",
  },
  {
    id: "workshop",
    building: "Workshop",
    agent: "Product-ops",
    job: "flag regressions, stale docs (Expo/mobile), broken citation anchors (whisper-1 timestamps); draft fixes",
    trigger: "on deploy + daily",
    scope: "read repo/analytics, draft PR",
    hardGate: "no deploy",
    group: "product",
  },
  {
    id: "chronicle",
    building: "Chronicle",
    agent: "Build-in-public",
    job: "turn real progress into 3×/wk post drafts → waitlist",
    trigger: "Tue/Thu/Sat",
    scope: "draft only",
    hardGate: "approve before post",
    group: "marketing",
  },
  {
    id: "chamber",
    building: "Chamber",
    agent: "Meetings",
    job: "pre-meeting briefs, notes, action items → tracker",
    trigger: "calendar-triggered",
    scope: "read calendar/docs",
    hardGate: "—",
    group: "product",
  },
  {
    id: "archive",
    building: "Archive",
    agent: "Knowledge",
    job: "maintain the SKILL.md library; synthesize learnings into reusable skills",
    trigger: "weekly",
    scope: "read/write vault repo",
    hardGate: "approve merges",
    group: "knowledge",
  },
  {
    id: "watchtower",
    building: "Watchtower",
    agent: "Strategy",
    job: "competitor moves, channel experiments, monthly portfolio re-balance vs kill-criteria",
    trigger: "weekly + monthly",
    scope: "read-only web",
    hardGate: "recommendations only",
    group: "knowledge",
  },
] as const;

export type AgentId = (typeof AGENT_ROSTER)[number]["id"];

export function rosterAgent(id: string): RosterAgent {
  const entry = AGENT_ROSTER.find((a) => a.id === id);
  if (!entry) throw new Error(`Unknown roster agent: ${id}`);
  return entry;
}
