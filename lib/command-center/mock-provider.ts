/**
 * Deterministic in-memory fixture provider. No network, no side effects
 * outside this module's state. Gate decisions mutate the fixture (gate
 * status flips, a ledger entry is appended, the owning agent's state
 * updates) so the whole approve → receipt → ledger loop is exercisable
 * offline.
 */

import type {
  AgentMessage,
  AgentStatus,
  CommandCenterAdapter,
  Gate,
  GateDecisionReceipt,
  GateDetail,
  GateFilter,
  GateStatus,
  LedgerEntry,
  LedgerQuery,
  MetricCard,
  RoadmapItem,
  SeasonInfo,
  TaskRequest,
  TaskRequestReceipt,
  TaskSummary,
} from "./adapter";
import type { AgentId } from "./roster";
import { AGENT_ROSTER } from "./roster";

/** Fixed "now" anchor so the fixture is fully deterministic. */
const NOW = Date.parse("2026-07-02T09:00:00.000Z");
const HOUR = 3_600_000;
const iso = (msAgo: number) => new Date(NOW - msAgo).toISOString();

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

// ─── Agents: 10 roster agents in mixed states ────────────────────────────

const AGENTS: AgentStatus[] = [
  {
    id: "command-center",
    state: "working",
    currentTask: "Compiling the 07:00 briefing draft for tomorrow",
    lastRun: { id: "run-cc-1", startedAt: iso(2 * HOUR), finishedAt: iso(1.8 * HOUR), status: "ok", summary: "Heartbeat: all agents responsive, 3 gates pending" },
    recentRuns: [
      { id: "run-cc-1", startedAt: iso(2 * HOUR), finishedAt: iso(1.8 * HOUR), status: "ok", summary: "Heartbeat: all agents responsive, 3 gates pending" },
      { id: "run-cc-2", startedAt: iso(26 * HOUR), finishedAt: iso(25.9 * HOUR), status: "ok", summary: "Briefing compiled and delivered 06:58 CET" },
    ],
    logs: ["09:00 heartbeat ok", "08:30 heartbeat ok", "06:58 briefing delivered", "06:30 briefing compile started"],
  },
  {
    id: "signal-post",
    state: "awaiting_gate",
    currentTask: "3 drafted replies for r/GetStudying awaiting review",
    lastRun: { id: "run-sp-1", startedAt: iso(3 * HOUR), finishedAt: iso(2.9 * HOUR), status: "ok", summary: "Surfaced 4 on-ICP threads, drafted 3 replies" },
    recentRuns: [
      { id: "run-sp-1", startedAt: iso(3 * HOUR), finishedAt: iso(2.9 * HOUR), status: "ok", summary: "Surfaced 4 on-ICP threads, drafted 3 replies" },
      { id: "run-sp-2", startedAt: iso(27 * HOUR), finishedAt: iso(26.8 * HOUR), status: "ok", summary: "Surfaced 3 threads, drafted 2 replies" },
    ],
    logs: ["06:04 gate opened: reddit replies", "06:02 3 replies drafted", "06:00 scan started: 12 subreddits"],
  },
  {
    id: "studio",
    state: "awaiting_gate",
    currentTask: "Readiness-Score clip #7 storyboard awaiting approval",
    lastRun: { id: "run-st-1", startedAt: iso(20 * HOUR), finishedAt: iso(19.5 * HOUR), status: "ok", summary: "Storyboard + shot list for clip #7 drafted" },
    recentRuns: [
      { id: "run-st-1", startedAt: iso(20 * HOUR), finishedAt: iso(19.5 * HOUR), status: "ok", summary: "Storyboard + shot list for clip #7 drafted" },
    ],
    logs: ["13:30 gate opened: clip #7 storyboard", "13:12 hook variants scored", "13:00 run started"],
  },
  {
    id: "beacon",
    state: "idle",
    currentTask: null,
    lastRun: { id: "run-be-1", startedAt: iso(3 * 24 * HOUR), finishedAt: iso(3 * 24 * HOUR - 0.4 * HOUR), status: "ok", summary: "20 category prompts scanned; cited in 3" },
    recentRuns: [
      { id: "run-be-1", startedAt: iso(3 * 24 * HOUR), finishedAt: iso(3 * 24 * HOUR - 0.4 * HOUR), status: "ok", summary: "20 category prompts scanned; cited in 3" },
    ],
    logs: ["Mon 07:00 scan complete: 3/20 citation presence", "Mon 06:40 scan started"],
  },
  {
    id: "ledger",
    state: "working",
    currentTask: "Clustering this week's feedback into themes",
    lastRun: { id: "run-le-1", startedAt: iso(4 * 24 * HOUR), finishedAt: iso(4 * 24 * HOUR - 0.2 * HOUR), status: "ok", summary: "Weekly themes: onboarding friction, recall confidence" },
    recentRuns: [
      { id: "run-le-1", startedAt: iso(4 * 24 * HOUR), finishedAt: iso(4 * 24 * HOUR - 0.2 * HOUR), status: "ok", summary: "Weekly themes: onboarding friction, recall confidence" },
      { id: "run-le-2", startedAt: iso(11 * 24 * HOUR), finishedAt: iso(11 * 24 * HOUR - 0.2 * HOUR), status: "ok", summary: "Weekly themes: waitlist intent, mobile requests" },
    ],
    logs: ["08:52 clustering 41 feedback rows", "08:51 PostHog events fetched (PII-scoped)", "08:50 run started"],
  },
  {
    id: "workshop",
    state: "blocked",
    currentTask: "Regression triage blocked: analytics export credentials expired",
    lastRun: { id: "run-wo-1", startedAt: iso(5 * HOUR), finishedAt: iso(4.9 * HOUR), status: "error", summary: "PostHog read failed: 401 (expired key)" },
    recentRuns: [
      { id: "run-wo-1", startedAt: iso(5 * HOUR), finishedAt: iso(4.9 * HOUR), status: "error", summary: "PostHog read failed: 401 (expired key)" },
      { id: "run-wo-2", startedAt: iso(29 * HOUR), finishedAt: iso(28.8 * HOUR), status: "ok", summary: "No regressions on deploy 4f2a91c" },
    ],
    logs: ["04:06 BLOCKED: needs new POSTHOG_API_KEY", "04:05 export read returned 401", "04:00 daily triage started"],
  },
  {
    id: "chronicle",
    state: "awaiting_gate",
    currentTask: "Build-in-public post draft (waitlist milestone) awaiting review",
    lastRun: { id: "run-ch-1", startedAt: iso(8 * HOUR), finishedAt: iso(7.8 * HOUR), status: "ok", summary: "Drafted post: '500 on the waitlist' retrospective" },
    recentRuns: [
      { id: "run-ch-1", startedAt: iso(8 * HOUR), finishedAt: iso(7.8 * HOUR), status: "ok", summary: "Drafted post: '500 on the waitlist' retrospective" },
    ],
    logs: ["01:12 gate opened: waitlist post draft", "01:00 progress scan: 6 commits, 1 milestone"],
  },
  {
    id: "chamber",
    state: "idle",
    currentTask: null,
    lastRun: { id: "run-cb-1", startedAt: iso(2 * 24 * HOUR), finishedAt: iso(2 * 24 * HOUR - 0.1 * HOUR), status: "ok", summary: "Briefed: investor intro call (3 attendees)" },
    recentRuns: [
      { id: "run-cb-1", startedAt: iso(2 * 24 * HOUR), finishedAt: iso(2 * 24 * HOUR - 0.1 * HOUR), status: "ok", summary: "Briefed: investor intro call (3 attendees)" },
    ],
    logs: ["No meetings on today's calendar"],
  },
  {
    id: "archive",
    state: "done_recently",
    currentTask: null,
    lastRun: { id: "run-ar-1", startedAt: iso(0.5 * HOUR), finishedAt: iso(0.2 * HOUR), status: "ok", summary: "Synthesized 2 learnings into SKILL.md updates" },
    recentRuns: [
      { id: "run-ar-1", startedAt: iso(0.5 * HOUR), finishedAt: iso(0.2 * HOUR), status: "ok", summary: "Synthesized 2 learnings into SKILL.md updates" },
    ],
    logs: ["08:48 done: 2 skills updated, merge queued for approval", "08:30 weekly synthesis started"],
  },
  {
    id: "watchtower",
    state: "working",
    currentTask: "Monthly portfolio re-balance vs kill-criteria",
    lastRun: { id: "run-wa-1", startedAt: iso(7 * 24 * HOUR), finishedAt: iso(7 * 24 * HOUR - 0.6 * HOUR), status: "ok", summary: "Weekly: 2 competitor moves, 1 channel experiment result" },
    recentRuns: [
      { id: "run-wa-1", startedAt: iso(7 * 24 * HOUR), finishedAt: iso(7 * 24 * HOUR - 0.6 * HOUR), status: "ok", summary: "Weekly: 2 competitor moves, 1 channel experiment result" },
    ],
    logs: ["08:40 evaluating route metrics vs KILL IF thresholds", "08:20 monthly re-balance started"],
  },
];

