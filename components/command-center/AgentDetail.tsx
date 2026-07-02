import type { ReactNode } from "react";
import { statusClass } from "./layout";
import type { AgentVM } from "./types";

function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="ec-det__row">
      <span className="ec-det__k">{k}</span>
      <span className="ec-det__v">{children}</span>
    </div>
  );
}

export function AgentDetail({ agent, onBack }: { agent: AgentVM; onBack: () => void }) {
  return (
    <div className="ec-card">
      <div className="ec-card__hd">
        <span className="ec-card__ttl">{agent.name}</span>
        <button className="ec-back" type="button" onClick={onBack}>
          ← all agents
        </button>
      </div>
      <div className="ec-card__bd">
        <Row k="agent">{agent.kind}</Row>
        <Row k="status">
          <span
            className={`ec-dot ${statusClass(agent.status)}`}
            style={{ display: "inline-block", verticalAlign: "middle", marginRight: 6 }}
          />
          {agent.status}
        </Row>
        <Row k="model">
          <span className="ec-chip">{agent.model}</span>
        </Row>
        <Row k="trigger">{agent.trigger ?? "—"}</Row>
        <Row k="scope">
          <span className="ec-chip ec-chip--ro">{agent.scope}</span>
        </Row>
        <Row k="last run">{agent.lastRun ?? "—"}</Row>
        <div className="ec-det__out">
          <span className="ec-det__k">latest output</span>
          {agent.latestOutput ?? "No report yet."}
        </div>
      </div>
    </div>
  );
}
