// After the owner's yes: call brokers, rank what comes back, and put offers to him one at a time.
// Nothing is booked without a clear yes.
import { bestPartCombo, isBookable, isRedFlagged, rankOffers } from '../brokers/negotiate';
import { lines } from '../data/lines';
import type { Line, LoadRequest, Offer } from '../data/types';
import { voice } from '../speech/engine';
import { classifyYesNo, type Answer } from '../understand/yesNo';
import { runCalls } from './calls';
import { bookedForDriver, bookedForOwner, proposalLine } from './phrases';
import { session, type Proposal } from './session';

/** Asks a yes/no question, and once more as "Haan ya nahi?" if unclear. Null means silence. */
async function confirm(line: Line): Promise<Answer | null> {
  let heard = await voice.ask('owner', line);
  if (heard.kind !== 'speech') return null;
  let answer = classifyYesNo(heard.text);
  if (answer === 'unclear') {
    heard = await voice.ask('owner', lines.yesOrNo);
    if (heard.kind !== 'speech') return null;
    answer = classifyYesNo(heard.text);
  }
  return answer;
}

/**
 * The offers worth putting to the owner, best first: bookable full loads, then (only if there are
 * none) two part loads together, then on-time or late loads under his terms. Red flags never.
 */
export function proposalsFrom(offers: Offer[], capacity: number): Proposal[] {
  const single = (offer: Offer): Proposal => ({ kind: 'single', offers: [offer] });
  const clean = rankOffers(offers).filter((o) => o.kind === 'full' && !isRedFlagged(o));
  const bookable = clean.filter(isBookable).map(single);
  const fallback = clean.filter((o) => !isBookable(o)).map(single);
  const combo = bookable.length ? null : bestPartCombo(offers, capacity);
  return [...bookable, ...(combo ? [{ kind: 'combo', offers: combo } as Proposal] : []), ...fallback];
}

async function book(proposal: Proposal, request: LoadRequest) {
  if (!session.moveTo('booked')) return;
  const ids = proposal.offers.map((o) => o.brokerId);
  session.update({ calls: session.get().calls.map((c) => (ids.includes(c.brokerId) ? { ...c, confirmed: true } : c)) });
  session.updateTruck({ status: 'booked' });
  const truck = session.truck();
  await voice.say('owner', bookedForOwner(truck.driver, truck.driverHi));
  await voice.say('driver', bookedForDriver(proposal, request.to));
}

/** Puts one proposal to the owner. Returns his answer, or null if he went quiet. */
async function put(proposal: Proposal, request: LoadRequest): Promise<Answer | null> {
  session.update({ proposal });
  const answer = await confirm(proposalLine(proposal));
  if (answer === 'yes') await book(proposal, request);
  return answer;
}

export async function search(request: LoadRequest) {
  const offers = await runCalls(request);
  if (session.get().stage !== 'calling') return;

  const proposals = proposalsFrom(offers, request.tonnes ?? session.truck().capacityTonnes);
  if (proposals.length === 0) {
    session.moveTo('no_offers');
    await voice.say('owner', lines.noOffers);
    return;
  }

  session.moveTo('offer');
  for (let i = 0; i < proposals.length; i++) {
    if (i > 0) {
      const more = await confirm(lines.nextOffer);
      if (more !== 'yes') break;
    }
    const answer = await put(proposals[i], request);
    if (answer === 'yes') return;
    if (answer !== 'no') {
      await voice.say('owner', lines.notBookingYet);
      return;
    }
  }
  session.moveTo('declined');
  session.update({ proposal: null });
  await voice.say('owner', lines.noMoreOffers);
}

/** The owner speaks up while an offer is waiting: a clear yes books it. */
export async function answerWaitingOffer(text: string, request: LoadRequest) {
  const { proposal } = session.get();
  if (!proposal) return;
  const answer = classifyYesNo(text);
  if (answer === 'yes') await book(proposal, request);
  else await voice.say('owner', answer === 'no' ? lines.noMoreOffers : lines.yesOrNo);
  if (answer === 'no') session.moveTo('declined');
}
