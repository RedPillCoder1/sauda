import { keyOf, normalize, romanKey } from './text';

/** Hindi number words from 0 to 99, as the Hindi voice should read them. */
const HINDI_WORDS = [
  '', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ',
  'दस', 'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस',
  'बीस', 'इक्कीस', 'बाईस', 'तेईस', 'चौबीस', 'पच्चीस', 'छब्बीस', 'सत्ताईस', 'अट्ठाईस', 'उनतीस',
  'तीस', 'इकतीस', 'बत्तीस', 'तैंतीस', 'चौंतीस', 'पैंतीस', 'छत्तीस', 'सैंतीस', 'अड़तीस', 'उनतालीस',
  'चालीस', 'इकतालीस', 'बयालीस', 'तैंतालीस', 'चवालीस', 'पैंतालीस', 'छियालीस', 'सैंतालीस', 'अड़तालीस', 'उनचास',
  'पचास', 'इक्यावन', 'बावन', 'तिरेपन', 'चौवन', 'पचपन', 'छप्पन', 'सत्तावन', 'अट्ठावन', 'उनसठ',
  'साठ', 'इकसठ', 'बासठ', 'तिरेसठ', 'चौंसठ', 'पैंसठ', 'छियासठ', 'सड़सठ', 'अड़सठ', 'उनहत्तर',
  'सत्तर', 'इकहत्तर', 'बहत्तर', 'तिहत्तर', 'चौहत्तर', 'पचहत्तर', 'छिहत्तर', 'सतहत्तर', 'अठहत्तर', 'उन्यासी',
  'अस्सी', 'इक्यासी', 'बयासी', 'तिरासी', 'चौरासी', 'पचासी', 'छियासी', 'सत्तासी', 'अट्ठासी', 'नवासी',
  'नब्बे', 'इक्यानबे', 'बानबे', 'तिरानबे', 'चौरानबे', 'पचानबे', 'छियानबे', 'सत्तानबे', 'अट्ठानबे', 'निन्यानबे',
];

/** Common Roman spellings of the same words, separated by "|". */
const ROMAN_WORDS = [
  '', 'ek', 'do', 'teen|tin', 'char|chaar', 'paanch|panch', 'chhah|chhe|che', 'saat|sat', 'aath|ath', 'nau',
  'das|dus', 'gyarah|gyara', 'barah|bara', 'terah|tera', 'chaudah|chauda', 'pandrah|pandra', 'solah|sola', 'satrah|satra', 'atharah|athara', 'unnis|unees',
  'bees|bis', 'ikkis|ikkees', 'bais|baees', 'teis|teyis', 'chaubis|chaubees', 'pachchis|pachis|pachees', 'chhabbis|chhabbees', 'sattais|sattaees', 'atthais|athais', 'untis|untees',
  'tis|tees', 'ikattis|iktis|ikatees', 'battis|battees', 'taintis|tentis', 'chauntis|chauntees', 'paintis|pentis|paintees', 'chhattis|chhattees', 'saintis|saintees', 'adtis|artis|adtees', 'untalis|untalees',
  'chalis|chalees', 'iktalis|iktalees', 'bayalis|bayalees', 'taintalis|tetalis', 'chavalis|chawalees|chauvalis', 'paintalis|paintalees|pentalis', 'chhiyalis|chhiyalees', 'saintalis|saintalees', 'adtalis|artalis|adtalees', 'unchas|unchaas',
  'pachas|pachaas', 'ikyavan|ikyaavan', 'bavan|baavan', 'tirpan|tirepan', 'chauvan|chauwan', 'pachpan', 'chhappan', 'sattavan|sattawan', 'atthavan|athavan', 'unsath|unsaath',
  'saath', 'iksath', 'basath|baasath', 'tirsath|tiresath', 'chaunsath', 'painsath', 'chhiyasath', 'sadsath|sarsath', 'adsath|arsath', 'unhattar',
  'sattar', 'ikhattar', 'bahattar', 'tihattar', 'chauhattar', 'pachhattar|pachattar', 'chhihattar', 'sathattar|satattar', 'athhattar|athattar', 'unyasi|unasi',
  'assi|asi', 'ikyasi', 'bayasi', 'tirasi', 'chaurasi', 'pachasi', 'chhiyasi', 'sattasi', 'atthasi', 'navasi|nawasi',
  'nabbe', 'ikyanve|ikyanbe', 'banve|baanbe', 'tiranve|tiranbe', 'chauranve|chauranbe', 'pachanve|pachanbe', 'chhiyanve|chhiyanbe', 'sattanve|sattanbe', 'atthanve|atthanbe', 'ninyanve|ninyanbe',
];

const EXTRA_WORDS: [string, number][] = [
  ['छः', 6], ['छे', 6], ['डेढ़', 1.5], ['dedh', 1.5], ['derh', 1.5], ['ढाई', 2.5], ['dhai', 2.5], ['dhaai', 2.5],
];

