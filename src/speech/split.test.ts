import { describe, expect, it } from 'vitest';
import { splitForSpeech } from './split';

describe('splitForSpeech', () => {
  it('splits Hindi text on the danda', () => {
    expect(splitForSpeech('नमस्ते, मैं सौदा हूँ। बोलिए, मैं सुन रहा हूँ।')).toEqual([
      'नमस्ते, मैं सौदा हूँ।',
      'बोलिए, मैं सुन रहा हूँ।',
    ]);
  });

  it('splits on question marks and full stops', () => {
    expect(splitForSpeech('Book karun? Theek hai. Chalo!')).toEqual(['Book karun?', 'Theek hai.', 'Chalo!']);
  });

  it('breaks a long sentence at commas without losing words', () => {
    const long = 'शर्मा रोडलाइंस, अड़तालीस हज़ार पाँच सौ, सुबह छह बजे ओखला से लोडिंग, बीस टन, नागपुर तक, एडवांस नहीं।';
    const pieces = splitForSpeech(long, 40);
    expect(pieces.length).toBeGreaterThan(1);
    expect(pieces.every((p) => p.length <= 40)).toBe(true);
    expect(pieces.join(' ')).toBe(long);
  });

  it('ignores empty input', () => {
    expect(splitForSpeech('   ')).toEqual([]);
  });
});
