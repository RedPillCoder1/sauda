import { describe, expect, it } from 'vitest';
import { parseDriverReport } from './driver';

describe('parseDriverReport', () => {
  it.each([
    ['Gaadi khali ho gayi, Delhi mein', 'Delhi'],
    ['गाड़ी खाली हो गई दिल्ली में', 'Delhi'],
    ['Maal utar gaya, Okhla mein khada hoon', 'Okhla'],
    ['माल उतर गया गुड़गांव में', 'Gurugram'],
    ['Delivery ho gayi Faridabad', 'Faridabad'],
  ])('"%s" is an empty truck in %s', (text, city) => {
    expect(parseDriverReport(text)).toEqual({ empty: true, city });
  });

  it('knows the truck is empty even without a city', () => {
    expect(parseDriverReport('gaadi khali ho gayi')).toEqual({ empty: true, city: null });
  });

  it('does not mark a moving truck as empty', () => {
    expect(parseDriverReport('gaadi chal rahi hai, Jaipur ke paas')).toEqual({ empty: false, city: 'Jaipur' });
  });
});