// ─── Gates: 3 pending (one multi-section) ────────────────────────────────

const GATES: GateDetail[] = [
  {
    id: "gate-001",
    agentId: "signal-post",
    title: "3 drafted replies for r/GetStudying threads",
    payloadSummary: "Review wording before you post them yourself — Signal Post never posts.",
    createdAt: iso(2.9 * HOUR),
    status: "pending",
    sections: [
      {
        heading: "Drafted replies",
        kind: "list",
        content: [
          'Have you tried breaking the material into "can I explain this out loud" checks? That is roughly what we are building toward.',
          "The readiness question is the whole point — happy to share how we are approaching it if useful.",
          "Spaced repetition helped me here; the trick was tracking what I could actually recall unprompted.",
        ],
      },
      {
        heading: "Context",
        kind: "text",
        content: [
          "Channel: reddit · r/GetStudying. Human posts manually after approval — no auto-posting exists.",
        ],
      },
    ],
    artifacts: [{ name: "thread-links.md", description: "The 3 source threads with ICP-fit notes" }],
  },
  {
    id: "gate-002",
    agentId: "studio",
    title: "Clip #7 — Readiness-Score storyboard + shot list",
    payloadSummary: "Multi-section: hook variants, storyboard, shot list, and Higgsfield generation plan.",
    createdAt: iso(19.5 * HOUR),
    status: "pending",
    sections: [
      {
        heading: "Hook variants (scored)",
        kind: "list",
        content: [
          "A (0.82): \"You don't have a memory problem. You have a 'did I actually learn it' problem.\"",
          "B (0.74): \"Stop grading yourself with vibes.\"",
          "C (0.61): \"The last thing you should do before an exam takes 90 seconds.\"",
        ],
      },
      {
        heading: "Storyboard",
        kind: "text",
        content: [
          "Scene 1 — student closes textbook, confident face (2s).",
          "Scene 2 — readiness meter appears, drops to 43% (3s).",
          "Scene 3 — quick-fire recall check montage (4s).",
          "Scene 4 — meter climbs to 91%, CTA overlay (3s).",
        ],
      },
      {
        heading: "Shot list diff vs clip #6",
        kind: "diff",
        content: [
          "- Scene 2: static screenshot of dashboard",
          "+ Scene 2: animated readiness meter (Higgsfield gen)",
          "+ Scene 4: waitlist CTA end-card",
        ],
      },
      {
        heading: "Generation plan",
        kind: "text",
        content: [
          "4 Higgsfield generations (~scenes 1–4), n8n post-processing: resize 9:16, captions, route to review folder. Nothing publishes without a second approval.",
        ],
      },
    ],
    artifacts: [
      { name: "storyboard.pdf", description: "Full storyboard frames" },
      { name: "shotlist.csv", description: "Shot list with durations" },
    ],
  },
  {
    id: "gate-003",
    agentId: "chronicle",
    title: "Build-in-public post: '500 on the waitlist'",
    payloadSummary: "Draft retrospective post for Tue slot; approve wording before you post it.",
    createdAt: iso(7.8 * HOUR),
    status: "pending",
    sections: [
      {
        heading: "Draft",
        kind: "text",
        content: [
          "500 people signed up before we shipped anything. Here's what actually moved the needle (and the two things that did nothing)…",
          "Thread: 1/ the landing page rewrite, 2/ the readiness-score demo GIF, 3/ what flopped.",
        ],
      },
    ],
    artifacts: [{ name: "post-draft.md", description: "Full thread draft, 6 tweets" }],
  },
];

