import { describe, expect, it } from 'vitest';
import { brokerById, brokers, owner } from '../data/seed';
import type { LoadRequest, Offer } from '../data/types';
import { callCost, planWaves } from './channels';
import { isBookable, isRedFlagged, rankOffers } from './negotiate';
import { brokerIn } from './scenarios';
import { buildCall } from './script';

const readyBy = new Date(2026, 10, 29, 8, 0);
const request: LoadRequest = { from: 'Delhi', to: 'Nagpur', tonnes: 20, readyBy, floorPrice: 45000 };

describe('Sauda network first, phone as fallback', () => {
  it('asks everyone on the network first and keeps phone calls for the rest', () => {
    const [app, phone] = planWaves(brokers);
    expect(app.map((b) => b.id)).toEqual(['sharma', 'bharat', 'jaimata', 'patil']);
    expect(phone.map((b) => b.id)).toEqual(['singh', 'noida', 'kapoor']);
  });

  it('finds a bookable load inside the network in the normal market, so no phone calls are needed', () => {
    const [app] = planWaves(brokers);
    const offers = app.map((b) => buildCall(brokerIn('normal', b), { request, owner, routeAverage: 46000, bestSoFar: 47000 }).offer as Offer);
    const ranked = rankOffers(offers);
    expect(ranked[0].brokerId).toBe('sharma');
    expect(ranked[0].price).toBe(48500);
    expect(offers.some(isRedFlagged)).toBe(true);
    expect(offers.filter(isBookable).map((o) => o.brokerId)).toEqual(['sharma', 'patil']);
  });

  it('has nothing at the floor inside the network in the low market, so the phone fallback runs', () => {
    const [app] = planWaves(brokers);
    const offers = app.map((b) => buildCall(brokerIn('low_market', b), { request, owner, routeAverage: 46000, bestSoFar: 41500 }).offer);
    expect(offers.filter((o) => o && isBookable(o))).toEqual([]);
  });

  it('lets an owner offer an overflow load from his own contract', () => {
    const patil = buildCall(brokerIn('normal', brokerById('patil')), { request, owner, routeAverage: 46000, bestSoFar: 47000 });
    expect(brokerById('patil').kind).toBe('owner');
    expect(patil.lines[1].line.show).toContain('mere contract ka ek extra load');
  });
});

describe('call cost', () => {
  it('is free in the app', () => {
    expect(callCost('app', 7)).toBe(0);
  });

  it('charges a phone call by the minute, rounded up', () => {
    // 15 s setup + 5 lines x 7 s = 50 s, at Rs 4.5 a minute
    expect(callCost('phone', 5)).toBe(4);
    expect(callCost('phone', 7)).toBeGreaterThan(callCost('phone', 5));
  });
});
