// Lines Sauda builds from live data: Devanagari for the voice, Roman Hinglish on screen, English subtitle.
import { brokerById } from '../data/seed';
import type { Line, LoadRequest, Offer, Owner, Truck } from '../data/types';
import type { Proposal } from './session';
import { cityByName } from '../understand/cities';
import { formatIndian, toHindiWords } from '../understand/numbers';
import type { Concern, RequestField } from '../understand/request';

const DAY_NAMES = [
  { hi: 'आज', show: 'aaj', en: 'today' },
  { hi: 'कल', show: 'kal', en: 'tomorrow' },
  { hi: 'परसों', show: 'parso', en: 'the day after tomorrow' },
];

const PART_NAMES = {
  subah: { hi: 'सुबह', show: 'subah' },
  dopahar: { hi: 'दोपहर', show: 'dopahar' },
  shaam: { hi: 'शाम', show: 'shaam' },
  raat: { hi: 'रात', show: 'raat' },
};

function partOfDay(hour: number) {
  if (hour >= 4 && hour < 12) return PART_NAMES.subah;
  if (hour >= 12 && hour < 17) return PART_NAMES.dopahar;
  if (hour >= 17 && hour < 20) return PART_NAMES.shaam;
  return PART_NAMES.raat;
}

const hour12 = (hour: number) => hour % 12 || 12;

/** "kal subah 8 baje", with the Devanagari and English versions alongside. */
export function describeTime(date: Date, now = new Date()) {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayOffset = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() - startOfToday.getTime()) / 86400000);
  const hour = date.getHours();
  const part = partOfDay(hour);
  const day = DAY_NAMES[dayOffset] ?? {
    hi: `${toHindiWords(date.getDate())} तारीख`,
    show: `${date.getDate()} tareekh`,
    en: `on ${date.getDate()} ${date.toLocaleString('en-IN', { month: 'short' })}`,
  };
  const ampm = hour < 12 ? 'am' : 'pm';
  return {
    hi: `${day.hi} ${part.hi} ${toHindiWords(hour12(hour))} बजे`,
    show: `${day.show} ${part.show} ${hour12(hour)} baje`,
    en: `${hour12(hour)} ${ampm} ${day.en}`,
  };
}

const cityHi = (name: string | null) => (name ? (cityByName(name)?.hi ?? name) : '');

/** How the Latin letters of a number plate are said in Hindi. */
const LETTER_NAMES: Record<string, string> = {
  A: 'ए', B: 'बी', C: 'सी', D: 'डी', E: 'ई', F: 'एफ़', G: 'जी', H: 'एच', I: 'आई', J: 'जे', K: 'के', L: 'एल', M: 'एम',
  N: 'एन', O: 'ओ', P: 'पी', Q: 'क्यू', R: 'आर', S: 'एस', T: 'टी', U: 'यू', V: 'वी', W: 'डब्ल्यू', X: 'एक्स', Y: 'वाई', Z: 'ज़ेड',
};

/** Reads a truck number the way people say it: "MH31-4521" as "एम एच इकतीस, पैंतालीस इक्कीस". */
export function truckNumberHi(number: string): string {
  const [, letters, district, serial] = /^([A-Z]+)(\d+)-(\d+)$/.exec(number) ?? [];
  if (!letters) return number;
  const pairs = serial.match(/\d{1,2}/g) ?? [];
  const spelled = letters.split('').map((l) => LETTER_NAMES[l] ?? l).join(' ');
  return `${spelled} ${toHindiWords(Number(district))}, ${pairs.map((p) => toHindiWords(Number(p))).join(' ')}`;
}

/** Driver side, once the report is understood: "Theek hai, Ramesh ji ko bata raha hoon." */
export function tellingOwner(owner: Owner): Line {
  return {
    speak: `ठीक है, ${owner.nameHi} जी को बता रहा हूँ।`,
    show: `Theek hai, ${owner.name} ji ko bata raha hoon.`,
    en: `Okay, I'm letting ${owner.name} ji know.`,
  };
}

/** Driver side, if the owner said no to looking for a load right now. */
export function ownerSaidNo(owner: Owner): Line {
  return {
    speak: `${owner.nameHi} जी ने अभी लोड के लिए मना किया है। उनसे बात कर लीजिए।`,
    show: `${owner.name} ji ne abhi load ke liye mana kiya hai. Unse baat kar lijiye.`,
    en: `${owner.name} ji has said no to a load for now. Please check with him.`,
  };
}

