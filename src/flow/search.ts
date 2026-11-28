// After the owner's yes: call brokers, rank what comes back, and put offers to him one at a time.
// Nothing is booked without a clear yes.
import { bestPartCombo, isBookable, isRedFlagged, rankOffers } from '../brokers/negotiate';
import { lines } from '../data/lines';
import { routeAverage } from '../data/seed';
import type { Line, LoadRequest, Offer } from '../data/types';
import { voice } from '../speech/engine';
import { parseAmount } from '../understand/numbers';
import { hasAnyPhrase, tokenize } from '../understand/text';
import { classifyYesNo, type Answer } from '../understand/yesNo';
import { runCalls } from './calls';
import { bookedForDriver, bookedForOwner, floorLowered, proposalLine } from './phrases';
import { session, type Proposal } from './session';
import { askTwice } from './talk';

/** Asks a yes/no question, and once more as "Haan ya nahi?" if unclear. Null means silence. */
async function confirm(line: Line): Promise<Answer | null> {
  let text = await askTwice('owner', line);
  if (text === null) return null;
  let answer = classifyYesNo(text);
  if (answer === 'unclear') {
    text = await askTwice('owner', lines.yesOrNo);
    if (text === null) return null;
    answer = classifyYesNo(text);
  }
  return answer;
}

/**
 * The offers worth putting to the owner, best first: bookable full loads, then (only if there are
 * none) two part loads together, then on-time or late loads under his terms. Red flags never.
 */
export function proposalsFrom(offers: Offer[], capacity: number): Proposal[] {
  const single = (offer: Offer): Proposal => ({ kind: 'single', offers: [offer] });
  // rankOffers already leaves out offers without a firm rate.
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
  session.update({ proposals: [], proposal: null });
  const offers = await runCalls(request);
  if (session.get().stage !== 'calling') return;

  const proposals = proposalsFrom(offers, request.tonnes ?? session.truck().capacityTonnes);
  if (proposals.length === 0) {
    session.moveTo('no_offers');
    const reply = await askTwice('owner', lines.noOffers);
    if (reply !== null) await answerNoOffers(reply, request);
    return;
  }

  session.update({ proposals });
  session.moveTo('offer');
  await offerFrom(0, request, false);
}

/**
 * Puts the offers to the owner one at a time, from `start`. Between offers Sauda asks
 * "Agla offer sunaun?" (and before the first one too, when `askFirst` is set).
 */
async function offerFrom(start: number, request: LoadRequest, askFirst: boolean) {
  const { proposals } = session.get();
  for (let i = start; i < proposals.length; i++) {
    if (i > start || askFirst) {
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
  await endWithoutBooking();
}

/** No offer taken: the truck is still empty, and the owner can start again by saying so. */
async function endWithoutBooking() {
  session.moveTo('declined');
  session.update({ proposal: null });
  session.updateTruck({ status: 'empty' });
  await voice.say('owner', lines.noMoreOffers);
}

/** The owner speaks up while an offer is waiting: a clear yes books it, a no moves to the next one. */
export async function answerWaitingOffer(text: string, request: LoadRequest) {
  const { proposal, proposals } = session.get();
  if (!proposal) return;
  let answer = classifyYesNo(text);
  if (answer === 'unclear') answer = (await confirm(lines.yesOrNo)) ?? 'unclear';
  if (answer === 'yes') {
    await book(proposal, request);
  } else if (answer === 'no') {
    await offerFrom(proposals.indexOf(proposal) + 1, request, true);
  }
}

const LOWER_FLOOR = [
  'kam karo', 'kam kar do', 'kam kardo', 'floor kam', 'कम करो', 'कम कर दो', 'lower', 'kami kara', 'कमी करा', 'ghatao', 'घटाओ',
];
const TRY_LATER = [
  'baad mein', 'baad me', '30 minute', 'tees minute', 'try karo', 'phir try', 'बाद में', 'दोबारा', 'retry', 'later', 'nantar', 'नंतर',
];
const RETRY_AFTER_MS = 30 * 60 * 1000;

/**
 * The owner's answer to "Floor kam karun, ya 30 minute baad phir try karun?": a new amount or
 * "kam karo" lowers the floor and calls again; "baad mein" sets a retry time; anything else stops.
 */
export async function answerNoOffers(reply: string, request: LoadRequest) {
  const tokens = tokenize(reply);
  const amount = parseAmount(reply);
  if (hasAnyPhrase(tokens, TRY_LATER) && amount === null) {
    session.update({ retryAt: new Date(Date.now() + RETRY_AFTER_MS) });
    await voice.say('owner', lines.retryLater);
    return;
  }
  const lower = amount !== null || hasAnyPhrase(tokens, LOWER_FLOOR) || classifyYesNo(reply) === 'yes';
  if (!lower) {
    session.moveTo('declined');
    session.updateTruck({ status: 'empty' });
    await voice.say('owner', lines.notSearching);
    return;
  }
  // A spoken amount is used only if it really is lower and still sensible for the route
  // (a misheard "4,500" must not become the floor); otherwise the floor drops by 5 percent.
  const current = request.floorPrice ?? 0;
  const average = routeAverage(request.from, request.to);
  const sensible = amount !== null && amount < current && (average === null || amount >= average / 2);
  const floor = sensible ? amount : Math.floor((current * 0.95) / 500) * 500;
  const lowered = { ...request, floorPrice: floor };
  session.update({ request: lowered, proposal: null, retryAt: null });
  if (!session.moveTo('calling')) return;
  await voice.say('owner', floorLowered(floor));
  await search(lowered);
}
