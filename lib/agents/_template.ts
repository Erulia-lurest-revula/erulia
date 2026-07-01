import type { Json } from "@/lib/supabase/types";

/**
 * The agent contract (BUILD-BRIEF §6). Every later agent (Signal Post, Studio,
 * Beacon, …) implements `run()` so they are drop-in.
 *
 * A 'draft'/'act' agent NEVER performs the side-effect itself. It returns a
 * `GateDraft`; the dashboard resolves it, and — only after a human Approve — a
 * separate, explicitly-scoped executor performs the action and writes the
 * approving `agent_runs` row. No executor is built in this brief.
 */
export type AgentGroup = "core" | "marketing" | "product" | "knowledge";
export type AgentModelLane = "haiku" | "sonnet" | "opus";
export type AgentScope = "read-only" | "draft" | "act";

/**
 * A model call, as agents see it. Structurally satisfied by
 * `runModel` in `lib/anthropic.ts`; injected so agent logic stays pure and
 * testable (no network, no `server-only` import).
 */
export interface ModelRunner {
  (args: {
    lane: AgentModelLane;
    system: string;
    user: string;
    maxTokens?: number;
  }): Promise<{
    text: string;
    tokensIn: number;
    tokensOut: number;
    costUsd: number;
    model: string;
  }>;
}

/** A gate a draft/act agent proposes. The agent never acts on it. */
export interface GateDraft {
  kind: string;
  hard: boolean;
  summary: string;
  payload: Json;
}

/** Token accounting from the model call(s), for the `agent_runs` row. */
export interface RunUsage {
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
}

/**
 * Everything an agent's `run()` may produce. A read-only agent returns a
 * report and no gate; a draft/act agent returns gate(s), optionally with a
 * report. `status: "error"` means the run degraded visibly (soft-fail) rather
 * than throwing — the trigger/cron must survive a bad cycle.
 */
export interface RunResult {
  status: "success" | "error";
  report?: { period: string; body: Json };
  gates?: GateDraft[];
  usage?: RunUsage;
  summary: string;
}

export interface RunContext {
  /** Reporting window, e.g. "2026-06-24/2026-07-01". */
  period: string;
  /** Injected clock so runs are deterministic and testable. */
  now: Date;
}

export interface Agent<Ctx extends RunContext = RunContext> {
  id: string;
  kind: string;
  group: AgentGroup;
  model: AgentModelLane; // difficulty lane
  scope: AgentScope; // never default to 'act'
  run(ctx: Ctx): Promise<RunResult>;
}
