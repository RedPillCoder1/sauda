import { isDevanagari, keyOf, keySet, normalize, romanKey, similarity } from './text';

export interface City {
  name: string;
  hi: string;
  aliases?: string[];
  hiAliases?: string[];
}

// Major freight cities, then the Delhi-area pickup points the demo brokers load from.
export const cities: City[] = [
  { name: 'Delhi', hi: 'दिल्ली', aliases: ['Dilli', 'New Delhi'], hiAliases: ['देहली'] },
  { name: 'Mumbai', hi: 'मुंबई', aliases: ['Bombay', 'Bambai'], hiAliases: ['बंबई', 'मुम्बई'] },
  { name: 'Pune', hi: 'पुणे', aliases: ['Poona'], hiAliases: ['पूना'] },
  { name: 'Nagpur', hi: 'नागपुर' },
  { name: 'Nashik', hi: 'नासिक', aliases: ['Nasik'], hiAliases: ['नाशिक'] },
  { name: 'Aurangabad', hi: 'औरंगाबाद', aliases: ['Sambhajinagar'], hiAliases: ['संभाजीनगर'] },
  { name: 'Ahmedabad', hi: 'अहमदाबाद', aliases: ['Amdavad'], hiAliases: ['अमदावाद'] },
  { name: 'Surat', hi: 'सूरत' },
  { name: 'Vadodara', hi: 'वडोदरा', aliases: ['Baroda'], hiAliases: ['बड़ौदा'] },
  { name: 'Rajkot', hi: 'राजकोट' },
  { name: 'Jaipur', hi: 'जयपुर' },
  { name: 'Jodhpur', hi: 'जोधपुर' },
  { name: 'Udaipur', hi: 'उदयपुर' },
  { name: 'Kota', hi: 'कोटा' },
  { name: 'Ajmer', hi: 'अजमेर' },
  { name: 'Indore', hi: 'इंदौर', hiAliases: ['इन्दौर'] },
  { name: 'Bhopal', hi: 'भोपाल' },
  { name: 'Jabalpur', hi: 'जबलपुर' },
  { name: 'Gwalior', hi: 'ग्वालियर' },
  { name: 'Raipur', hi: 'रायपुर' },
  { name: 'Bilaspur', hi: 'बिलासपुर' },
  { name: 'Bhilai', hi: 'भिलाई' },
  { name: 'Lucknow', hi: 'लखनऊ', aliases: ['Lakhnau'] },
  { name: 'Kanpur', hi: 'कानपुर' },
  { name: 'Agra', hi: 'आगरा' },
  { name: 'Varanasi', hi: 'वाराणसी', aliases: ['Banaras', 'Benares'], hiAliases: ['बनारस'] },
  { name: 'Prayagraj', hi: 'प्रयागराज', aliases: ['Allahabad'], hiAliases: ['इलाहाबाद'] },
  { name: 'Meerut', hi: 'मेरठ' },
  { name: 'Bareilly', hi: 'बरेली' },
  { name: 'Gorakhpur', hi: 'गोरखपुर' },
  { name: 'Aligarh', hi: 'अलीगढ़' },
  { name: 'Patna', hi: 'पटना' },
  { name: 'Ranchi', hi: 'रांची', hiAliases: ['राँची'] },
  { name: 'Jamshedpur', hi: 'जमशेदपुर' },
  { name: 'Dhanbad', hi: 'धनबाद' },
  { name: 'Kolkata', hi: 'कोलकाता', aliases: ['Calcutta', 'Kalkatta'], hiAliases: ['कलकत्ता'] },
  { name: 'Siliguri', hi: 'सिलीगुड़ी' },
  { name: 'Bhubaneswar', hi: 'भुवनेश्वर' },
  { name: 'Cuttack', hi: 'कटक' },
  { name: 'Guwahati', hi: 'गुवाहाटी' },
  { name: 'Hyderabad', hi: 'हैदराबाद' },
  { name: 'Vijayawada', hi: 'विजयवाड़ा' },
  { name: 'Visakhapatnam', hi: 'विशाखापत्तनम', aliases: ['Vizag'], hiAliases: ['वाइज़ैग'] },
  { name: 'Bengaluru', hi: 'बेंगलुरु', aliases: ['Bangalore', 'Bengalooru'], hiAliases: ['बैंगलोर', 'बंगलौर'] },
  { name: 'Chennai', hi: 'चेन्नई', aliases: ['Madras'], hiAliases: ['मद्रास'] },
  { name: 'Coimbatore', hi: 'कोयंबटूर' },
  { name: 'Madurai', hi: 'मदुरै' },
  { name: 'Kochi', hi: 'कोच्चि', aliases: ['Cochin'], hiAliases: ['कोचीन'] },
  { name: 'Mangaluru', hi: 'मंगलुरु', aliases: ['Mangalore'], hiAliases: ['मंगलौर'] },
  { name: 'Hubballi', hi: 'हुबली', aliases: ['Hubli'] },
  { name: 'Belagavi', hi: 'बेलगाम', aliases: ['Belgaum'] },
  { name: 'Goa', hi: 'गोवा' },
  { name: 'Kolhapur', hi: 'कोल्हापुर' },
  { name: 'Solapur', hi: 'सोलापुर' },
  { name: 'Amravati', hi: 'अमरावती' },
  { name: 'Akola', hi: 'अकोला' },
  { name: 'Chandigarh', hi: 'चंडीगढ़' },
  { name: 'Ludhiana', hi: 'लुधियाना' },
  { name: 'Amritsar', hi: 'अमृतसर' },
  { name: 'Jalandhar', hi: 'जालंधर' },
  { name: 'Panipat', hi: 'पानीपत' },
  { name: 'Dehradun', hi: 'देहरादून' },
  { name: 'Haridwar', hi: 'हरिद्वार' },
  { name: 'Jammu', hi: 'जम्मू' },
  { name: 'Okhla', hi: 'ओखला' },
  { name: 'Gurugram', hi: 'गुरुग्राम', aliases: ['Gurgaon'], hiAliases: ['गुड़गांव'] },
  { name: 'Ghaziabad', hi: 'गाज़ियाबाद' },
  { name: 'Faridabad', hi: 'फरीदाबाद' },
  { name: 'Noida', hi: 'नोएडा', hiAliases: ['नोयडा'] },
  { name: 'Sonipat', hi: 'सोनीपत' },
  { name: 'Kundli', hi: 'कुंडली' },
  { name: 'Bahadurgarh', hi: 'बहादुरगढ़' },
  { name: 'Manesar', hi: 'मानेसर' },
  { name: 'Narela', hi: 'नरेला' },
];

