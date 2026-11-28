import type { LoadRequest } from '../data/types';
import type { RequestStatus } from '../flow/session';
import { formatIndian } from '../understand/numbers';

interface RequestCardProps {
  request: LoadRequest;
  status: RequestStatus;
}

const statusLabel: Record<RequestStatus, string> = {
  idle: 'Waiting',
  collecting: 'Filling in',
  confirmed: 'Confirmed',
  declined: 'Not needed',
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

export function RequestCard({ request, status }: RequestCardProps) {
  const rows: { label: string; value: string | null }[] = [
    { label: 'From', value: request.from },
    { label: 'To', value: request.to },
    { label: 'Load', value: request.tonnes !== null ? `${request.tonnes} tonnes` : null },
    { label: 'Ready by', value: request.readyBy ? readyByLabel(request.readyBy) : null },
    { label: 'Lowest fare', value: request.floorPrice !== null ? `₹${formatIndian(request.floorPrice)}` : null },
  ];

  return (
    <section className={`request request--${status}`} aria-label="Return load request">
      <header className="request__header">
        <span className="request__title">Return load</span>
        <span className={`request__status request__status--${status}`}>{statusLabel[status]}</span>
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
