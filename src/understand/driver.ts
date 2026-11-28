import { findCities, splitPlaceSuffixes } from './cities';
import { hasAnyPhrase, tokenize } from './text';

// Ways a driver says the truck is unloaded and free.
const EMPTY_PHRASES = [
  'khali', 'khaali', 'खाली', 'empty', 'unload', 'unloaded', 'unloading ho gayi', 'free', 'फ्री',
  'utar gaya', 'utar gayi', 'उतर गया', 'उतर गई', 'maal utar', 'माल उतर', 'load utar', 'लोड उतर',
  'delivery ho gayi', 'डिलीवरी हो गई', 'khatam', 'खत्म',
  'rikami', 'rikaami', 'रिकामी', 'रिकामा', 'utarla', 'उतरला', 'khali zali', 'खाली झाली',
];

export interface DriverReport {
  empty: boolean;
  city: string | null;
}

/** Reads "Gaadi khali ho gayi, Delhi mein": is the truck empty, and where. */
export function parseDriverReport(text: string): DriverReport {
  const tokens = splitPlaceSuffixes(tokenize(text));
  const mention = findCities(tokens).find((m) => !m.runnerUp);
  return { empty: hasAnyPhrase(tokens, EMPTY_PHRASES), city: mention?.city.name ?? null };
}
