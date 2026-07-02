import type { FeedVM } from "./types";

export function Feed({ items }: { items: FeedVM[] }) {
  return (
    <div className="ec-card">
      <div className="ec-card__hd">
        <span className="ec-card__ttl">Activity</span>
      </div>
      <div className="ec-card__bd">
        <ul className="ec-feed">
          {items.length === 0 ? (
            <li>
              <span className="ec-feed__m">No activity yet.</span>
            </li>
          ) : (
            items.map((f) => (
              <li key={f.id}>
                <span className="ec-feed__t">{f.time}</span>
                <span className={`ec-feed__m ${f.tone}`}>{f.message}</span>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
