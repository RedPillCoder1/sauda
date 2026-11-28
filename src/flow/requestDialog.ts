// The owner conversation that turns what he says into a confirmed load request:
// parse, double-check suspicious numbers, ask only for what is missing, read it all back.
import { lines } from '../data/lines';
import type { Line, LoadRequest, Truck } from '../data/types';
import { voice, type Phone } from '../speech/engine';
import { findCities, splitPlaceSuffixes } from '../understand/cities';
import {
  fieldCount,
  fillGaps,
  findConcern,
  hasAnyField,
  mergeRequest,
  nextMissing,
  parseRequest,
  type CityField,
  type Concern,
  type ParsedRequest,
  type RequestField,
} from '../understand/request';
import { hasAnyPhrase, tokenize } from '../understand/text';
import { live, rewriteForRules } from '../live/live';
import { classifyYesNo, type Answer } from '../understand/yesNo';
import { choicesFor } from './choices';
import { askFor, checkConcern, chooseCity, readback } from './phrases';
import { session } from './session';
import { askTwice } from './talk';

const MAX_TURNS = 14;

/** Asks a question (twice if he stays quiet) and returns the reply text, or null. */
const ask = askTwice;

/** Which question to ask for a field, given how many replies so far were noise or off topic. */
function questionFor(field: RequestField, failures: number): Line {
  if (failures === 0) return askFor(field);
  return failures === 1 ? lines.notClear : lines.notClearPick;
}

function setRequest(request: LoadRequest) {
  session.update({ request });
}

const FIRST = ['pehla', 'pehle wala', 'pahila', 'first', 'पहला', 'पहले वाला'];
const SECOND = ['dusra', 'doosra', 'dusre wala', 'second', 'दूसरा', 'दूसरे वाला'];

/** "Nagpur ya Nashik?" Returns the chosen city, null if the reply names neither, undefined on silence. */
async function settleCity(phone: Phone, options: [string, string]): Promise<string | null | undefined> {
  const reply = await ask(phone, chooseCity(options));
  if (reply === null) return undefined;
  const tokens = splitPlaceSuffixes(tokenize(reply));
  const named = findCities(tokens).find((m) => options.includes(m.city.name));
  if (named) return named.city.name;
  if (hasAnyPhrase(tokens, FIRST)) return options[0];
  if (hasAnyPhrase(tokens, SECOND)) return options[1];
  return null;
}

function settleConcern(concern: Concern, reply: string, request: LoadRequest, truck: Truck): LoadRequest {
  const answer = classifyYesNo(reply);
  if (concern.kind === 'tonnes_over') {
    const said = parseRequest(reply, truck).tonnes;
    const tonnes = said !== undefined && said <= concern.capacity ? said : concern.capacity;
    return { ...request, tonnes };
  }
  if (concern.kind === 'time_past') {
    // A new time wins; a yes takes the suggested one; anything else asks for the time again.
    const said = parseRequest(reply, truck).readyBy;
    if (said) return { ...request, readyBy: said };
    return { ...request, readyBy: answer === 'yes' ? concern.suggested : null };
  }
  const amount = parseRequest(reply, truck, new Date(), 'floorPrice').floorPrice;
  if (amount !== undefined) return { ...request, floorPrice: amount };
  // "Pakka 4,500?" A yes keeps what was said; anything else takes the likelier amount.
  return { ...request, floorPrice: answer === 'yes' ? concern.said : concern.alternative };
}

/** True if a reading would change anything in the request. */
function changes(request: LoadRequest, parsed: ParsedRequest): boolean {
  const merged = mergeRequest(request, parsed);
  return (
    merged.from !== request.from ||
    merged.to !== request.to ||
    merged.tonnes !== request.tonnes ||
    merged.floorPrice !== request.floorPrice ||
    merged.readyBy?.getTime() !== request.readyBy?.getTime() ||
    parsed.unclearCity !== undefined
  );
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
 * Reads what the owner said. The rules go first; in live mode, a longer sentence where the rules
 * found fewer than three details is also rewritten by the model, and that fills only the gaps.
 */
async function understand(text: string, truck: Truck, expecting?: RequestField): Promise<ParsedRequest> {
  const rules = parseRequest(text, truck, new Date(), expecting);
  if (!live.isOn() || fieldCount(rules) >= 3 || tokenize(text).length < 3) return rules;
  const line = await rewriteForRules(text);
  return line ? fillGaps(rules, parseRequest(line, truck, new Date(), expecting)) : rules;
}

/**
 * Runs the owner's side until the request is confirmed (returns it) or he says no,
 * goes quiet, or the turn budget runs out (returns null).
 */
export async function collectRequest(phone: Phone, truck: Truck, firstReply: string | null): Promise<LoadRequest | null> {
  let request = session.get().request;
  let pending: ParsedRequest | null = firstReply ? await understand(firstReply, truck) : null;
  const checked = new Set<Concern['kind']>();
  const failures = new Map<RequestField, number>();
  session.moveTo('asking');

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    if (pending) {
      const parsed = pending;
      request = mergeRequest(request, parsed);
      if (parsed.floorPrice !== undefined) checked.delete('price_check');
      if (parsed.tonnes !== undefined) checked.delete('tonnes_over');
      if (parsed.readyBy !== undefined) checked.delete('time_past');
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
      // Noise or an off-topic reply: "Awaaz saaf nahi aayi". After two, tap options appear too.
      const misses = failures.get(missing) ?? 0;
      if (misses >= 2) session.update({ choices: choicesFor(missing, request) });
      const reply = await ask(phone, questionFor(missing, misses));
      if (reply === null) return pause(phone);
      const understood = await understand(reply, truck, missing);
      if (hasAnyField(understood)) {
        failures.delete(missing);
        session.update({ choices: null });
        pending = understood;
      } else {
        failures.set(missing, misses + 1);
      }
      continue;
    }

    session.moveTo('readback');
    const reply = await confirm(phone, readback(request), truck);
    if (reply === null) return pause(phone);
    // "Haan, par 50 hazaar": a yes that also changes something is a correction, read back again.
    const correction = await understand(reply.text, truck);
    if (reply.answer === 'yes' && !changes(request, correction)) {
      session.moveTo('calling');
      session.updateTruck({ status: 'searching' });
      await voice.say(phone, lines.searchStarting);
      return request;
    }
    session.moveTo('asking');
    // "Nahi, 50 hazaar" carries its own correction; a bare "nahi" needs a follow-up question.
    if (hasAnyField(correction)) {
      pending = correction;
      continue;
    }
    const change = await ask(phone, lines.askChange);
    if (change === null) return pause(phone);
    pending = await understand(change, truck);
  }
  return pause(phone);
}

/** The owner went quiet: keep what he said as a draft he can pick up by tapping the mic. */
async function pause(phone: Phone): Promise<null> {
  session.update({ choices: null });
  session.moveTo('draft');
  await voice.say(phone, lines.draftSaved);
  return null;
}
