// Sauda's bargaining rules, kept as plain functions so they can be tested on their own.
import type { Offer, OfferFlag } from '../data/types';

/** An offer more than this far above the route average is a red flag. */
export const TOO_HIGH_RATIO = 1.25;
/** Two part loads together may add at most this many kilometres. */
export const MAX_DETOUR_KM = 60;
export const MAX_COUNTERS = 2;

const RED_FLAGS: OfferFlag[] = ['too_high', 'advance'];

export function roundTo500(n: number): number {
  return Math.round(n / 500) * 500;
}

/**
 * Sauda's counter: at least 5 percent above the best offer so far, rounded up to the next 500.
 * It comes from the market, never from the owner's floor, so the floor is never given away.
 */
export function counterTarget(bestSoFar: number): number {
  return Math.ceil((bestSoFar * 1.05) / 500) * 500;
}

interface FlagInput {
  kind: Offer['kind'];
  price: number;
  asksAdvance: boolean;
  loadingAt: Date;
  readyBy: Date | null;
  floor: number | null;
  routeAverage: number | null;
}

export function flagsFor({ kind, price, asksAdvance, loadingAt, readyBy, floor, routeAverage }: FlagInput): OfferFlag[] {
  const flags: OfferFlag[] = [];
  if (kind === 'full' && routeAverage && price > routeAverage * TOO_HIGH_RATIO) flags.push('too_high');
  if (asksAdvance) flags.push('advance');
  if (readyBy && loadingAt > readyBy) flags.push('late');
  if (kind === 'full' && floor !== null && price < floor) flags.push('below_floor');
  return flags;
}

export function isRedFlagged(offer: Offer): boolean {
  return offer.flags.some((flag) => RED_FLAGS.includes(flag));
}

/** A full load Sauda can recommend: on time, at or above the floor, no red flags. */
export function isBookable(offer: Offer): boolean {
  return offer.kind === 'full' && offer.flags.length === 0;
}

function rankGroup(offer: Offer): number {
  if (isRedFlagged(offer)) return 4;
  if (offer.flags.includes('late')) return 3;
  if (offer.kind === 'part') return 2;
  if (offer.flags.includes('below_floor')) return 1;
  return 0;
}

/**
 * Best first: bookable loads by price, then below-floor, part loads, late ones, and red flags last.
 * Offers without a firm rate are left out: they are not ranked until the owner checks them.
 */
export function rankOffers(offers: Offer[]): Offer[] {
  return offers
    .filter((o) => !o.flags.includes('unclear'))
    .sort((a, b) => rankGroup(a) - rankGroup(b) || b.price - a.price);
}

/** The best pair of part loads that fits the truck with under the detour limit, if any. */
export function bestPartCombo(offers: Offer[], capacity: number, maxDetour = MAX_DETOUR_KM): [Offer, Offer] | null {
  const parts = offers.filter((o) => o.kind === 'part' && o.flags.length === 0);
  let best: [Offer, Offer] | null = null;
  for (let i = 0; i < parts.length; i++) {
    for (let j = i + 1; j < parts.length; j++) {
      const [a, b] = [parts[i], parts[j]];
      if (a.tonnes + b.tonnes > capacity || a.detourKm + b.detourKm >= maxDetour) continue;
      if (!best || a.price + b.price > best[0].price + best[1].price) best = [a, b];
    }
  }
  return best;
}
