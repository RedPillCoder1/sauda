// Text helpers shared by every parser. Chrome's Hindi recognition mixes scripts freely
// ("नागपुर का load", "45 हज़ार"), so everything is compared in a normalised form.

const DEVANAGARI = /[ऀ-ॿ]/;

/** Lowercases, unifies Devanagari spellings and strips punctuation (keeping decimal points). */
export function normalize(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/़/g, '') // nukta: हज़ार and हजार are the same word
    .replace(/ँ/g, 'ं') // chandrabindu to anusvara: हाँ and हां
    .replace(/(\d),(?=\d)/g, '$1') // 45,000 to 45000
    .replace(/₹/g, ' ')
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ')
    .replace(/[।॥,!?;:"'()\-/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(text: string): string[] {
  const normalized = normalize(text);
  return normalized ? normalized.split(' ') : [];
}

export function isDevanagari(word: string): boolean {
  return DEVANAGARI.test(word);
}

/**
 * Folds the many ways one Hindi word gets written in Roman script into one key,
 * so "paintalees" and "paintalis", or "shaam" and "sham", compare equal.
 */
export function romanKey(word: string): string {
  return word
    .toLowerCase()
    .replace(/[^a-z0-9.]/g, '')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/aa/g, 'a')
    .replace(/w/g, 'v')
    .replace(/z/g, 'j')
    .replace(/([bcgjkps])h/g, '$1')
    .replace(/(.)\1+/g, '$1')
    .replace(/(?<=[aeiou])h$/, '');
}

/** The comparison key for one token, whichever script it is in. */
export function keyOf(token: string): string {
  return isDevanagari(token) ? normalize(token) : romanKey(token);
}

export function keySet(words: string[]): Set<string> {
  return new Set(words.map(keyOf));
}

/** Finds a multi-word phrase in a token list. Returns its start index or -1. */
export function findPhrase(tokens: string[], phrase: string, from = 0): number {
  const parts = tokenize(phrase).map(keyOf);
  const keys = tokens.map(keyOf);
  for (let i = from; i + parts.length <= keys.length; i++) {
    if (parts.every((part, j) => keys[i + j] === part)) return i;
  }
  return -1;
}

export function hasAnyPhrase(tokens: string[], phrases: string[]): boolean {
  return phrases.some((phrase) => findPhrase(tokens, phrase) !== -1);
}

/** Removes every occurrence of the given phrases from a token list. */
export function withoutPhrases(tokens: string[], phrases: string[]): string[] {
  let result = tokens;
  for (const phrase of phrases) {
    const length = tokenize(phrase).length;
    let at = findPhrase(result, phrase);
    while (at !== -1) {
      result = [...result.slice(0, at), ...result.slice(at + length)];
      at = findPhrase(result, phrase, at);
    }
  }
  return result;
}

export function levenshtein(a: string, b: string): number {
  const previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = previous[0];
    previous[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = previous[j];
      previous[j] = Math.min(previous[j] + 1, previous[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return previous[b.length];
}

/** 1 for identical strings, falling towards 0 as they differ. */
export function similarity(a: string, b: string): number {
  if (a === b) return 1;
  return 1 - levenshtein(a, b) / Math.max(a.length, b.length);
}