// ─── Tasks ───────────────────────────────────────────────────────────────

const TASKS: TaskSummary[] = [
  { id: "task-01", agentId: "command-center", title: "Compile 07:00 briefing", state: "active" },
  { id: "task-02", agentId: "signal-post", title: "Post 3 r/GetStudying replies", state: "gated", gateId: "gate-001" },
  { id: "task-03", agentId: "studio", title: "Produce Readiness-Score clip #7", state: "gated", gateId: "gate-002" },
  { id: "task-04", agentId: "chronicle", title: "Publish waitlist retrospective", state: "gated", gateId: "gate-003" },
  { id: "task-05", agentId: "ledger", title: "Weekly feedback themes report", state: "active" },
  { id: "task-06", agentId: "workshop", title: "Daily regression triage", state: "blocked" },
  { id: "task-07", agentId: "beacon", title: "Draft 2 comparison pages", state: "queued" },
  { id: "task-08", agentId: "watchtower", title: "Monthly portfolio re-balance", state: "active" },
  { id: "task-09", agentId: "archive", title: "Weekly skill-library synthesis", state: "done" },
  { id: "task-10", agentId: "chamber", title: "Brief Thursday partner call", state: "queued" },
];

// ─── Ledger: 25 deterministic history entries ────────────────────────────

