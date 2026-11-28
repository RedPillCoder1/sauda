import type { LoadRequest } from '../data/types';
import type { Stage } from '../flow/machine';
import { formatIndian } from '../understand/numbers';

interface RequestCardProps {
  request: LoadRequest;
  stage: Stage;
}

const statusOf: Partial<Record<Stage, { label: string; tone: 'neutral' | 'active' | 'done' }>> = {
  asking: { label: 'Filling in', tone: 'active' },
  readback: { label: 'Checking', tone: 'active' },
  draft: { label: 'Saved for later', tone: 'neutral' },
  declined: { label: 'Not needed', tone: 'neutral' },
  calling: { label: 'Searching', tone: 'done' },
};

function readyByLabel(date: Date, now = new Date()): string {
  const days = Math.round(
    (new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() -
      new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) /
      86400000,
  );
  const day =
    days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const time = date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(':00', '');
  return `${day}, ${time}`;
}

export function RequestCard({ request, stage }: RequestCardProps) {
  const status = statusOf[stage] ?? { label: 'Waiting', tone: 'neutral' };
  const rows: { label: string; value: string | null }[] = [
    { label: 'From', value: request.from },
    { label: 'To', value: request.to },
    { label: 'Load', value: request.tonnes !== null ? `${request.tonnes} tonnes` : null },
    { label: 'Ready by', value: request.readyBy ? readyByLabel(request.readyBy) : null },
    { label: 'Lowest fare', value: request.floorPrice !== null ? `₹${formatIndian(request.floorPrice)}` : null },
  ];

  return (
    <section className="request" aria-label="Return load request">
      <header className="request__header">
        <span className="request__title">Return load</span>
        <span className={`request__status request__status--${status.tone}`}>{status.label}</span>
      </header>
      <dl className="request__rows">
        {rows.map((row) => (
          <div key={row.label} className="request__row">
            <dt>{row.label}</dt>
            {row.value ? (
              <dd key={row.value} className="request__value">
                {row.value}
              </dd>
            ) : (
              <dd className="request__value request__value--empty">Not said yet</dd>
            )}
          </div>
        ))}
      </dl>
    </section>
  );
}
