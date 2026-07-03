/** Gate UI-E: HQ adapter extension — roadmap + founder task assignment. */

import { describe, expect, it } from "vitest";
import { MockProvider } from "@/lib/command-center/mock-provider";

describe("getRoadmap", () => {
  it("returns items in all three columns", async () => {
    const provider = new MockProvider();
    const roadmap = await provider.getRoadmap();
    for (const status of ["done", "in_flight", "ahead"] as const) {
      expect(roadmap.some((item) => item.status === status)).toBe(true);
    }
  });
});

describe("requestTask (assign ≠ execute)", () => {
  it("queues a founder-assigned task visible in getTasks", async () => {
    const provider = new MockProvider();
    const receipt = await provider.requestTask({
      agentId: "beacon",
      title: "Draft a comparison page vs Anki",
      note: "Focus on readiness scoring",
    });
    expect(receipt.requestedBy).toBe("founder");
    const tasks = await provider.getTasks();
    const task = tasks.find((t) => t.id === receipt.taskId);
    expect(task).toMatchObject({
      agentId: "beacon",
      title: "Draft a comparison page vs Anki",
      state: "queued", // queued for dispatch — never running/executing
      requestedBy: "founder",
    });
  });

  it("rejects unknown agents and empty titles", async () => {
    const provider = new MockProvider();
    await expect(
      provider.requestTask({ agentId: "not-an-agent" as never, title: "x", note: "" }),
    ).rejects.toThrow(/Unknown roster agent/);
    await expect(
      provider.requestTask({ agentId: "beacon", title: "   ", note: "" }),
    ).rejects.toThrow(/title is required/);
  });

  it("never mutates agent state or the ledger (no simulated activity)", async () => {
    const provider = new MockProvider();
    const agentsBefore = await provider.getAgents();
    const ledgerBefore = await provider.getLedger({ limit: 100 });
    await provider.requestTask({ agentId: "chamber", title: "Brief Friday's call", note: "" });
    expect(await provider.getAgents()).toEqual(agentsBefore);
    expect(await provider.getLedger({ limit: 100 })).toEqual(ledgerBefore);
  });
});
