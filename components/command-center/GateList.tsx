import type { GateVM } from "./types";
import type { GateAction } from "./CommandCenter";

export function GateList({
  gates,
  busyId,
  onResolve,
}: {
  gates: GateVM[];
  busyId: string | null;
  onResolve: (id: string, action: GateAction) => void;
}) {
  return (
    <div className="ec-card">
      <div className="ec-card__hd">
        <span className="ec-card__ttl">Needs your decision</span>
        <span className={`ec-card__count${gates.length ? "" : " zero"}`}>{gates.length}</span>
      </div>
      <div className="ec-card__bd">
        {gates.length === 0 ? (
          <div className="ec-empty">
            <b>All clear.</b> No pending decisions — agents are drafting the next cycle.
          </div>
        ) : (
          gates.map((g) => (
            <div className="ec-gate" key={g.id}>
              <div className="ec-gate__top">
                <span className={`ec-gate__badge${g.hard ? " hard" : ""}`}>
                  {g.kind.replace(/_/g, " ")}
                </span>
                <span className="ec-gate__from">{g.agentName}</span>
              </div>
              <p className="ec-gate__txt">{g.summary}</p>
              <div className="ec-gate__act">
                <button
                  className="ec-btn ec-btn--ok"
                  disabled={busyId === g.id}
                  onClick={() => onResolve(g.id, "approve")}
                >
                  Approve
                </button>
                <button
                  className="ec-btn"
                  disabled={busyId === g.id}
                  onClick={() => onResolve(g.id, "hold")}
                >
                  Hold
                </button>
                <button
                  className="ec-btn"
                  disabled={busyId === g.id}
                  onClick={() => onResolve(g.id, "edit")}
                >
                  Edit
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
