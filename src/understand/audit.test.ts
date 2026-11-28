// Cases found in the code audit: each one was handled wrongly before.
import { describe, expect, it } from 'vitest';
import { demoTruck } from '../data/seed';
import { truckNumberHi } from '../flow/phrases';
import { parseDriverReport } from './driver';
import { findConcern, nextMissing, parseRequest } from './request';
import { classifyYesNo } from './yesNo';

const now = new Date(2026, 10, 28, 15, 0);
const at = (dayOffset: number, hour: number) => new Date(2026, 10, 28 + dayOffset, hour, 0);
const complete = { from: 'Delhi', to: 'Nagpur', tonnes: 20, readyBy: at(1, 8), floorPrice: 45000 };

describe('a yes must really be a yes', () => {
  it.each(['pakka?', 'chalo dekhte hain', 'kya kara', 'ji, sochna padega', 'theek hai na?', 'haan, baad mein dekhte hain'])(
    '"%s" is not a yes',
    (text) => expect(classifyYesNo(text)).toBe('unclear'),
  );

  it.each(['ji', 'pakka', 'chalo', 'haan ji', 'haan, book karo', 'theek hai'])('"%s" is still a yes', (text) => {
    expect(classifyYesNo(text)).toBe('yes');
  });
});

describe('a driver saying the truck is not empty', () => {
  it.each(['gaadi khali nahi hui', 'abhi free nahi hai', 'गाड़ी अभी खाली नहीं हुई'])('"%s" is not empty', (text) => {
    expect(parseDriverReport(text).empty).toBe(false);
  });

  it('still hears "empty" when a "nahi" is about something else', () => {
    expect(parseDriverReport('gaadi khali ho gayi Delhi mein, koi maal nahi').empty).toBe(true);
  });
});

describe('understanding the owner', () => {
  it('takes the correction when he changes the day mid-sentence', () => {
    expect(parseRequest('aaj nahi, kal subah', demoTruck, now).readyBy).toEqual(at(1, 8));
  });

  it('reads a bare fare as thousands right after Sauda asks for the fare', () => {
    expect(parseRequest('45', demoTruck, now, 'floorPrice')).toEqual({ floorPrice: 45000 });
    expect(parseRequest('pachpan', demoTruck, now, 'floorPrice')).toEqual({ floorPrice: 55000 });
    expect(parseRequest('45', demoTruck, now)).toEqual({});
  });

  it('asks again for the destination when it is where the truck already is', () => {
    expect(nextMissing({ ...complete, to: 'Delhi' })).toBe('to');
  });

  it('questions a ready-by time that has already passed and suggests the next day', () => {
    expect(findConcern({ ...complete, readyBy: at(0, 8) }, demoTruck, now)).toEqual({
      kind: 'time_past',
      said: at(0, 8),
      suggested: at(1, 8),
    });
    expect(findConcern(complete, demoTruck, now)).toBeNull();
  });
});

describe('speaking the truck number', () => {
  it('reads the plate letters in Hindi, not as Latin letters', () => {
    expect(truckNumberHi('MH31-4521')).toBe('एम एच इकतीस, पैंतालीस इक्कीस');
  });
});
