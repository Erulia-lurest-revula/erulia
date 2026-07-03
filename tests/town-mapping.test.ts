/**
 * Milestone F: the DB→adapter mappers are the honesty boundary — the 5-state
 * villager machine and the ledger must derive from real rows only. These
 * pure-function tests lock that down without a database.
 */

import { describe, expect, it } from "vitest";
import {
  buildLedger,
  deriveMessages,
  deriveMetrics,
  mapGateStatus,
  mapTask,
  visualState,
  type AgentRow,
  type GateRow,
  type RunRow,
  type TaskRow,
} from "@/lib/command-center/server/mapping";

const NOW = Date.parse("2026-07-03T12:00:00.000Z");
const agent = (over: Partial<AgentRow> = {}): AgentRow => ({
  id: "ledger",
  status: "idle",
  last_run_at: null,
  ...over,
});
const run = (over: Partial<RunRow> = {}): RunRow => ({
  id: "r1",
  agent_id: "ledger",
  started_at: "2026-07-03T10:00:00.000Z",
  finished_at: "2026-07-03T10:05:00.000Z",
  status: "success",
  summary: "did a thing",
  approved_by: null,
  ...over,
});

describe("visualState — 5-state machine from real rows", () => {
  it("awaiting_gate wins over everything when a gate is pending", () => {
    expect(visualState(agent({ status: "issue" }), true, [run({ status: "running" })], NOW)).toBe(
      "awaiting_gate",
    );
  });
  it("blocked when the agent row is in issue", () => {
    expect(visualState(agent({ status: "issue" }), false, [], NOW)).toBe("blocked");
  });
  it("working when a run is in progress", () => {
    expect(visualState(agent(), false, [run({ status: "running", finished_at: null })], NOW)).toBe(
      "working",
    );
  });
  it("done_recently within the hour, then idle", () => {
    const justNow = new Date(NOW - 5 * 60_000).toISOString();
    expect(visualState(agent(), false, [run({ finished_at: justNow })], NOW)).toBe("done_recently");
    const old = new Date(NOW - 5 * 60 * 60_000).toISOString();
    expect(visualState(agent(), false, [run({ finished_at: old })], NOW)).toBe("idle");
  });
});

describe("mapGateStatus", () => {
  it("collapses schema states into the town's 4", () => {
    expect(mapGateStatus("pending")).toBe("pending");
    expect(mapGateStatus("editing")).toBe("pending");
    expect(mapGateStatus("approved")).toBe("approved");
    expect(mapGateStatus("rejected")).toBe("rejected");
    expect(mapGateStatus("held")).toBe("deferred");
    expect(mapGateStatus("deferred")).toBe("deferred");
  });
});

describe("mapTask", () => {
  const task = (over: Partial<TaskRow> = {}): TaskRow => ({
    id: "t1",
    agent_id: "studio",
    title: "Ship clip",
    state: "open",
    meta: null,
    ...over,
  });
  it("is gated only when linked to a pending gate", () => {
    const map = new Map([["t1", "gate-9"]]);
    expect(mapTask(task(), map)).toMatchObject({ state: "gated", gateId: "gate-9" });
    expect(mapTask(task(), new Map())).toMatchObject({ state: "queued" });
    expect(mapTask(task(), new Map())).not.toHaveProperty("gateId");
  });
  it("surfaces founder-assigned tasks", () => {
    const t = mapTask(task({ meta: { requested_by: "founder" } }), new Map());
    expect(t.requestedBy).toBe("founder");
  });
});

describe("buildLedger", () => {
  const gate = (over: Partial<GateRow>): GateRow => ({
    id: "g1",
    agent_id: "signal-post",
    kind: "social_post",
    summary: "3 replies",
    payload: {},
    state: "approved",
    created_at: "2026-07-03T09:00:00.000Z",
    resolved_at: "2026-07-03T11:00:00.000Z",
    resolution_note: "ship it",
    ...over,
  });
  it("shows a decision once (approval run row excluded) and sorts newest-first", () => {
    const gates = [gate({}), gate({ id: "g2", state: "rejected", resolved_at: "2026-07-03T11:30:00.000Z", resolution_note: "no" })];
    const runs = [
      run({ id: "audit", approved_by: "owner", finished_at: "2026-07-03T11:00:00.000Z" }), // approval audit — excluded
      run({ id: "worker", approved_by: null, finished_at: "2026-07-03T08:00:00.000Z", summary: "weekly themes" }),
    ];
    const ledger = buildLedger(gates, runs);
    expect(ledger.map((e) => e.id)).toEqual(["gate-g2", "gate-g1", "run-worker"]);
    expect(ledger[0]).toMatchObject({ kind: "gate_rejected", note: "no", actor: "founder" });
  });
});

describe("deriveMetrics", () => {
  it("reports blocked-agent count from real status", () => {
    const agents = [agent({ id: "workshop", status: "issue" }), agent({ id: "ledger" })];
    const metric = deriveMetrics([], agents, NOW).find((m) => m.id === "m-blocked");
    expect(metric).toMatchObject({ value: "1", status: "red" });
  });
});

describe("deriveMessages", () => {
  it("marks dismissed message ids as read", () => {
    const gates: GateRow[] = [
      {
        id: "abc",
        agent_id: "studio",
        kind: "clip",
        summary: "Clip #7",
        payload: {},
        state: "pending",
        created_at: "2026-07-03T10:00:00.000Z",
        resolved_at: null,
        resolution_note: null,
      },
    ];
    const unread = deriveMessages(gates, [], []);
    expect(unread[0]).toMatchObject({ id: "msg-gate-abc", read: false, gateId: "abc" });
    const read = deriveMessages(gates, [], [], new Set(["msg-gate-abc"]));
    expect(read[0]!.read).toBe(true);
  });
});
