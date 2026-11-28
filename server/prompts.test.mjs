import { describe, expect, it } from 'vitest';
import { clean, sameNumbers } from './prompts.mjs';

describe('model text clean-up', () => {
  it('turns long dashes into commas and drops emojis', () => {
    expect(clean('Load hai \u2014 61,500 milega \u{1F69A}, pakka')).toBe('Load hai, 61,500 milega, pakka');
  });

  it('straightens curly quotes', () => {
    expect(clean('I\u2019ll give \u201Cfinal\u201D rate')).toBe('I\'ll give "final" rate');
  });
});

describe('reworded broker lines keep every price', () => {
  it('accepts the same numbers written with or without commas', () => {
    expect(sameNumbers('44,000 dunga, 6 baje', 'bas 44000 milega, 6 baje loading')).toBe(true);
  });

  it('rejects a changed, missing or added number', () => {
    expect(sameNumbers('44,000 dunga', '45,000 dunga')).toBe(false);
    expect(sameNumbers('44,000 dunga, 6 baje', '44,000 dunga')).toBe(false);
    expect(sameNumbers('44,000 dunga', '44,000 aur 5,000 advance')).toBe(false);
  });
});
