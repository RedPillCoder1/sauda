// The owner conversation that turns what he says into a confirmed load request:
// parse, double-check suspicious numbers, ask only for what is missing, read it all back.
import { lines } from '../data/lines';
import type { Line, LoadRequest, Truck } from '../data/types';
import { voice, type Phone } from '../speech/engine';
import { matchCity } from '../understand/cities';
import { parseAmount } from '../understand/numbers';
import {
  findConcern,
  hasAnyField,
  mergeRequest,
  nextMissing,
  parseRequest,
  type CityField,
  type Concern,
} from '../understand/request';
import { classifyYesNo, type Answer } from '../understand/yesNo';
import { askFor, checkConcern, chooseCity, readback } from './phrases';
import { session } from './session';

const MAX_TURNS = 14;

/** Asks a question and returns the reply text, or null on silence or an error. */
async function ask(phone: Phone, line: Line): Promise<string | null> {
  const heard = await voice.ask(phone, line);
  return heard.kind === 'speech' ? heard.text : null;
}

function setRequest(request: LoadRequest) {
  session.update({ request });
}

/** "Nagpur ya Nashik?" Returns the chosen city, or null if the reply names neither. */
async function settleCity(phone: Phone, options: [string, string]): Promise<string | null | undefined> {
  const reply = await ask(phone, chooseCity(options));
  if (reply === null) return undefined;
  const scored = reply
    .split(/\s+/)
    .map((word) => matchCity(word))
    .filter((match) => match && options.includes(match.city.name));
  return scored[0]?.city.name ?? null;
}

function settleConcern(concern: Concern, reply: string, request: LoadRequest, truck: Truck): LoadRequest {
  const answer = classifyYesNo(reply);
  if (concern.kind === 'tonnes_over') {
    const said = parseRequest(reply, truck).tonnes;
    const tonnes = said !== undefined && said <= concern.capacity ? said : concern.capacity;
    return { ...request, tonnes };
  }
  const amount = parseAmount(reply);
  if (amount !== null) return { ...request, floorPrice: amount };
  // "Pakka 4,500?" A yes keeps what was said; anything else takes the likelier amount.
  return { ...request, floorPrice: answer === 'yes' ? concern.said : concern.alternative };
}

/** Asks a yes/no question, and once more as "Haan ya nahi?" if the answer is unclear. */
async function confirm(phone: Phone, line: Line, truck: Truck): Promise<{ answer: Answer; text: string } | null> {
  let text = await ask(phone, line);
  if (text === null) return null;
  let answer = classifyYesNo(text);
  if (answer === 'unclear' && !hasAnyField(parseRequest(text, truck))) {
    text = await ask(phone, lines.yesOrNo);
    if (text === null) return null;
    answer = classifyYesNo(text);
  }
  return { answer, text };
}

/**
 * Runs the owner's side until the request is confirmed (returns it) or he says no,
 * goes quiet, or the turn budget runs out (returns null).
 */
export async function collectRequest(phone: Phone, truck: Truck, firstReply: string | null): Promise<LoadRequest | null> {
  let request = session.get().request;
  let pending = firstReply;
  const checked = new Set<Concern['kind']>();
  session.moveTo('asking');

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    if (pending) {
      const parsed = parseRequest(pending, truck);
      request = mergeRequest(request, parsed);
      if (parsed.floorPrice !== undefined) checked.delete('price_check');
      if (parsed.tonnes !== undefined) checked.delete('tonnes_over');
      setRequest(request);
      pending = null;

      if (parsed.unclearCity) {
        const field: CityField = parsed.unclearCity.field;
        const chosen = await settleCity(phone, parsed.unclearCity.options);
        if (chosen === undefined) return pause(phone);
        if (chosen) {
          request = { ...request, [field]: chosen };
          setRequest(request);
        }
        continue;
      }
    }

    const concern = findConcern(request, truck);
    if (concern && !checked.has(concern.kind)) {
      const reply = await ask(phone, checkConcern(concern));
      if (reply === null) return pause(phone);
      request = settleConcern(concern, reply, request, truck);
      checked.add(concern.kind);
      setRequest(request);
      continue;
    }

    const missing = nextMissing(request);
    if (missing) {
      const reply = await ask(phone, askFor(missing));
      if (reply === null) return pause(phone);
      if (!hasAnyField(parseRequest(reply, truck))) {
        const retry = await ask(phone, lines.notUnderstood);
        if (retry === null) return pause(phone);
        pending = retry;
      } else {
        pending = reply;
      }
      continue;
    }

    session.moveTo('readback');
    const reply = await confirm(phone, readback(request), truck);
    if (reply === null) return pause(phone);
    if (reply.answer === 'yes') {
      session.moveTo('calling');
      session.updateTruck({ status: 'searching' });
      await voice.say(phone, lines.searchStarting);
      return request;
    }
    session.moveTo('asking');
    // "Nahi, 50 hazaar" carries its own correction; a bare "nahi" needs a follow-up question.
    if (hasAnyField(parseRequest(reply.text, truck))) {
      pending = reply.text;
      continue;
    }
    const change = await ask(phone, lines.askChange);
    if (change === null) return pause(phone);
    pending = change;
  }
  return pause(phone);
}

/** The owner went quiet: keep what he said as a draft he can pick up by tapping the mic. */
async function pause(phone: Phone): Promise<null> {
  session.moveTo('draft');
  await voice.say(phone, lines.draftSaved);
  return null;
}