const LEDGER_SEED: Array<[LedgerEntry["kind"], AgentId, string, string, string, number]> = [
  ["gate_approved", "signal-post", "2 replies for r/college", "Good tone, posted both.", "founder", 26],
  ["run_completed", "ledger", "Weekly themes report", "onboarding friction, recall confidence", "ledger", 96],
  ["gate_rejected", "studio", "Clip #5 hook variant B", "Too clickbaity for the brand voice.", "founder", 50],
  ["run_completed", "signal-post", "Daily thread scan", "4 threads surfaced", "signal-post", 27],
  ["gate_approved", "beacon", "Comparison page: vs Anki", "Approved with minor edits.", "founder", 74],
  ["run_completed", "command-center", "Morning briefing", "Delivered 06:58 CET", "command-center", 26],
  ["gate_approved", "chronicle", "Post: readiness-score demo", "Ship it.", "founder", 98],
  ["run_completed", "watchtower", "Weekly competitor scan", "2 moves logged", "watchtower", 168],
  ["gate_deferred", "archive", "Skill merge: outreach templates", "Revisit after the sprint.", "founder", 120],
  ["run_completed", "workshop", "Deploy check 4f2a91c", "No regressions", "workshop", 29],
  ["gate_approved", "studio", "Clip #6 storyboard", "Approved as drafted.", "founder", 122],
  ["run_completed", "chamber", "Investor call brief", "3 attendees briefed", "chamber", 48],
  ["gate_approved", "signal-post", "3 replies for r/GetStudying", "Wording tightened on #2.", "founder", 146],
  ["run_completed", "beacon", "Citation presence scan", "3/20 prompts cite us", "beacon", 72],
  ["gate_rejected", "chronicle", "Post: hiring tease", "Too early to announce.", "founder", 170],
  ["run_completed", "archive", "Skill synthesis", "2 skills updated", "archive", 0.3],
  ["gate_approved", "workshop", "Fix PR: stale Expo docs", "Merged after review.", "founder", 194],
  ["run_completed", "ledger", "Weekly themes report", "waitlist intent, mobile requests", "ledger", 264],
  ["gate_approved", "beacon", "Methodology page draft", "Approved, publishing manually.", "founder", 218],
  ["run_completed", "studio", "Clip #6 shot list", "Ready for generation", "studio", 124],
  ["gate_deferred", "watchtower", "Channel experiment: shorts", "Hold until clip #7 ships.", "founder", 242],
  ["run_completed", "signal-post", "Daily thread scan", "3 threads surfaced", "signal-post", 51],
  ["gate_approved", "chronicle", "Post: schema deep-dive", "Approved.", "founder", 266],
  ["run_completed", "command-center", "Heartbeat sweep", "All agents responsive", "command-center", 2],
  ["gate_approved", "archive", "Skill merge: briefing format", "Approved, nice consolidation.", "founder", 290],
];

const LEDGER: LedgerEntry[] = LEDGER_SEED.map(([kind, agentId, title, note, actor, hoursAgo], i) => ({
  id: `ledger-${String(i + 1).padStart(3, "0")}`,
  kind,
  agentId,
  title,
  note,
  actor,
  at: iso(hoursAgo * HOUR),
}));

// ─── Metrics: 6 cards, green/amber/red mix ───────────────────────────────

