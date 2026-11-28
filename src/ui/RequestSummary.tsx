import type { LoadRequest } from '../data/types';
import { formatIndian } from '../understand/numbers';

/** One pinned line with the confirmed request, so the call board gets the screen. */
export function RequestSummary({ request }: { request: LoadRequest }) {
  const time = request.readyBy?.toLocaleTimeString('en-IN', { hour: 'numeric', hour12: true });
  return (
    <section className="summary" aria-label="Confirmed request">
      <span className="summary__route">
        {request.from} → {request.to}
      </span>
      <span className="summary__meta">
        {request.tonnes} t · by {time} · min ₹{formatIndian(request.floorPrice ?? 0)}
      </span>
    </section>
  );
}
