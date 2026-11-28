/**
 * Chrome's online voices can stop partway through long speech (after about 15 seconds),
 * so every line is spoken as a series of short pieces: sentences first, then commas.
 */
export function splitForSpeech(text: string, maxLength = 140): string[] {
  const sentences = text
    .split(/(?<=[।.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const pieces: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length <= maxLength) {
      pieces.push(sentence);
      continue;
    }
    let current = '';
    for (const part of sentence.split(/(?<=[,;])\s+/)) {
      const joined = current ? `${current} ${part}` : part;
      if (joined.length > maxLength && current) {
        pieces.push(current);
        current = part;
      } else {
        current = joined;
      }
    }
    if (current) pieces.push(current);
  }
  return pieces;
}
