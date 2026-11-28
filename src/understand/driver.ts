import { findCities, splitPlaceSuffixes } from './cities';
import { findPhrase, keyOf, keySet, tokenize } from './text';

// Ways a driver says the truck is unloaded and free.
const EMPTY_PHRASES = [
  'khali', 'khaali', 'खाली', 'empty', 'unload', 'unloaded', 'unloading ho gayi', 'free', 'फ्री',
  'utar gaya', 'utar gayi', 'उतर गया', 'उतर गई', 'maal utar', 'माल उतर', 'load utar', 'लोड उतर',
  'delivery ho gayi', 'डिलीवरी हो गई', 'khatam', 'खत्म',
  'rikami', 'rikaami', 'रिकामी', 'रिकामा', 'utarla', 'उतरला', 'khali zali', 'खाली झाली',
];

// "Khali nahi hui", "abhi free nahi hai": a "nahi" right after (or just before) the empty word cancels it.
const NEGATIONS = keySet(['nahi', 'nahin', 'nai', 'not', 'नहीं', 'नही', 'नाही']);
const NEGATION_REACH = 3;

/** True if the truck is said to be empty somewhere in the sentence, and that isn't negated. */
function saysEmpty(tokens: string[]): boolean {
  for (const phrase of EMPTY_PHRASES) {
    const length = tokenize(phrase).length;
    for (let at = findPhrase(tokens, phrase); at !== -1; at = findPhrase(tokens, phrase, at + 1)) {
      const nearby = [...tokens.slice(Math.max(0, at - 1), at), ...tokens.slice(at + length, at + length + NEGATION_REACH)];
      if (!nearby.some((t) => NEGATIONS.has(keyOf(t)))) return true;
    }
  }
  return false;
}

export interface DriverReport {
  empty: boolean;
  city: string | null;
}

/** Reads "Gaadi khali ho gayi, Delhi mein": is the truck empty, and where. */
export function parseDriverReport(text: string): DriverReport {
  const tokens = splitPlaceSuffixes(tokenize(text));
  const mention = findCities(tokens).find((m) => !m.runnerUp);
  return { empty: saysEmpty(tokens), city: mention?.city.name ?? null };
}
