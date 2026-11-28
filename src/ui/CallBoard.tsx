import { isBookable, isRedFlagged, rankOffers } from '../brokers/negotiate';
import { brokerById } from '../data/seed';
import type { Offer, OfferFlag } from '../data/types';
import type { CallView } from '../flow/session';
import { formatIndian } from '../understand/numbers';

interface CallBoardProps {
  calls: CallView[];
  /** Once calls are over, cards are ranked best first instead of grouped by wave. */
  ranked: boolean;
  /** Broker ids in the offer Sauda is putting to the owner. */
  proposed: string[];
}

const flagLabels: Record<OfferFlag, string> = {
  too_high: 'Too high',
  advance: 'Asks advance',
  late: 'Late',
  below_floor: 'Below floor',
};

function statusOf(call: CallView): { label: string; tone: string } {
  if (call.confirmed) return { label: 'Booked', tone: 'booked' };
  if (call.status === 'ringing') return { label: 'Ringing', tone: 'ringing' };
  if (call.status === 'talking') return { label: 'On call', tone: 'talking' };
  const offer = call.offer;
  if (!offer) return { label: 'No load', tone: 'muted' };
  if (isRedFlagged(offer)) return { label: 'Red flag', tone: 'red' };
  if (offer.kind === 'part') return { label: 'Part load', tone: 'offer' };
  if (isBookable(offer)) return { label: 'Offer', tone: 'offer' };
  return { label: 'Offer', tone: 'muted' };
}

function PriceTrail({ offer }: { offer: Offer }) {
  return (
    <span className="callcard__prices">
      {offer.priceHistory.map((price, i) => (
        <span key={i} className={i === offer.priceHistory.length - 1 ? 'callcard__price' : 'callcard__price callcard__price--old'}>
          ₹{formatIndian(price)}
        </span>
      ))}
    </span>
  );
}

function CallCard({ call, proposed, rank }: { call: CallView; proposed: boolean; rank: number | null }) {
  const broker = brokerById(call.brokerId);
  const status = statusOf(call);
  const last = call.lines.at(-1);
  const offer = call.offer;

  return (
    <li className={`callcard${proposed ? ' callcard--proposed' : ''}${call.confirmed ? ' callcard--booked' : ''}`}>
      <div className="callcard__top">
        {rank !== null && <span className="callcard__rank">{rank}</span>}
        <span className="callcard__name">{broker.name}</span>
        {broker.trusted && <span className="callcard__trusted">Trusted</span>}
        <span className={`callcard__status callcard__status--${status.tone}`}>{status.label}</span>
      </div>
      {offer && (
        <div className="callcard__offer">
          <PriceTrail offer={offer} />
          <span className="callcard__tags">
            {offer.kind === 'part' && (
              <span className="tag">
                {offer.tonnes} t, +{offer.detourKm} km
              </span>
            )}
            {offer.flags.map((flag) => (
              <span key={flag} className={`tag${flag === 'too_high' || flag === 'advance' ? ' tag--red' : ''}`}>
                {flagLabels[flag]}
              </span>
            ))}
          </span>
        </div>
      )}
      {last && !call.confirmed && (
        <p key={call.lines.length} className="callcard__line">
          <span className="callcard__who">{last.who === 'sauda' ? 'Sauda' : broker.name.split(' ')[0]}:</span> {last.line.show}
        </p>
      )}
    </li>
  );
}

export function CallBoard({ calls, ranked, proposed }: CallBoardProps) {
  if (ranked) {
    const order = rankOffers(calls.flatMap((c) => (c.offer ? [c.offer] : []))).map((o) => o.brokerId);
    const position = (c: CallView) => (order.includes(c.brokerId) ? order.indexOf(c.brokerId) : order.length);
    const sorted = [...calls].sort((a, b) => position(a) - position(b));
    return (
      <section className="board" aria-label="Broker offers">
        <h2 className="board__title">Offers, best first</h2>
        <ul className="board__list">
          {sorted.map((call) => (
            <CallCard key={call.brokerId} call={call} proposed={proposed.includes(call.brokerId)} rank={call.offer ? position(call) + 1 : null} />
          ))}
        </ul>
      </section>
    );
  }

  const waves = [1, 2] as const;
  return (
    <section className="board" aria-label="Broker calls">
      {waves.map((wave) => {
        const group = calls.filter((c) => c.wave === wave);
        if (group.length === 0) return null;
        return (
          <div key={wave}>
            <h2 className="board__title">{wave === 1 ? `Calling ${group.length} trusted brokers` : `Calling ${group.length} more brokers`}</h2>
            <ul className="board__list">
              {group.map((call) => (
                <CallCard key={call.brokerId} call={call} proposed={false} rank={null} />
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
