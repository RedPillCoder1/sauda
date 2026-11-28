import { findNumbers } from './numbers';
import { keyOf, keySet } from './text';

export type DayPart = 'subah' | 'dopahar' | 'shaam' | 'raat';

const DAYS: [string[], number][] = [
  [['aaj', 'आज', 'today'], 0],
  [['kal', 'कल', 'tomorrow', 'udya', 'udyaa', 'उद्या'], 1],
  [['parso', 'parson', 'parsoon', 'परसों', 'परसो', 'parva', 'परवा'], 2],
];

const PARTS: [string[], DayPart][] = [
  [['subah', 'subha', 'सुबह', 'morning', 'sakali', 'sakaali', 'सकाळी'], 'subah'],
  [['dopahar', 'dopehar', 'दोपहर', 'afternoon', 'dupari', 'दुपारी'], 'dopahar'],
  [['shaam', 'sham', 'शाम', 'evening', 'sandhyakali', 'संध्याकाळी'], 'shaam'],
  [['raat', 'rat', 'रात', 'night', 'ratri', 'रात्री'], 'raat'],
];

/** The hour a part of the day means when no time is said. */
export const PART_DEFAULT_HOUR: Record<DayPart, number> = { subah: 8, dopahar: 13, shaam: 18, raat: 22 };

const BAJE = keySet(['baje', 'bje', 'बजे', 'oclock', 'vajta', 'वाजता']);
const AM = keySet(['am']);
const PM = keySet(['pm']);

/** The last word from the table in the sentence, so a correction ("aaj nahi, kal") wins. */
function lookup<T>(tokens: string[], table: [string[], T][]): { value: T; index: number } | null {
  const tables = table.map(([words, value]) => ({ keys: keySet(words), value }));
  for (let index = tokens.length - 1; index >= 0; index--) {
    const key = keyOf(tokens[index]);
    const match = tables.find((t) => t.keys.has(key));
    if (match) return { value: match.value, index };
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

  if (readyBy <= now) {
    if (!day) {
      // With no day said, a time that has already passed today means tomorrow.
      readyBy.setDate(readyBy.getDate() + 1);
    } else if (day.value === 0 && hour === null && !part) {
      // A bare "aaj" late in the day means "later today", not this morning: two hours from now.
      readyBy.setTime(now.getTime() + 2 * 3600000);
      readyBy.setMinutes(0, 0, 0);
    }
  }
  return { readyBy, used };
}
