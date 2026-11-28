import { brokerById } from '../data/seed';
import type { Stage } from '../flow/machine';
import type { Proposal } from '../flow/session';
import { formatIndian } from '../understand/numbers';

interface ProposalBannerProps {
  stage: Stage;
  proposal: Proposal | null;
  retryAt: Date | null;
}

const time = (date: Date) =>
  date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(':00', '');

/** The offer waiting for the owner's yes, or the booking once he gives it. */
export function ProposalBanner({ stage, proposal, retryAt }: ProposalBannerProps) {
  if (stage === 'no_offers') {
    return (
      <section className="proposal proposal--empty">
        <span className="proposal__label">No load found</span>
        <span className="proposal__detail">
          {retryAt ? `Sauda will ask again at ${time(retryAt)}.` : 'Nobody in the network or on the phone had a load on this route.'}
        </span>
      </section>
    );
  }
  if (!proposal || (stage !== 'offer' && stage !== 'booked')) return null;

  const booked = stage === 'booked';
  const total = proposal.offers.reduce((sum, o) => sum + o.price, 0);
  return (
    <section className={`proposal${booked ? ' proposal--booked' : ''}`} aria-live="polite">
      <span className="proposal__label">{booked ? 'Booked' : 'Waiting for your yes'}</span>
      {proposal.offers.map((offer) => (
        <div key={offer.brokerId} className="proposal__row">
          <span className="proposal__broker">{brokerById(offer.brokerId).name}</span>
          <span className="proposal__price">₹{formatIndian(offer.price)}</span>
          <span className="proposal__detail">
            {offer.kind === 'part' ? `${offer.tonnes} t part load, ` : ''}
            {offer.pickup}, {time(offer.loadingAt)}
          </span>
        </div>
      ))}
      {proposal.kind === 'combo' && (
        <div className="proposal__total">
          Total ₹{formatIndian(total)}, {proposal.offers[0].detourKm + proposal.offers[1].detourKm} km extra
        </div>
      )}
    </section>
  );
}
