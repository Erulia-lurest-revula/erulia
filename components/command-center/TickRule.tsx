import { statusClass } from "./layout";
import type { Status } from "./types";

export function TickRule({ runs }: { runs: { hour: number; status: Status }[] }) {
  const ticks = Array.from({ length: 25 }, (_, h) => h);
  return (
    <div className="ec-rule">
      <div className="ec-rule__label">Cycle timeline — agent runs, last 24h</div>
      <div className="ec-rule__track">
        {ticks.map((h) => (
          <div
            key={h}
            className={`ec-tick${h % 6 === 0 ? " ec-tick--major" : ""}`}
            style={{ left: `${(h / 24) * 100}%` }}
          />
        ))}
        {runs.map((r, i) => (
          <div key={i} className="ec-run" style={{ left: `${(r.hour / 24) * 100}%` }}>
            <span className={`ec-run__dot ${statusClass(r.status)}`} />
            <span className="ec-run__t">{r.hour.toFixed(1).replace(".0", "")}h</span>
          </div>
        ))}
      </div>
    </div>
  );
}