// Everyday words that sit close to a city name ("pata" and Patna, "kal" and Kota)
// and must never be read as one.
const NOT_CITIES = keySet([
  'pata', 'gaadi', 'gadi', 'truck', 'mein', 'main', 'hai', 'hain', 'hoon', 'gayi', 'gai', 'khali', 'chahiye',
  'kitna', 'kahan', 'kab', 'abhi', 'wapas', 'vapas', 'bhai', 'saab', 'aur', 'bhi', 'karo', 'karna', 'dena',
  'book', 'theek', 'thik', 'rupaye', 'rupees', 'bhaada', 'bhada', 'kiraya', 'minimum', 'load', 'tak', 'subah',
  'shaam', 'raat', 'dopahar', 'haan', 'nahi', 'nahin', 'hazaar', 'hazar', 'lakh', 'ton', 'baje', 'kal', 'aaj',
  'parso', 'parson', 'wala', 'wali', 'liye', 'chalega', 'achha', 'accha', 'dhundho', 'dhoondho', 'please',
  'पता', 'गाड़ी', 'ट्रक', 'में', 'है', 'हैं', 'हूं', 'गई', 'खाली', 'चाहिए', 'कितना', 'कहां', 'कब', 'अभी', 'वापस',
  'भाई', 'और', 'भी', 'करो', 'बुक', 'ठीक', 'रुपये', 'रुपए', 'भाड़ा', 'किराया', 'लोड', 'तक', 'सुबह', 'शाम', 'रात',
  'दोपहर', 'हां', 'नहीं', 'हजार', 'लाख', 'टन', 'बजे', 'कल', 'आज', 'परसों', 'वाला', 'लिए', 'चलेगा', 'अच्छा',
]);