const MULTIPLIER_WORDS: [string, number][] = [
  ['sau', 100], ['सौ', 100],
  ['hazaar', 1000], ['hazar', 1000], ['hajar', 1000], ['thousand', 1000], ['हजार', 1000],
  ['lakh', 100000], ['lac', 100000], ['lakhs', 100000], ['laakh', 100000], ['लाख', 100000],
  ['crore', 10000000], ['karod', 10000000], ['करोड़', 10000000],
];

function buildWordTable() {
  const table = new Map<string, number>();
  const conflicts: string[] = [];
  const add = (word: string, value: number) => {
    const key = keyOf(word);
    const existing = table.get(key);
    if (existing !== undefined && existing !== value) conflicts.push(`${word}: ${existing} or ${value}`);
    else table.set(key, value);
  };
  HINDI_WORDS.forEach((word, value) => word && add(normalize(word), value));
  ROMAN_WORDS.forEach((words, value) => words && words.split('|').forEach((w) => add(romanKey(w), value)));
  EXTRA_WORDS.forEach(([word, value]) => add(word, value));
  return { table, conflicts };
}

const { table: WORD_VALUES, conflicts: WORD_CONFLICTS } = buildWordTable();
const MULTIPLIERS = new Map(MULTIPLIER_WORDS.map(([word, value]) => [keyOf(word), value]));

/** Spellings that would map to two different numbers. Kept empty by a unit test. */
export const wordTableConflicts = WORD_CONFLICTS;

export interface NumberSpan {
  value: number;
  /** First and last token of the number. */
  start: number;
  end: number;
  /** Written with digits or with hazaar/lakh. Bare words like "do" are too common to trust alone. */
  strong: boolean;
}

type Piece = { kind: 'value'; value: number; digits: boolean } | { kind: 'multiplier'; value: number } | { kind: 'thousands'; value: number };

function readPiece(token: string): Piece | null {
  if (/^\d+(\.\d+)?$/.test(token)) return { kind: 'value', value: Number(token), digits: true };
  const k = /^(\d+(?:\.\d+)?)k$/.exec(token);
  if (k) return { kind: 'thousands', value: Number(k[1]) };
  const key = keyOf(token);
  const multiplier = MULTIPLIERS.get(key);
  if (multiplier) return { kind: 'multiplier', value: multiplier };
  const word = WORD_VALUES.get(key);
  if (word !== undefined) return { kind: 'value', value: word, digits: false };
  return null;
}

/** Finds every number in a token list: "45000", "45 hazaar", "45k", "1.5 lakh", "paintalis hazaar". */
export function findNumbers(tokens: string[]): NumberSpan[] {
  const spans: NumberSpan[] = [];
  let i = 0;
  while (i < tokens.length) {
    const first = readPiece(tokens[i]);
    if (!first || first.kind === 'multiplier') {
      i++;
      continue;
    }
    const start = i;
    let total = 0;
    let current = 0;
    let strong = false;
    let lastWasDigits = false;

    for (let piece = readPiece(tokens[i]); piece && i < tokens.length; piece = readPiece(tokens[++i] ?? '')) {
      if (piece.kind === 'value') {
        // Two digit groups in a row ("20 45000") are two separate numbers.
        if (piece.digits && lastWasDigits) break;
        current += piece.value;
        strong ||= piece.digits;
        lastWasDigits = piece.digits;
      } else if (piece.kind === 'thousands') {
        total += piece.value * 1000;
        strong = true;
        lastWasDigits = true;
      } else {
        strong = true;
        lastWasDigits = false;
        if (piece.value === 100) {
          current = (current || 1) * 100;
        } else {
          total += (current || 1) * piece.value;
          current = 0;
        }
      }
    }
    spans.push({ value: Math.round(total + current), start, end: i - 1, strong });
  }
  return spans;
}

/** The first amount of money in a sentence, if any. */
export function parseAmount(text: string, tokens = normalize(text).split(' ')): number | null {
  const span = findNumbers(tokens).find((s) => s.strong && s.value >= 100);
  return span ? span.value : null;
}

/** 48500 becomes "अड़तालीस हज़ार पाँच सौ", so the Hindi voice never reads numbers in English. */
export function toHindiWords(n: number): string {
  let rest = Math.round(Math.abs(n));
  if (rest === 0) return 'शून्य';
  const parts: string[] = [];
  const crore = Math.floor(rest / 10000000);
  rest %= 10000000;
  const lakh = Math.floor(rest / 100000);
  rest %= 100000;
  const thousand = Math.floor(rest / 1000);
  rest %= 1000;
  const hundred = Math.floor(rest / 100);
  rest %= 100;
  if (crore) parts.push(toHindiWords(crore), 'करोड़');
  if (lakh) parts.push(HINDI_WORDS[lakh], 'लाख');
  if (thousand) parts.push(HINDI_WORDS[thousand], 'हज़ार');
  if (hundred) parts.push(HINDI_WORDS[hundred], 'सौ');
  if (rest) parts.push(HINDI_WORDS[rest]);
  return parts.join(' ');
}

/** 145000 becomes "1,45,000", the way Indian prices are written. */
export function formatIndian(n: number): string {
  return Math.round(n).toLocaleString('en-IN');
}
