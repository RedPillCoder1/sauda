import { findNumbers } from './numbers';
import { keyOf, keySet } from './text';

export type DayPart = 'subah' | 'dopahar' | 'shaam' | 'raat';

const DAYS: [string[], number][] = [
  [['aaj', 'आज', 'today'], 0],
  [['kal', 'कल', 'tomorrow'], 1],
  [['parso', 'parson', 'parsoon', 'परसों', 'परसो'], 2],
];

const PARTS: [string[], DayPart][] = [
  [['subah', 'subha', 'सुबह', 'morning'], 'subah'],
  [['dopahar', 'dopehar', 'दोपहर', 'afternoon'], 'dopahar'],
  [['shaam', 'sham', 'शाम', 'evening'], 'shaam'],
  [['raat', 'rat', 'रात', 'night'], 'raat'],
];

/** The hour a part of the day means when no time is said. */
export const PART_DEFAULT_HOUR: Record<DayPart, number> = { subah: 8, dopahar: 13, shaam: 18, raat: 22 };

const BAJE = keySet(['baje', 'bje', 'बजे', 'oclock']);
const AM = keySet(['am']);
const PM = keySet(['pm']);

function lookup<T>(tokens: string[], table: [string[], T][]): { value: T; index: number } | null {
  for (const [words, value] of table) {
    const keys = keySet(words);
    const index = tokens.findIndex((t) => keys.has(keyOf(t)));
    if (index !== -1) return { value, index };
  }
  return null;
}

function to24Hour(hour: number, part: DayPart | null, meridiem: 'am' | 'pm' | null): number {
  if (meridiem === 'pm' && hour < 12) return hour + 12;
  if (meridiem === 'am' && hour === 12) return 0;
  if (meridiem) return hour;
  if (part === 'shaam' && hour < 12) return hour + 12;
  if (part === 'raat' && hour < 12 && hour > 4) return hour + 12;
  if (part === 'dopahar' && hour < 7) return hour + 12;
  return hour;
}

export interface TimeMatch {
  readyBy: Date;
  /** Token positions used, so other parsers skip them. */
  used: number[];
}

/** Reads "kal subah", "aaj shaam 6 baje", "parso dopahar 2 baje" or "8 pm" as a date and hour. */
export function parseTime(tokens: string[], now: Date): TimeMatch | null {
  const day = lookup(tokens, DAYS);
  const part = lookup(tokens, PARTS);

  let hour: number | null = null;
  const used: number[] = [];
  for (const span of findNumbers(tokens)) {
    const next = keyOf(tokens[span.end + 1] ?? '');
    const meridiem = AM.has(next) ? 'am' : PM.has(next) ? 'pm' : null;
    if ((BAJE.has(next) || meridiem) && span.value >= 1 && span.value <= 12) {
      hour = to24Hour(span.value, part?.value ?? null, meridiem);
      for (let i = span.start; i <= span.end + 1; i++) used.push(i);
      break;
    }
  }

  if (!day && !part && hour === null) return null;
  if (day) used.push(day.index);
  if (part) used.push(part.index);

  const resolvedHour = hour ?? (part ? PART_DEFAULT_HOUR[part.value] : PART_DEFAULT_HOUR.subah);
  const readyBy = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (day?.value ?? 0), resolvedHour, 0, 0, 0);

  // With no day said, a time that has already passed today means tomorrow.
  if (!day && readyBy <= now) readyBy.setDate(readyBy.getDate() + 1);
  return { readyBy, used };
}
