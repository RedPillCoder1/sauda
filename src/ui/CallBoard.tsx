import { isBookable, isRedFlagged, rankOffers } from '../brokers/negotiate';
import { brokerById } from '../data/seed';
import type { OfferFlag } from '../data/types';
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
  unclear: 'Owner check needed',
};

function statusOf(call: CallView): { label: string; tone: string } {
  if (call.confirmed) return { label: 'Booked', tone: 'booked' };
  if (call.status === 'ringing') return { label: call.channel === 'app' ? 'Sending' : 'Ringing', tone: 'ringing' };
  if (call.status === 'talking') return { label: call.channel === 'app' ? 'In app' : 'On call', tone: 'talking' };
  const offer = call.offer;
  if (!offer) return { label: 'No load', tone: 'muted' };
  if (offer.flags.includes('unclear')) return { label: 'No firm rate', tone: 'warn' };
  if (isRedFlagged(offer)) return { label: 'Red flag', tone: 'red' };
  if (offer.kind === 'part') return { label: 'Part load', tone: 'offer' };
  if (isBookable(offer)) return { label: 'Offer', tone: 'offer' };
  return { label: 'Offer', tone: 'muted' };
}

/** Every price the broker has named, oldest struck through, so the bargaining is visible. */
function PriceTrail({ prices }: { prices: number[] }) {
  if (prices.length === 0) return <span className="callcard__prices callcard__price--none">Rate not given</span>;
  return (
    <span className="callcard__prices">
      {prices.map((price, i) => (
        <span key={i} className={i === prices.length - 1 ? 'callcard__price' : 'callcard__price callcard__price--old'}>
          ₹{formatIndian(price)}
        </span>
      ))}
    </span>
  );
}

/** Prices named so far on a call that is still going, without repeats. */
function livePrices(call: CallView): number[] {
  const named = call.lines.flatMap((l) => (l.who === 'broker' && l.price ? [l.price] : []));
  return named.filter((price, i) => price !== named[i - 1]);
}

function CallCard({ call, proposed, rank }: { call: CallView; proposed: boolean; rank: number | null }) {
  const broker = brokerById(call.brokerId);
  const status = statusOf(call);
  const last = call.lines.at(-1);
  const offer = call.offer;
  const live = offer ? [] : livePrices(call);

  return (
    <li className={`callcard${proposed ? ' callcard--proposed' : ''}${call.confirmed ? ' callcard--booked' : ''}`}>
      <div className="callcard__top">
        {rank !== null && <span className="callcard__rank">{rank}</span>}
        <span className="callcard__name">{broker.name}</span>
        {broker.kind === 'owner' ? (
          <span className="callcard__kind">Owner</span>
        ) : (
          broker.trusted && <span className="callcard__trusted">Trusted</span>
        )}
        <span className={`callcard__status callcard__status--${status.tone}`}>{status.label}</span>
      </div>
      {offer && (
        <div className="callcard__offer">
          <PriceTrail prices={offer.priceHistory} />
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
      {!offer && live.length > 0 && (
        <div className="callcard__offer">
          <PriceTrail prices={live} />
        </div>
      )}
      <div className="callcard__channel">
        <span className={`channel channel--${call.channel}`}>{call.channel === 'app' ? 'On Sauda' : 'Phone call'}</span>
        {call.status === 'done' && (
          <span className="callcard__cost">{call.channel === 'app' ? 'Free, in app' : `About ₹${call.cost}`}</span>
        )}
      </div>
      {last && !call.confirmed && (
        <p key={call.lines.length} className="callcard__line">
          <span className="callcard__who">{last.who === 'sauda' ? 'Sauda' : broker.name.split(' ')[0]}:</span> {last.line.show}
        </p>
      )}
    </li>
  );
}

/** "4 in app, ₹0 · 3 phone calls, about ₹14": what reaching everyone cost. */
function CostSummary({ calls }: { calls: CallView[] }) {
  const app = calls.filter((c) => c.channel === 'app');
  const phone = calls.filter((c) => c.channel === 'phone');
  const phoneCost = phone.reduce((sum, c) => sum + c.cost, 0);
  return (
    <div className="board__costs">
      <span>
        <strong>{app.length}</strong> in app, ₹0
      </span>
      <span>
        {phone.length === 0 ? (
          'No phone calls needed'
        ) : (
          <>
            <strong>{phone.length}</strong> phone {phone.length === 1 ? 'call' : 'calls'}, about ₹{phoneCost}
          </>
        )}
      </span>
    </div>
  );
}

export function CallBoard({ calls, ranked, proposed }: CallBoardProps) {
  if (ranked) {
    const order = rankOffers(calls.flatMap((c) => (c.offer ? [c.offer] : []))).map((o) => o.brokerId);
    const position = (c: CallView) => (order.includes(c.brokerId) ? order.indexOf(c.brokerId) : order.length);
    const sorted = [...calls].sort((a, b) => position(a) - position(b));
    return (
      <section className="board" aria-label="Broker offers">
        <CostSummary calls={calls} />
        <h2 className="board__title">Offers, best first</h2>
        <ul className="board__list">
          {sorted.map((call) => (
            <CallCard
              key={call.brokerId}
              call={call}
              proposed={proposed.includes(call.brokerId)}
              rank={order.includes(call.brokerId) ? position(call) + 1 : null}
            />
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
            <h2 className="board__title">
              {wave === 1 ? `Sauda network: ${group.length} in app` : `Not on Sauda: phoning ${group.length}`}
            </h2>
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
