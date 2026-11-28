import { routeAverage } from '../data/seed';
import type { LoadRequest, Truck } from '../data/types';
import { findCities, splitPlaceSuffixes, type CityMention } from './cities';
import { findNumbers } from './numbers';
import { parseTime } from './time';
import { keyOf, keySet, tokenize } from './text';

export type RequestField = keyof LoadRequest;
export type CityField = 'from' | 'to';

export interface ParsedRequest {
  from?: string;
  to?: string;
  tonnes?: number;
  readyBy?: Date;
  floorPrice?: number;
  /** A city that could be one of two, e.g. "Haipur": Jaipur or Raipur. */
  unclearCity?: { field: CityField; options: [string, string] };
}

const TONNES = keySet(['ton', 'tan', 'tons', 'tonne', 'tonnes', 'टन']);
const CLOCK = keySet(['baje', 'bje', 'बजे', 'am', 'pm', 'vajta', 'वाजता']);

// "Nagpur se" is where the load starts; "Nagpur ka load", "Nagpur tak", "Nagpur ke liye" is where it goes.
// Marathi works the same way: "Nagpur hun" or "pasun" for the start, "Nagpur cha load" or "paryant" for the end.
const ORIGIN_AFTER = keySet(['se', 'say', 'से', 'hun', 'pasun', 'हून', 'पासून']);
const ORIGIN_BEFORE = keySet(['from']);
const DESTINATION_AFTER = keySet([
  'ka', 'ki', 'ke', 'tak', 'ko', 'liye', 'wala', 'का', 'की', 'के', 'तक', 'को', 'लिए', 'वाला',
  'cha', 'chi', 'che', 'paryant', 'चा', 'ची', 'चे', 'पर्यंत', 'ला',
]);
const DESTINATION_BEFORE = keySet(['to', 'for']);

function roleOf(tokens: string[], mention: CityMention): CityField | null {
  const after = keyOf(tokens[mention.end + 1] ?? '');
  const before = keyOf(tokens[mention.start - 1] ?? '');
  if (ORIGIN_AFTER.has(after) || ORIGIN_BEFORE.has(before)) return 'from';
  if (DESTINATION_AFTER.has(after) || DESTINATION_BEFORE.has(before)) return 'to';
  return null;
}

/** Reads one sentence from the owner. Only the fields actually said are returned. */
export function parseRequest(text: string, truck: Truck, now = new Date()): ParsedRequest {
  const tokens = splitPlaceSuffixes(tokenize(text));
  const parsed: ParsedRequest = {};
  const used = new Set<number>();

  const time = parseTime(tokens, now);
  if (time) {
    parsed.readyBy = time.readyBy;
    time.used.forEach((i) => used.add(i));
  }

  for (const span of findNumbers(tokens)) {
    const next = keyOf(tokens[span.end + 1] ?? '');
    for (let i = span.start; i <= span.end; i++) used.add(i);
    if (TONNES.has(next)) {
      parsed.tonnes ??= span.value;
    } else if (!CLOCK.has(next) && span.strong && span.value >= 100) {
      parsed.floorPrice ??= span.value;
    }
  }

  const mentions = findCities(tokens, used);
  const unassigned: CityMention[] = [];
  for (const mention of mentions) {
    const role = roleOf(tokens, mention);
    if (!role || parsed[role] !== undefined) {
      unassigned.push(mention);
      continue;
    }
    assign(parsed, role, mention);
  }
  for (const mention of unassigned) {
    // A lone city that isn't where the truck stands is where the owner wants to go.
    let role: CityField;
    if (parsed.from === undefined && parsed.to === undefined && unassigned.length === 1) {
      role = mention.city.name === truck.city ? 'from' : 'to';
    } else {
      role = parsed.from === undefined && unassigned.length > 1 && mention === unassigned[0] ? 'from' : 'to';
    }
    if (parsed[role] === undefined) assign(parsed, role, mention);
  }
  return parsed;
}

function assign(parsed: ParsedRequest, role: CityField, mention: CityMention) {
  if (mention.runnerUp) {
    parsed.unclearCity ??= { field: role, options: [mention.city.name, mention.runnerUp.name] };
  } else {
    parsed[role] = mention.city.name;
  }
}

export function hasAnyField(parsed: ParsedRequest): boolean {
  return (
    parsed.from !== undefined ||
    parsed.to !== undefined ||
    parsed.tonnes !== undefined ||
    parsed.readyBy !== undefined ||
    parsed.floorPrice !== undefined ||
    parsed.unclearCity !== undefined
  );
}

/** A new request for a truck: it starts where the truck is, at full capacity. */
export function requestFor(truck: Truck): LoadRequest {
  return { from: truck.city, to: null, tonnes: truck.capacityTonnes, readyBy: null, floorPrice: null };
}

export function mergeRequest(request: LoadRequest, parsed: ParsedRequest): LoadRequest {
  return {
    from: parsed.from ?? request.from,
    to: parsed.to ?? request.to,
    tonnes: parsed.tonnes ?? request.tonnes,
    readyBy: parsed.readyBy ?? request.readyBy,
    floorPrice: parsed.floorPrice ?? request.floorPrice,
  };
}

/** The next thing Sauda still has to ask for, in the order it asks. */
export function nextMissing(request: LoadRequest): RequestField | null {
  if (!request.to) return 'to';
  if (!request.readyBy) return 'readyBy';
  if (request.floorPrice === null) return 'floorPrice';
  return null;
}

export type Concern =
  | { kind: 'tonnes_over'; said: number; capacity: number }
  | { kind: 'price_check'; said: number; alternative: number };

/**
 * Numbers that are probably misheard: more tonnes than the truck carries, or a floor price
 * under half or over double the route's usual fare ("Pakka 4,500? Ya 45,000?").
 */
export function findConcern(request: LoadRequest, truck: Truck): Concern | null {
  if (request.tonnes !== null && request.tonnes > truck.capacityTonnes) {
    return { kind: 'tonnes_over', said: request.tonnes, capacity: truck.capacityTonnes };
  }
  const average = routeAverage(request.from, request.to);
  const floor = request.floorPrice;
  if (average && floor) {
    if (floor < average / 2) return { kind: 'price_check', said: floor, alternative: floor * 10 };
    if (floor > average * 2) return { kind: 'price_check', said: floor, alternative: Math.round(floor / 10) };
  }
  return null;
}

/** How many fields a parse found. */
export function fieldCount(parsed: ParsedRequest): number {
  return (['from', 'to', 'tonnes', 'readyBy', 'floorPrice'] as const).filter((k) => parsed[k] !== undefined).length;
}

/**
 * Combines the rule parser's reading with a second reading (from live mode).
 * The rules win wherever they found something; the second reading only fills the gaps.
 */
export function fillGaps(rules: ParsedRequest, extra: ParsedRequest): ParsedRequest {
  const merged: ParsedRequest = { ...extra };
  for (const key of ['from', 'to', 'tonnes', 'readyBy', 'floorPrice'] as const) {
    if (rules[key] !== undefined) (merged as Record<string, unknown>)[key] = rules[key];
  }
  const unclear = rules.unclearCity ?? extra.unclearCity;
  if (unclear && merged[unclear.field] === undefined) merged.unclearCity = unclear;
  else delete merged.unclearCity;
  return merged;
}