/** Driver side, if he speaks again while the owner is handling it. */
export function ownerAlreadyTold(owner: Owner): Line {
  return {
    speak: `${owner.nameHi} जी को बता दिया है। लोड मिलते ही बताऊँगा।`,
    show: `${owner.name} ji ko bata diya hai. Load milte hi bataunga.`,
    en: `${owner.name} ji has been told. I'll let you know as soon as there's a load.`,
  };
}

export function offerSearch(truck: Truck): Line {
  return {
    speak: `${truckNumberHi(truck.number)}, ${cityHi(truck.city)} में खाली है। वापस लोड ढूँढूँ?`,
    show: `${truck.number} ${truck.city} mein khali hai. Wapas load dhoondhun?`,
    en: `${truck.number} is empty in ${truck.city}. Shall I find a return load?`,
  };
}

const QUESTIONS: Record<Exclude<RequestField, 'from' | 'tonnes'>, Line> = {
  to: { speak: 'कहाँ का लोड चाहिए?', show: 'Kahan ka load chahiye?', en: 'Where should the load go?' },
  readyBy: { speak: 'लोड कब तक चाहिए?', show: 'Load kab tak chahiye?', en: 'By when do you need the load?' },
  floorPrice: {
    speak: 'कम से कम कितना भाड़ा चाहिए?',
    show: 'Kam se kam kitna bhaada chahiye?',
    en: 'What is the lowest fare you will take?',
  },
};

export function askFor(field: RequestField): Line {
  return QUESTIONS[field as keyof typeof QUESTIONS] ?? QUESTIONS.to;
}

export function readback(request: LoadRequest, now = new Date()): Line {
  const time = request.readyBy ? describeTime(request.readyBy, now) : null;
  const tonnes = request.tonnes ?? 0;
  const floor = request.floorPrice ?? 0;
  return {
    speak: `${cityHi(request.from)} से ${cityHi(request.to)}, ${toHindiWords(tonnes)} टन, ${time?.hi} तक, कम से कम ${toHindiWords(floor)} रुपये। शुरू करूँ?`,
    show: `${request.from} se ${request.to}, ${tonnes} ton, ${time?.show} tak, kam se kam ${formatIndian(floor)}. Shuru karun?`,
    en: `${request.from} to ${request.to}, ${tonnes} tonnes, by ${time?.en}, at least Rs ${formatIndian(floor)}. Shall I start?`,
  };
}

export function chooseCity([a, b]: [string, string]): Line {
  return {
    speak: `${cityHi(a)} या ${cityHi(b)}?`,
    show: `${a} ya ${b}?`,
    en: `${a} or ${b}?`,
  };
}

export function checkConcern(concern: Concern): Line {
  if (concern.kind === 'time_past') {
    const time = describeTime(concern.suggested);
    return {
      speak: `यह टाइम निकल गया है। ${time.hi} तक रखूँ?`,
      show: `Yeh time nikal gaya hai. ${capitalize(time.show)} tak rakhun?`,
      en: `That time has already passed. Make it by ${time.en}?`,
    };
  }
  if (concern.kind === 'tonnes_over') {
    const cap = concern.capacity;
    return {
      speak: `गाड़ी ${toHindiWords(cap)} टन की है। ${toHindiWords(cap)} टन ही रखूँ?`,
      show: `Gaadi ${cap} ton ki hai. ${cap} ton hi rakhun?`,
      en: `The truck carries ${cap} tonnes. Keep it at ${cap}?`,
    };
  }
  return {
    speak: `पक्का ${toHindiWords(concern.said)}? या ${toHindiWords(concern.alternative)}?`,
    show: `Pakka ${formatIndian(concern.said)}? Ya ${formatIndian(concern.alternative)}?`,
    en: `Did you mean Rs ${formatIndian(concern.said)} or Rs ${formatIndian(concern.alternative)}?`,
  };
}

// Offers and booking

const brokerOf = (offer: Offer) => brokerById(offer.brokerId);
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const rupees = (n: number) => `Rs ${formatIndian(n)}`;

