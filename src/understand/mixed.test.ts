// Owners and drivers mix Hindi, Marathi and English in one breath; these are the sentences that must still work.
import { describe, expect, it } from 'vitest';
import { demoTruck } from '../data/seed';
import { parseDriverReport } from './driver';
import { parseRequest } from './request';
import { classifyYesNo } from './yesNo';

const now = new Date(2026, 10, 28, 15, 0);
const tomorrow8 = new Date(2026, 10, 29, 8, 0);

describe('mixed-language requests', () => {
  it('reads Marathi with an English word in it', () => {
    expect(parseRequest('उद्या सकाळी नागपूरचा load, 45 हजार पेक्षा कमी नाही', demoTruck, now)).toEqual({
      to: 'Nagpur',
      readyBy: tomorrow8,
      floorPrice: 45000,
    });
  });

  it('reads plain English', () => {
    expect(parseRequest('Load for Nagpur tomorrow morning, minimum 45 thousand', demoTruck, now)).toEqual({
      to: 'Nagpur',
      readyBy: tomorrow8,
      floorPrice: 45000,
    });
  });

  it('reads Hinglish with an English rate', () => {
    expect(parseRequest('Kal subah Mumbai ka load chahiye, rate 50k se kam nahi', demoTruck, now)).toEqual({
      to: 'Mumbai',
      readyBy: tomorrow8,
      floorPrice: 50000,
    });
  });

  it('reads a Marathi origin and time with vajta', () => {
    expect(parseRequest('ओखलाहून नागपूरपर्यंत, उद्या सकाळी 6 वाजता', demoTruck, now)).toEqual({
      from: 'Okhla',
      to: 'Nagpur',
      readyBy: new Date(2026, 10, 29, 6, 0),
    });
  });
});

describe('mixed-language answers', () => {
  it.each(['हो', 'हो, बुक करा', 'chalel', 'yes, book it'])('"%s" is yes', (text) => {
    expect(classifyYesNo(text)).toBe('yes');
  });

  it.each(['नको', 'बुक करू नका', 'नाही', 'no'])('"%s" is no', (text) => {
    expect(classifyYesNo(text)).toBe('no');
  });

  it('does not read Hindi "ho gaya" as a Marathi yes', () => {
    expect(classifyYesNo('gaadi ka kya ho gaya')).toBe('unclear');
  });
});

describe('mixed-language driver reports', () => {
  it('reads a Marathi report', () => {
    expect(parseDriverReport('गाडी रिकामी झाली, दिल्लीमध्ये')).toEqual({ empty: true, city: 'Delhi' });
  });

  it('reads an English report', () => {
    expect(parseDriverReport('Truck is empty in Delhi')).toEqual({ empty: true, city: 'Delhi' });
  });
});
