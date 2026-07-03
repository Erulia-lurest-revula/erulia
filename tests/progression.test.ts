/** Gate UI-B.5: XP/hearts/streak derive from real adapter data (directive §4/§5). */

import { describe, expect, it } from "vitest";
import type { AgentStatus, LedgerEntry } from "@/lib/command-center/adapter";
import {
  hearts,
  nextLevelXp,
  townLevel,
  townXp,
  unblockedStreak,
  XP_PER_APPROVAL,
} from "@/lib/command-center/progression";
import { MockProvider } from "@/lib/command-center/mock-provider";

const entry = (kind: LedgerEntry["kind"], agentId = "studio"): LedgerEntry => ({
  id: `e-${Math.random()}`,
  kind,
  agentId: agentId as LedgerEntry["agentId"],
  title: "t",
  note: "n",
  actor: "founder",
  at: new Date().toISOString(),
});

describe("town XP", () => {
  it("counts only approved gates", () => {
    const entries = [
      entry("gate_approved"),
      entry("gate_approved"),
      entry("gate_rejected"),
      entry("run_completed"),
    ];
    expect(townXp(entries)).toBe(2 * XP_PER_APPROVAL);
  });

  it("levels at the documented thresholds", () => {
    expect(townLevel(0)).toBe(0);
    expect(townLevel(40)).toBe(1);
    expect(townLevel(120)).toBe(2);
    expect(townLevel(239)).toBe(2);
    expect(townLevel(240)).toBe(3);
    expect(nextLevelXp(0)).toBe(40);
    expect(nextLevelXp(240)).toBeNull();
  });

  it("derives from the mock fixture's real ledger (approving adds XP)", async () => {
    const provider = new MockProvider();
    const before = townXp(await provider.getLedger({ limit: 100 }));
    await provider.approveGate("gate-001", "looks good");
    const after = townXp(await provider.getLedger({ limit: 100 }));
    expect(after).toBe(before + XP_PER_APPROVAL);
  });
});

describe("friendship hearts", () => {
  it("counts per-agent approvals, capped at 5", () => {
    const entries = [
      ...Array.from({ length: 7 }, () => entry("gate_approved", "studio")),
      entry("gate_approved", "beacon"),
      entry("gate_rejected", "studio"),
    ];
    expect(hearts(entries, "studio")).toBe(5);
    expect(hearts(entries, "beacon")).toBe(1);
    expect(hearts(entries, "ledger")).toBe(0);
  });
});

describe("unblocked streak", () => {
  const agent = (id: string, state: AgentStatus["state"], errorDaysAgo?: number): AgentStatus => ({
    id: id as AgentStatus["id"],
    state,
    currentTask: null,
    lastRun: null,
    recentRuns:
      errorDaysAgo === undefined
        ? []
        : [
            {
              id: "r",
              startedAt: new Date(Date.now() - errorDaysAgo * 86_400_000).toISOString(),
              finishedAt: new Date(Date.now() - errorDaysAgo * 86_400_000).toISOString(),
              status: "error",
              summary: "boom",
            },
          ],
    logs: [],
  });

  it("is zero while any agent is blocked", () => {
    const streak = unblockedStreak([agent("ledger", "idle"), agent("workshop", "blocked")]);
    expect(streak).toEqual({ days: 0, blockedBy: "workshop" });
  });

  it("counts days since the last errored run otherwise", () => {
    const streak = unblockedStreak([agent("ledger", "idle", 4.5), agent("studio", "working")]);
    expect(streak.days).toBe(4);
    expect(streak.blockedBy).toBeNull();
  });
});