const METRICS: MetricCard[] = [
  { id: "m-waitlist", name: "Waitlist signups / wk", value: "58", threshold: "≥ 40", status: "green", killCriteria: "KILL IF < 20/wk for 4 consecutive weeks" },
  { id: "m-community", name: "Community runway (90/10)", value: "Day 34 / 45", threshold: "≥ 45 days before posting", status: "amber", killCriteria: "KILL IF banned or flagged in any target subreddit" },
  { id: "m-citation", name: "AEO citation presence", value: "3 / 20 prompts", threshold: "≥ 5 / 20", status: "red", killCriteria: "KILL IF < 2/20 after 3 monthly scans" },
  { id: "m-briefing", name: "Briefing on-time rate", value: "100%", threshold: "≥ 95% by 07:00 CET", status: "green" },
  { id: "m-spend", name: "API spend (month)", value: "$21.40", threshold: "≤ $50 cap", status: "green", killCriteria: "Hard cap at $50 — alert at 70%" },
  { id: "m-approval", name: "Gate response time", value: "31h median", threshold: "≤ 24h", status: "amber" },
];

// ─── Messages: 4 unread ──────────────────────────────────────────────────

const MESSAGES: AgentMessage[] = [
  { id: "msg-1", agentId: "signal-post", subject: "3 replies ready for review", body: "Drafted 3 replies for r/GetStudying threads. They're on the Gate House desk whenever you're ready.", sentAt: iso(2.8 * HOUR), read: false, gateId: "gate-001" },
  { id: "msg-2", agentId: "workshop", subject: "Blocked: PostHog key expired", body: "Daily triage failed with a 401 — the PostHog read key expired. I need a fresh POSTHOG_API_KEY before tomorrow's run.", sentAt: iso(4.9 * HOUR), read: false },
  { id: "msg-3", agentId: "studio", subject: "Clip #7 storyboard awaiting approval", body: "Storyboard, shot list, and generation plan are gated. Hook variant A scored highest.", sentAt: iso(19.4 * HOUR), read: false, gateId: "gate-002" },
  { id: "msg-4", agentId: "archive", subject: "2 skills updated this week", body: "Synthesized the briefing-format and outreach learnings into SKILL.md updates. Merge is queued for your approval next cycle.", sentAt: iso(0.2 * HOUR), read: false },
];

// ─── Roadmap: the real project state, so the board is useful on day one ──

const ROADMAP: RoadmapItem[] = [
  { id: "rm-01", status: "done", title: "Backend spine (Milestones A–E)", detail: "Supabase schema + RLS, Ledger read-only worker, n8n weekly trigger, dashboard + gate mechanic" },
  { id: "rm-02", status: "done", title: "Town frontend (Gates UI-A → UI-D)", detail: "Walkable town, 5-state villagers, typed-confirmation approvals, HUD, quests, phone rides — all on mock data" },
  { id: "rm-03", status: "done", title: "Game-feel overhaul (UI-B.5)", detail: "Camera zoom, character sprites, day/night, progression layer" },
  { id: "rm-04", status: "in_flight", title: "Town PR review", detail: "milestone-ui-town → milestone-e-dashboard; human review + merge" },
  { id: "rm-05", status: "in_flight", title: "Human infra steps (Gates B/D/E)", detail: "Apply migration to Supabase EU, import n8n workflow + credentials, promote preview deploy" },
  { id: "rm-06", status: "ahead", title: "Wire HttpProvider", detail: "Implement the TODO endpoints against real API routes; NEXT_PUBLIC_CC_PROVIDER=http; keep the agent_runs audit row on every decision" },
  { id: "rm-07", status: "ahead", title: "Phase 1 agents live", detail: "Studio (Higgsfield clips), Beacon (GEO drafts), Workshop (regression triage) — each behind its own gate" },
  { id: "rm-08", status: "ahead", title: "Phase 2 flywheel", detail: "Chamber briefs, Watchtower monthly re-balance, Archive full skill library" },
];

// ─── Provider ────────────────────────────────────────────────────────────

export class MockProvider implements CommandCenterAdapter {
  private agents = clone(AGENTS);
  private gates = clone(GATES);
  private tasks = clone(TASKS);
  private ledger = clone(LEDGER);
  private metrics = clone(METRICS);
  private messages = clone(MESSAGES);
  private decisionCounter = 0;
  private taskCounter = 0;

  constructor() {
    const rosterIds = new Set(AGENT_ROSTER.map((a) => a.id));
    for (const agent of this.agents) {
      if (!rosterIds.has(agent.id)) throw new Error(`Fixture agent not in roster: ${agent.id}`);
    }
  }

  async getAgents(): Promise<AgentStatus[]> {
    return clone(this.agents);
  }

  async getTasks(): Promise<TaskSummary[]> {
    return clone(this.tasks);
  }

  async getGates(filter?: GateFilter): Promise<Gate[]> {
    return clone(
      this.gates
        .filter((g) => (filter?.status ? g.status === filter.status : true))
        .filter((g) => (filter?.agentId ? g.agentId === filter.agentId : true))
        .map(({ sections: _s, artifacts: _a, ...gate }) => gate as Gate),
    );
  }

