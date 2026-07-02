export type Status = "healthy" | "attention" | "idle" | "issue";
export type Group = "core" | "marketing" | "product" | "knowledge";
export type BuildingType = "hall" | "tower" | "post" | "lab" | "house";

/** An agent as the dashboard renders it: DB state + static map placement. */
export interface AgentVM {
  id: string;
  name: string;
  kind: string;
  group: Group;
  status: Status;
  model: string; // haiku | sonnet | opus
  trigger: string | null;
  scope: string; // read-only | draft | act
  lastRun: string | null; // human-friendly
  x: number;
  y: number;
  type: BuildingType;
  latestOutput: string | null;
}

export interface GateVM {
  id: string;
  agentId: string;
  agentName: string;
  kind: string;
  hard: boolean;
  summary: string;
}

export interface FeedVM {
  id: string;
  time: string; // HH:MM
  message: string;
  tone: "" | "ok" | "hold";
}

export interface CommandCenterData {
  agents: AgentVM[];
  gates: GateVM[];
  feed: FeedVM[];
  runHours: { hour: number; status: Status }[];
  ownerEmail: string | null;
}
