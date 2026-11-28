import { describe, expect, it } from 'vitest';
import { brokerById, brokers, owner } from '../data/seed';
import type { LoadRequest, Offer, Scenario } from '../data/types';
import { bestPartCombo, counterTarget, flagsFor, isBookable, rankOffers } from './negotiate';
import { brokerIn } from './scenarios';
import { buildCall, openingPrice, type CallContext } from './script';

const readyBy = new Date(2026, 10, 29, 8, 0);
const request: LoadRequest = { from: 'Delhi', to: 'Nagpur', tonnes: 20, readyBy, floorPrice: 45000 };
const context = (bestSoFar: number | null): CallContext => ({ request, owner, routeAverage: 46000, bestSoFar });
const call = (id: string, scenario: Scenario = 'normal', bestSoFar: number | null = 46000) =>
  buildCall(brokerIn(scenario, brokerById(id)), context(bestSoFar));

describe('counter-offers', () => {
  it('counters 5 to 8 percent above the best offer so far', () => {
    for (const best of [40000, 44000, 46000, 52000]) {
      const target = counterTarget(best);
      expect(target / best).toBeGreaterThanOrEqual(1.05);
      expect(target / best).toBeLessThanOrEqual(1.08);
    }
  });

  it('bargains the hard bargainer up from 44,000 to 48,500 in two counters', () => {
    const sharma = call('sharma');
    expect(sharma.counters).toBe(2);
    expect(sharma.offer?.priceHistory).toEqual([44000, 46500, 48500]);
    expect(isBookable(sharma.offer as Offer)).toBe(true);
  });

  it('never counters more than twice', () => {
    for (const broker of brokers) expect(buildCall(brokerIn('normal', broker), context(46000)).counters).toBeLessThanOrEqual(2);
  });

  it('never says the floor price out loud', () => {
    for (const broker of brokers) {
      const said = call(broker.id).lines.filter((l) => l.who === 'sauda').map((l) => l.line.show).join(' ');
      expect(said).not.toContain('45,000');
    }
  });

  it('opens every call by saying it is an AI assistant', () => {
    expect(call('kapoor').lines[0].line.show).toMatch(/^Namaste, main Sauda hoon, Ramesh ji ki taraf se AI assistant/);
  });
});

describe('red flags and ranking', () => {
  it('flags the broker who asks for an advance at a price far above average', () => {
    expect(call('jaimata').offer?.flags).toEqual(['too_high', 'advance']);
  });

  it('marks a load after the ready-by time as late', () => {
    expect(call('bharat').offer?.flags).toContain('late');
  });

  it('puts the bookable offer first and red flags last', () => {
    const offers = ['jaimata', 'bharat', 'sharma'].map((id) => call(id).offer as Offer);
    expect(rankOffers(offers).map((o) => o.brokerId)).toEqual(['sharma', 'bharat', 'jaimata']);
  });

  it('does not flag a fair price', () => {
    const flags = flagsFor({ kind: 'full', price: 47000, asksAdvance: false, loadingAt: readyBy, readyBy, floor: 45000, routeAverage: 46000 });
    expect(flags).toEqual([]);
  });
});

describe('scenarios', () => {
  it('has no load at all in the no-offers market', () => {
    for (const broker of brokers) expect(buildCall(brokerIn('no_offers', broker), context(null)).offer).toBeNull();
  });

  it('pairs two part loads within 60 km in the low market', () => {
    const offers = brokers.map((b) => buildCall(brokerIn('low_market', b), context(41000)).offer as Offer);
    expect(offers.filter(isBookable)).toEqual([]);
    const combo = bestPartCombo(offers, 20);
    expect(combo?.map((o) => o.brokerId)).toEqual(['singh', 'noida']);
    expect((combo?.[0].detourKm ?? 0) + (combo?.[1].detourKm ?? 0)).toBeLessThan(60);
  });

  it('asks a vague broker once for a rate, then leaves his offer unranked for the owner to check', () => {
    const kapoor = call('kapoor', 'low_market', 41000);
    const asks = kapoor.lines.filter((l) => l.who === 'sauda' && l.line.show.includes('Kitna denge'));
    expect(asks).toHaveLength(1);
    expect(kapoor.offer?.flags).toEqual(['unclear']);
    expect(rankOffers([kapoor.offer as Offer, call('sharma').offer as Offer]).map((o) => o.brokerId)).toEqual(['sharma']);
  });

  it('gives part-load brokers no full-load price', () => {
    expect(openingPrice(brokerIn('normal', brokerById('singh')))).toBeNull();
  });
});