interface Form {
  key: string;
  city: City;
  devanagari: boolean;
}

const forms: Form[] = cities.flatMap((city) => [
  ...[city.name, ...(city.aliases ?? [])].map((n) => ({ key: romanKey(n), city, devanagari: false })),
  ...[city.hi, ...(city.hiAliases ?? [])].map((h) => ({ key: normalize(h).replace(/\s/g, ''), city, devanagari: true })),
]);

const MATCH_THRESHOLD = 0.75;
const TIE_MARGIN = 0.1;

export interface CityMatch {
  city: City;
  score: number;
  /** A second city almost as close, e.g. "Haipur" could be Jaipur or Raipur. */
  runnerUp?: City;
}

/** Matches one word (or two words run together) against the city list, allowing small misspellings. */
export function matchCity(word: string): CityMatch | null {
  const devanagari = isDevanagari(word);
  const key = devanagari ? normalize(word).replace(/\s/g, '') : romanKey(word);
  if (key.length < 3) return null;

  const bestByCity = new Map<City, number>();
  for (const form of forms) {
    if (form.devanagari !== devanagari) continue;
    const score = similarity(key, form.key);
    if (score > (bestByCity.get(form.city) ?? 0)) bestByCity.set(form.city, score);
  }
  const ranked = [...bestByCity.entries()].sort((a, b) => b[1] - a[1]);
  const [best, second] = ranked;
  if (!best) return null;
  if (best[1] === 1) return { city: best[0], score: 1 };
  if (key.length < 4 || best[1] < MATCH_THRESHOLD) return null;

  const close = second && second[1] >= MATCH_THRESHOLD && best[1] - second[1] < TIE_MARGIN;
  return { city: best[0], score: best[1], runnerUp: close ? second[0] : undefined };
}

export interface CityMention extends CityMatch {
  /** Token positions the city name covers. */
  start: number;
  end: number;
}

/** Finds every city named in a token list, skipping positions already used (numbers, times). */
export function findCities(tokens: string[], skip: Set<number> = new Set()): CityMention[] {
  const usable = (i: number) => i < tokens.length && !skip.has(i) && !NOT_CITIES.has(keyOf(tokens[i]));
  const mentions: CityMention[] = [];

  for (let i = 0; i < tokens.length; i++) {
    if (!usable(i)) continue;
    const single = matchCity(tokens[i]);
    const pair = usable(i + 1) ? matchCity(tokens[i] + tokens[i + 1]) : null;
    if (pair && pair.score >= 0.85 && pair.score > (single?.score ?? 0)) {
      mentions.push({ ...pair, start: i, end: i + 1 });
      i++;
    } else if (single) {
      mentions.push({ ...single, start: i, end: i });
    }
  }
  return mentions;
}

export function cityByName(name: string): City | undefined {
  return cities.find((city) => city.name === name);
}

// Marathi joins place words to the city: "नागपूरचा" (Nagpur's), "दिल्लीमध्ये" (in Delhi), "पुण्याहून" (from Pune).
const PLACE_SUFFIXES = ['पर्यंत', 'पासून', 'मध्ये', 'हून', 'चा', 'ची', 'चे', 'ला', 'त'];

/** Splits "नागपूरचा" into "नागपूर" and "चा", so the city and its role can both be read. */
export function splitPlaceSuffixes(tokens: string[]): string[] {
  return tokens.flatMap((token) => {
    if (!isDevanagari(token) || matchCity(token)) return [token];
    for (const suffix of PLACE_SUFFIXES) {
      if (!token.endsWith(suffix) || token.length < suffix.length + 3) continue;
      const stem = token.slice(0, -suffix.length);
      const match = matchCity(stem);
      if (match && !match.runnerUp) return [stem, suffix];
    }
    return [token];
  });
}