  async getGate(id: string): Promise<GateDetail> {
    const gate = this.gates.find((g) => g.id === id);
    if (!gate) throw new Error(`Unknown gate: ${id}`);
    return clone(gate);
  }

  async approveGate(id: string, note: string): Promise<GateDecisionReceipt> {
    return this.decide(id, "approved", note);
  }

  async rejectGate(id: string, note: string): Promise<GateDecisionReceipt> {
    return this.decide(id, "rejected", note);
  }

  async deferGate(id: string, note: string): Promise<GateDecisionReceipt> {
    return this.decide(id, "deferred", note);
  }

  async getLedger(query: LedgerQuery): Promise<LedgerEntry[]> {
    const text = query.text?.toLowerCase();
    const results = this.ledger
      .filter((e) => (query.agentId ? e.agentId === query.agentId : true))
      .filter((e) => (query.kind ? e.kind === query.kind : true))
      .filter((e) =>
        text ? `${e.title} ${e.note} ${e.agentId}`.toLowerCase().includes(text) : true,
      )
      .sort((a, b) => b.at.localeCompare(a.at));
    return clone(results.slice(0, query.limit ?? 100));
  }

  async getMetrics(): Promise<MetricCard[]> {
    return clone(this.metrics);
  }

  async getMessages(): Promise<AgentMessage[]> {
    return clone(this.messages);
  }

  async markMessageRead(id: string): Promise<void> {
    const msg = this.messages.find((m) => m.id === id);
    if (msg) msg.read = true;
  }

  async getSeason(): Promise<SeasonInfo> {
    return { label: "Phase 0 · Hub Launch Sprint" };
  }

  async getRoadmap(): Promise<RoadmapItem[]> {
    return clone(ROADMAP);
  }

  /**
   * Founder assigns a task: it joins the queue for normal dispatch. This
   * never triggers execution — it is an instruction row, not an action.
   */
  async requestTask(request: TaskRequest): Promise<TaskRequestReceipt> {
    if (!AGENT_ROSTER.some((a) => a.id === request.agentId)) {
      throw new Error(`Unknown roster agent: ${request.agentId}`);
    }
    if (request.title.trim().length === 0) throw new Error("A task title is required.");
    const taskId = `task-f${++this.taskCounter}`;
    this.tasks.unshift({
      id: taskId,
      agentId: request.agentId,
      title: request.title.trim(),
      state: "queued",
      requestedBy: "founder",
    });
    return {
      taskId,
      agentId: request.agentId,
      title: request.title.trim(),
      requestedBy: "founder",
      requestedAt: new Date().toISOString(),
    };
  }

  /**
   * The one mutation path. Mirrors the real contract: a gate decision is a
   * deliberate, noted, audited human action — status flip + ledger row +
   * agent state update, atomically, and only ever called from the
   * confirmation dialog.
   */
  private decide(
    id: string,
    decision: Exclude<GateStatus, "pending">,
    note: string,
  ): GateDecisionReceipt {
    const gate = this.gates.find((g) => g.id === id);
    if (!gate) throw new Error(`Unknown gate: ${id}`);
    if (gate.status !== "pending") throw new Error(`Gate ${id} already resolved: ${gate.status}`);
    if (note.trim().length === 0) throw new Error("A decision note is required.");

    gate.status = decision;
    const decidedAt = new Date().toISOString();
    const ledgerEntryId = `ledger-d${++this.decisionCounter}`;
    const kind =
      decision === "approved" ? "gate_approved" : decision === "rejected" ? "gate_rejected" : "gate_deferred";
    this.ledger.unshift({
      id: ledgerEntryId,
      kind,
      agentId: gate.agentId,
      title: gate.title,
      note,
      actor: "founder",
      at: decidedAt,
    });

    const task = this.tasks.find((t) => t.gateId === id);
    if (task) task.state = decision === "approved" ? "active" : decision === "rejected" ? "done" : "queued";

    const stillGated = this.gates.some((g) => g.agentId === gate.agentId && g.status === "pending");
    const agent = this.agents.find((a) => a.id === gate.agentId);
    if (agent && !stillGated) {
      agent.state = decision === "approved" ? "done_recently" : "idle";
    }

    return { gateId: id, decision, note, decidedBy: "founder", decidedAt, ledgerEntryId };
  }
}
