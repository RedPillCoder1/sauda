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
  'haan', 'han', 'haanji', 'hanji', 'ji haan', 'हां', 'हाँ', 'हांजी', 'जी हां',
  'theek hai', 'thik hai', 'ठीक है', 'ok', 'okay', 'ओके', 'yes', 'yeah',
  'book karo', 'book kar do', 'बुक करो', 'बुक कर दो', 'kar do', 'कर दो', 'kar dijiye', 'कर दीजिए',
  'chalega', 'चलेगा', 'shuru karo', 'शुरू करो', 'dhoondho', 'dhundho', 'ढूंढो', 'bilkul', 'बिल्कुल',
  'zaroor', 'जरूर', 'sahi hai', 'सही है',
  'chalel', 'चालेल', 'barobar', 'बरोबर', 'book kara', 'बुक करा', 'book it', 'go ahead',
];

// Words that mean yes only when they are the whole reply. In a longer sentence they are filler or
// something else: Marathi "ho" is also Hindi "ho gaya", "ji" is politeness, "chalo dekhte hain" means
// "let's see", and "pakka?" is a question.
const SHORT_POSITIVE = ['ho', 'हो', 'ji', 'जी', 'ha', 'theek', 'ठीक', 'chalo', 'चलो', 'pakka', 'पक्का', 'kara', 'करा'];

// Signs the owner is still thinking or asking something back. A yes with any of these is not a yes.
const HESITANT = [
  'soch', 'sochna', 'sochta', 'sochte', 'sochenge', 'dekhte', 'dekhenge', 'dekh lete', 'dekhta', 'shayad', 'maybe',
  'kya', 'kyon', 'kaise', 'baad mein', 'सोच', 'सोचना', 'देखते', 'देखेंगे', 'शायद', 'क्या', 'क्यों', 'बाद में',
];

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
  const asking = text.trim().endsWith('?') || hasAnyPhrase(tokens, HESITANT);
  if (negative && !positive) return 'no';
  if (positive && !negative && !asking) return 'yes';
  return 'unclear';
}