/** Why an offer further down the list wasn't first. */
function caveat(offer: Offer) {
  if (offer.flags.includes('late')) {
    return { hi: ' लोडिंग आपके टाइम के बाद है।', show: ' Loading aapke time ke baad hai.', en: ' Loading is after your time.' };
  }
  if (offer.flags.includes('below_floor')) {
    return { hi: ' यह आपके फ़्लोर से कम है।', show: ' Yeh aapke floor se kam hai.', en: ' This is below your floor.' };
  }
  return { hi: '', show: '', en: '' };
}

/** "Sharma Roadlines, 48,500, kal subah 6 baje Okhla se loading. Book karun?" */
export function proposalLine(proposal: Proposal): Line {
  if (proposal.kind === 'single') {
    const [offer] = proposal.offers;
    const broker = brokerOf(offer);
    const time = describeTime(offer.loadingAt);
    const note = caveat(offer);
    return {
      speak: `${broker.nameHi}, ${toHindiWords(offer.price)}, ${time.hi} ${cityHi(offer.pickup)} से लोडिंग।${note.hi} बुक करूँ?`,
      show: `${broker.name}, ${formatIndian(offer.price)}, ${time.show} ${offer.pickup} se loading.${note.show} Book karun?`,
      en: `${broker.name}, ${rupees(offer.price)}, loading at ${offer.pickup}, ${time.en}.${note.en} Shall I book it?`,
    };
  }
  const [a, b] = proposal.offers;
  const total = a.price + b.price;
  const detour = a.detourKm + b.detourKm;
  return {
    speak: `पूरा लोड सही भाव पर नहीं मिला। दो पार्ट लोड हैं: ${cityHi(a.pickup)} से ${toHindiWords(a.tonnes)} टन और ${cityHi(b.pickup)} से ${toHindiWords(b.tonnes)} टन। कुल ${toHindiWords(total)}, ${toHindiWords(detour)} किलोमीटर ज़्यादा। बुक करूँ?`,
    show: `Pura load sahi bhaav pe nahi mila. Do part load hain: ${a.pickup} se ${a.tonnes} ton aur ${b.pickup} se ${b.tonnes} ton. Kul ${formatIndian(total)}, ${detour} km zyada. Book karun?`,
    en: `No full load at a good price. There are two part loads: ${a.tonnes} tonnes from ${a.pickup} and ${b.tonnes} tonnes from ${b.pickup}. ${rupees(total)} in all, ${detour} km extra. Shall I book them?`,
  };
}

export function bookedForOwner(driver: string, driverHi: string): Line {
  return {
    speak: `बुक हो गया। ${driverHi} को बता रहा हूँ।`,
    show: `Book ho gaya. ${driver} ko bata raha hoon.`,
    en: `Booked. I'm telling ${driver}.`,
  };
}

/** What the driver hears: where and when to load, and where it goes. */
export function bookedForDriver(proposal: Proposal, to: string | null): Line {
  const [first, second] = proposal.offers;
  const time = describeTime(first.loadingAt);
  const broker = brokerOf(first);
  if (proposal.kind === 'single' || !second) {
    return {
      speak: `लोड मिल गया। ${time.hi} ${cityHi(first.pickup)} में ${broker.nameHi} पहुँचना है। ${cityHi(to)} का लोड है।`,
      show: `Load mil gaya. ${capitalize(time.show)} ${first.pickup} mein ${broker.name} pahunchna hai. ${to} ka load hai.`,
      en: `Load found. Be at ${broker.name}, ${first.pickup}, ${time.en}. It goes to ${to}.`,
    };
  }
  return {
    speak: `दो पार्ट लोड मिले। ${time.hi} पहले ${cityHi(first.pickup)}, फिर ${cityHi(second.pickup)}। ${cityHi(to)} का लोड है।`,
    show: `Do part load mile. ${capitalize(time.show)} pehle ${first.pickup}, phir ${second.pickup}. ${to} ka load hai.`,
    en: `Two part loads found. First ${first.pickup} ${time.en}, then ${second.pickup}. It goes to ${to}.`,
  };
}

export function floorLowered(floor: number): Line {
  return {
    speak: `ठीक है, फ़्लोर ${toHindiWords(floor)} कर दिया। फिर से पूछ रहा हूँ।`,
    show: `Theek hai, floor ${formatIndian(floor)} kar diya. Phir se pooch raha hoon.`,
    en: `Okay, the floor is now Rs ${formatIndian(floor)}. Asking again.`,
  };
}
