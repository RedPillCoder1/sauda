import type { Line } from '../data/types';
import { voice, type Phone } from '../speech/engine';

/**
 * Asks a question and returns the reply. If nobody answers within the listening window,
 * the same question is asked once more. Null after a second silence, a cancel or a mic error.
 */
export async function askTwice(phone: Phone, line: Line): Promise<string | null> {
  let heard = await voice.ask(phone, line);
  if (heard.kind === 'silence') heard = await voice.ask(phone, line);
  return heard.kind === 'speech' ? heard.text : null;
}
