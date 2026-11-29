import { describe, expect, it } from 'vitest';
import { demoTruck } from '../data/seed';
import { matchCity } from './cities';
import { fieldCount, fillGaps, findConcern, mergeRequest, nextMissing, parseRequest, requestFor } from './request';
import { parseTime } from './time';
import { tokenize } from './text';

// Saturday 28 November 2026, 3 pm.
const now = new Date(2026, 10, 28, 15, 0);
const at = (dayOffset: number, hour: number) => new Date(2026, 10, 28 + dayOffset, hour, 0);

describe('the full owner sentence', () => {
  const expected = { to: 'Nagpur', readyBy: at(1, 8), floorPrice: 45000 };

  it('fills every field when typed in Roman script', () => {
    const parsed = parseRequest('Haan, Nagpur ka load, kal subah tak, 45 hazaar se kam nahi', demoTruck, now);
    expect(parsed).toEqual(expected);
  });

  it('fills every field the way Chrome transcribes it in Devanagari', () => {
    const parsed = parseRequest('हां नागपुर का लोड कल सुबह तक 45000 से कम नहीं', demoTruck, now);
    expect(parsed).toEqual(expected);
  });

  it('gives a complete request once merged with the truck defaults', () => {
    const request = mergeRequest(requestFor(demoTruck), parseRequest('Nagpur ka load, kal subah tak, 45k', demoTruck, now));
    expect(request).toEqual({ from: 'Delhi', to: 'Nagpur', tonnes: 20, readyBy: at(1, 8), floorPrice: 45000 });
    expect(nextMissing(request)).toBeNull();
  });
});

describe('origin and destination', () => {
  it('"Nagpur se" is where the load starts', () => {
    expect(parseRequest('Nagpur se', demoTruck, now)).toEqual({ from: 'Nagpur' });
  });

  it('"Nagpur ka load" is where it goes', () => {
    expect(parseRequest('Nagpur ka load', demoTruck, now)).toEqual({ to: 'Nagpur' });
  });

  it('reads both ends of a route', () => {
    expect(parseRequest('Okhla se Nagpur tak 20 ton', demoTruck, now)).toEqual({ from: 'Okhla', to: 'Nagpur', tonnes: 20 });
  });

  it('a lone city other than the truck city is the destination', () => {
    expect(parseRequest('Jaipur', demoTruck, now)).toEqual({ to: 'Jaipur' });
  });

  it('a lone mention of the truck city is the origin', () => {
    expect(parseRequest('दिल्ली', demoTruck, now)).toEqual({ from: 'Delhi' });
  });
});

describe('city matching', () => {
  it('forgives small misspellings in both scripts', () => {
    expect(matchCity('Nagpure')?.city.name).toBe('Nagpur');
    expect(matchCity('नागपूर')?.city.name).toBe('Nagpur');
    expect(matchCity('Bombay')?.city.name).toBe('Mumbai');
    expect(matchCity('Gurgaon')?.city.name).toBe('Gurugram');
  });

  it('flags a name that is equally close to two cities', () => {
    expect(parseRequest('Haipur ka load', demoTruck, now)).toEqual({
      unclearCity: { field: 'to', options: ['Jaipur', 'Raipur'] },
    });
  });

  it('does not mistake everyday words for cities', () => {
    expect(parseRequest('mujhe pata nahi', demoTruck, now)).toEqual({});
  });
});

describe('time', () => {
  const time = (text: string) => parseTime(tokenize(text), now)?.readyBy;

  it.each([
    ['kal subah', at(1, 8)],
    ['kal subah 6 baje', at(1, 6)],
    ['aaj shaam 6 baje', at(0, 18)],
    ['parso dopahar 2 baje', at(2, 14)],
    ['परसों सुबह', at(2, 8)],
    ['raat 10 baje', at(0, 22)],
    ['subah', at(1, 8)],
    ['kal 9 am', at(1, 9)],
  ])('"%s"', (text, expected) => {
    expect(time(text)).toEqual(expected);
  });

  it('never reads a bare "aaj" as a time that has already passed', () => {
    expect(time('load aaj chahiye')).toEqual(at(0, 17));
  });

  it('keeps the hour out of the price', () => {
    expect(parseRequest('kal subah 8 baje tak', demoTruck, now)).toEqual({ readyBy: at(1, 8) });
  });
});

describe('sanity checks', () => {
  const complete = { from: 'Delhi', to: 'Nagpur', tonnes: 20, readyBy: at(1, 8), floorPrice: 45000 };

  it('asks again about a floor price ten times too low', () => {
    expect(findConcern({ ...complete, floorPrice: 4500 }, demoTruck, now)).toEqual({
      kind: 'price_check',
      said: 4500,
      alternative: 45000,
    });
  });

  it('asks again about more tonnes than the truck carries', () => {
    expect(findConcern({ ...complete, tonnes: 25 }, demoTruck, now)).toEqual({ kind: 'tonnes_over', said: 25, capacity: 20 });
  });

  it('skips the price check on a route with no known average', () => {
    expect(findConcern({ ...complete, to: 'Jaipur', floorPrice: 4500 }, demoTruck, now)).toBeNull();
  });

  it('accepts a sensible request', () => {
    expect(findConcern(complete, demoTruck, now)).toBeNull();
  });
});

describe('combining with a live-mode reading', () => {
  it('lets the rules win and only fills the gaps', () => {
    const rules = parseRequest('नागपूरला उद्या सकाळी, पंचेचाळीस हजारच्या खाली नको', demoTruck, now);
    expect(rules.floorPrice).toBeUndefined();
    const extra = parseRequest('kal subah Nagpur ka load, 45000 se kam nahi', demoTruck, now);
    expect(fillGaps(rules, { ...extra, to: 'Mumbai' })).toEqual({ to: 'Nagpur', readyBy: at(1, 8), floorPrice: 45000 });
  });

  it('counts the fields a reading found', () => {
    expect(fieldCount(parseRequest('Nagpur ka load, kal subah', demoTruck, now))).toBe(2);
  });
});
