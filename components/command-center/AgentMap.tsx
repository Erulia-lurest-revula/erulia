import { buildingSvg, districtClass, HUB_ID, statusClass } from "./layout";
import type { AgentVM } from "./types";

export function AgentMap({
  agents,
  selected,
  onSelect,
}: {
  agents: AgentVM[];
  selected: string | null;
  onSelect: (id: string | null) => void;
}) {
  const hub = agents.find((a) => a.id === HUB_ID);

  return (
    <div className="ec-map">
      <svg
        className="ec-map__paths"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {hub &&
          agents
            .filter((a) => a.id !== HUB_ID)
            .map((a) => (
              <line
                key={a.id}
                x1={hub.x}
                y1={hub.y + 3}
                x2={a.x}
                y2={a.y}
                stroke="var(--line)"
                strokeWidth={selected === a.id ? 1.1 : 0.55}
                strokeDasharray={selected === a.id ? "0" : "2 1.6"}
                vectorEffect="non-scaling-stroke"
              />
            ))}
      </svg>

      {agents.map((a) => (
        <button
          key={a.id}
          type="button"
          className={`ec-bldg ${districtClass(a.group)}${a.group === "core" ? " ec-bldg--core" : ""}${
            selected === a.id ? " ec-bldg--sel" : ""
          }`}
          style={{ left: `${a.x}%`, top: `${a.y}%` }}
          aria-label={`${a.name} — ${a.status}`}
          aria-pressed={selected === a.id}
          onClick={() => onSelect(selected === a.id ? null : a.id)}
        >
          <span dangerouslySetInnerHTML={{ __html: buildingSvg(a.type) }} />
          <span className={`ec-bldg__plate ${districtClass(a.group)}`}>
            <span className={`ec-dot ${statusClass(a.status)}`} />
            <span className="ec-bldg__txt">
              <span className="ec-bldg__name">{a.name}</span>
              <span className="ec-bldg__agent">{a.kind}</span>
            </span>
          </span>
        </button>
      ))}

      <div className="ec-map__legend">
        <span>
          <i className="ec-swatch is-healthy" />
          healthy
        </span>
        <span>
          <i className="ec-swatch is-attention" />
          needs you
        </span>
        <span>
          <i className="ec-swatch is-idle" />
          idle
        </span>
        <span>
          <i className="ec-swatch is-issue" />
          issue
        </span>
      </div>
    </div>
  );
}
