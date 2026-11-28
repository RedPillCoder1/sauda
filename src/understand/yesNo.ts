import { hasAnyPhrase, tokenize, withoutPhrases } from './text';

export type Answer = 'yes' | 'no' | 'unclear';

// "45 hazaar se kam nahi" sets a price floor; its "nahi" is not a refusal.
const FLOOR_PHRASES = [
  'se kam nahi', 'se kam nahin', 'kam nahi', 'kam nahin', 'se neeche nahi', 'se niche nahi',
  'से कम नहीं', 'कम नहीं', 'से नीचे नहीं',
  'peksha kami nahi', 'kami nahi', 'पेक्षा कमी नाही', 'कमी नाही',
];

const CLEAR_NO = [
  'nahi chalega', 'nahin chalega', 'नहीं चलेगा', 'abhi nahi', 'अभी नहीं', 'mat karo', 'मत करो', 'nahi ji', 'नहीं जी',
  'karu naka', 'करू नका', 'nako', 'नको',
];

const NEGATIVE = [
  'nahi', 'nahin', 'nai', 'नहीं', 'नही', 'mat', 'मत', 'ruko', 'रुको', 'ruk jao', 'रुक जाओ',
  'cancel', 'कैंसल', 'no', 'nope', 'mana', 'मना', 'नाही', 'naka', 'नका',
];

const POSITIVE = [
  'haan', 'han', 'ha', 'haanji', 'hanji', 'ji haan', 'हां', 'हाँ', 'हांजी', 'जी हां', 'ji', 'जी',
  'theek hai', 'thik hai', 'theek', 'ठीक है', 'ठीक', 'ok', 'okay', 'ओके', 'yes', 'yeah',
  'book karo', 'book kar do', 'बुक करो', 'बुक कर दो', 'kar do', 'कर दो', 'kar dijiye', 'कर दीजिए',
  'chalega', 'चलेगा', 'shuru karo', 'शुरू करो', 'dhoondho', 'dhundho', 'ढूंढो', 'bilkul', 'बिल्कुल',
  'zaroor', 'जरूर', 'chalo', 'चलो', 'pakka', 'पक्का', 'sahi hai', 'सही है',
  'chalel', 'चालेल', 'barobar', 'बरोबर', 'book kara', 'बुक करा', 'kara', 'करा', 'book it', 'go ahead',
];

// Marathi "ho" means yes, but it is also part of Hindi "ho gaya", so it only counts on its own.
const SHORT_POSITIVE = ['ho', 'हो'];

/**
 * Classifies a reply to a yes/no question. Anything mixed or unknown is "unclear",
 * and the flow never books on an unclear answer.
 */
export function classifyYesNo(text: string): Answer {
  const tokens = withoutPhrases(tokenize(text), FLOOR_PHRASES);
  if (tokens.length === 0) return 'unclear';
  if (hasAnyPhrase(tokens, CLEAR_NO)) return 'no';
  const negative = hasAnyPhrase(tokens, NEGATIVE);
  const positive = hasAnyPhrase(tokens, POSITIVE) || (tokens.length <= 2 && hasAnyPhrase(tokens, SHORT_POSITIVE));
  if (negative && !positive) return 'no';
  if (positive && !negative) return 'yes';
  return 'unclear';
}
