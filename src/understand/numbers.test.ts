import { describe, expect, it } from 'vitest';
import { formatIndian, parseAmount, toHindiWords, wordTableConflicts } from './numbers';

describe('parseAmount', () => {
  it.each([
    ['45000', 45000],
    ['45,000', 45000],
    ['45 hazaar', 45000],
    ['45 हज़ार', 45000],
    ['45 हजार', 45000],
    ['45k', 45000],
    ['1.5 lakh', 150000],
    ['डेढ़ लाख', 150000],
    ['paintalis hazaar', 45000],
    ['paintalees hazaar', 45000],
    ['पैंतालीस हज़ार', 45000],
    ['48 hazaar 500', 48500],
    ['अड़तालीस हज़ार पाँच सौ', 48500],
    ['ek lakh bees hazaar', 120000],
    ['₹46,500', 46500],
    ['४५०००', 45000],
  ])('reads "%s" as %i', (text, value) => {
    expect(parseAmount(text)).toBe(value);
  });

  it('ignores bare number words, which are too common to trust', () => {
    expect(parseAmount('bata do')).toBeNull();
    expect(parseAmount('ek load chahiye')).toBeNull();
  });

  it('has no spelling that means two different numbers', () => {
    expect(wordTableConflicts).toEqual([]);
  });
});

describe('toHindiWords', () => {
  it.each([
    [20, 'बीस'],
    [45000, 'पैंतालीस हज़ार'],
    [48500, 'अड़तालीस हज़ार पाँच सौ'],
    [120000, 'एक लाख बीस हज़ार'],
    [8, 'आठ'],
  ])('says %i as "%s"', (n, words) => {
    expect(toHindiWords(n)).toBe(words);
  });
});

describe('formatIndian', () => {
  it('groups digits the Indian way', () => {
    expect(formatIndian(45000)).toBe('45,000');
    expect(formatIndian(145000)).toBe('1,45,000');
  });
});
