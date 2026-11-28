// Demo-mode broker calls. Each call is scripted from the broker's personality and hidden price
// range, so every run is repeatable, while Sauda's side follows the real bargaining rules.
import type { Line, LoadRequest, Offer } from '../data/types';
import { describeTime } from '../flow/phrases';
import { cityByName } from '../understand/cities';
import { formatIndian, toHindiWords } from '../understand/numbers';
import { counterTarget, flagsFor, MAX_COUNTERS, roundTo500 } from './negotiate';
import type { BrokerToday } from './scenarios';

export interface CallLine {
  who: 'sauda' | 'broker';
  line: Line;
  /** The price the broker names in this line, so the card can show it while the call goes on. */
  price?: number;
}

export interface CallScript {
  brokerId: string;
  lines: CallLine[];
  offer: Offer | null;
  /** How many times Sauda pushed the price up on this call. */
  counters: number;
}

export interface CallContext {
  request: LoadRequest;
  owner: { name: string; nameHi: string };
  routeAverage: number | null;
  /** The best clean full-load price heard so far, across all calls. */
  bestSoFar: number | null;
}

const ADVANCE = 5000;

const hi = (city: string | null) => (city ? (cityByName(city)?.hi ?? city) : '');
const rs = (n: number) => formatIndian(n);
const words = (n: number) => toHindiWords(n);

/** The price a broker opens with, or null if he has no full load. */
export function openingPrice(broker: BrokerToday): number | null {
  if (!broker.available || broker.style === 'part_loads_only') return null;
  if (broker.style === 'asks_advance') return roundTo500((broker.offerRange.min + broker.offerRange.max) / 2);
  return broker.offerRange.min;
}

function loadingDate(request: LoadRequest, hour: number): Date {
  const base = request.readyBy ?? new Date(Date.now() + 86400000);
  return new Date(base.getFullYear(), base.getMonth(), base.getDate(), hour);
}

function intro({ request, owner }: CallContext): Line {
  const time = request.readyBy ? describeTime(request.readyBy) : { hi: 'जल्दी', show: 'jaldi', en: 'soon' };
  return {
    speak: `नमस्ते, मैं सौदा हूँ, ${owner.nameHi} जी की तरफ़ से AI असिस्टेंट। ${hi(request.from)} से ${hi(request.to)} का लोड है? ${words(request.tonnes ?? 0)} टन, ${time.hi} तक।`,
    show: `Namaste, main Sauda hoon, ${owner.name} ji ki taraf se AI assistant. ${request.from} se ${request.to} ka load hai? ${request.tonnes} ton, ${time.show} tak.`,
    en: `Hello, I'm Sauda, an AI assistant calling for ${owner.name} ji. Any load from ${request.from} to ${request.to}? ${request.tonnes} tonnes, by ${time.en}.`,
  };
}

const say = (line: Line): CallLine => ({ who: 'sauda', line });
const hear = (line: Line, price?: number): CallLine => ({ who: 'broker', line, price });

const thanks: Line = { speak: 'ठीक है, धन्यवाद।', show: 'Theek hai, dhanyavaad.', en: 'Okay, thank you.' };
const willConfirm = (owner: string, ownerHi: string): Line => ({
  speak: `ठीक है, ${ownerHi} जी से बात करके बताता हूँ।`,
  show: `Theek hai, ${owner} ji se baat karke batata hoon.`,
  en: `Okay, I'll check with ${owner} ji and get back to you.`,
});

export function buildCall(broker: BrokerToday, ctx: CallContext): CallScript {
  const { request, routeAverage } = ctx;
  const lines: CallLine[] = [say(intro(ctx))];
  const loadingAt = loadingDate(request, broker.loadingHour);
  const time = describeTime(loadingAt);
  const close = willConfirm(ctx.owner.name, ctx.owner.nameHi);

  if (!broker.available) {
    lines.push(
      hear({
        speak: `अभी ${hi(request.to)} का कोई लोड नहीं है।`,
        show: `Abhi ${request.to} ka koi load nahi hai.`,
        en: `No load to ${request.to} right now.`,
      }),
      say(thanks),
    );
    return { brokerId: broker.id, lines, offer: null, counters: 0 };
  }

  if (broker.vague) {
    // Sauda asks once for a firm rate; if there still isn't one, the owner has to check it himself.
    lines.push(
      hear({ speak: 'रेट की बात बाद में कर लेंगे, पहले गाड़ी भेजो।', show: 'Rate ki baat baad mein kar lenge, pehle gaadi bhejo.', en: "We'll talk about the rate later, send the truck first." }),
      say({ speak: 'रेट पक्का किए बिना गाड़ी नहीं भेज सकते। कितना देंगे?', show: 'Rate pakka kiye bina gaadi nahi bhej sakte. Kitna denge?', en: "We can't send the truck without a fixed rate. How much will you pay?" }),
      hear({ speak: 'अरे, आस पास कर देंगे। आप आओ तो।', show: 'Arre, aas paas kar denge. Aap aao toh.', en: "We'll sort it out around there. Just come." }),
      say(close),
    );
    const offer: Offer = { brokerId: broker.id, kind: 'full', pickup: broker.pickup, tonnes: request.tonnes ?? 0, price: 0, loadingAt, detourKm: 0, flags: ['unclear'], priceHistory: [] };
    return { brokerId: broker.id, lines, offer, counters: 0 };
  }

  if (broker.style === 'part_loads_only') {
    const part = broker.partLoads[0];
    lines.push(
      hear({
        speak: `पूरा लोड नहीं है। ${hi(part.pickup)} से ${words(part.tonnes)} टन का पार्ट लोड है, ${words(part.price)}।`,
        show: `Pura load nahi hai. ${part.pickup} se ${part.tonnes} ton ka part load hai, ${rs(part.price)}.`,
        en: `No full load. There's a ${part.tonnes}-tonne part load from ${part.pickup}, Rs ${rs(part.price)}.`,
      }, part.price),
      say({ speak: 'ठीक है, नोट कर लिया।', show: 'Theek hai, note kar liya.', en: 'Okay, noted.' }),
    );
    const flags = flagsFor({ kind: 'part', price: part.price, asksAdvance: false, loadingAt, readyBy: request.readyBy, floor: request.floorPrice, routeAverage });
    const offer: Offer = { brokerId: broker.id, kind: 'part', pickup: part.pickup, tonnes: part.tonnes, price: part.price, loadingAt, detourKm: part.detourKm, flags, priceHistory: [part.price] };
    return { brokerId: broker.id, lines, offer, counters: 0 };
  }

  const opening = openingPrice(broker) ?? 0;
  const history = [opening];
  const makeOffer = (price: number): Offer => ({
    brokerId: broker.id,
    kind: 'full',
    pickup: broker.pickup,
    tonnes: request.tonnes ?? 0,
    price,
    loadingAt,
    detourKm: 0,
    flags: flagsFor({ kind: 'full', price, asksAdvance: broker.style === 'asks_advance', loadingAt, readyBy: request.readyBy, floor: request.floorPrice, routeAverage }),
    priceHistory: history,
  });

  if (broker.style === 'asks_advance') {
    lines.push(
      hear({
        speak: `लोड है, ${words(opening)} मिलेगा। पर ${words(ADVANCE)} एडवांस भेजना पड़ेगा।`,
        show: `Load hai, ${rs(opening)} milega. Par ${rs(ADVANCE)} advance bhejna padega.`,
        en: `There's a load at Rs ${rs(opening)}. But you'll have to send Rs ${rs(ADVANCE)} in advance.`,
      }, opening),
      say({ speak: 'हम एडवांस नहीं देते। पैसा लोडिंग के बाद ही।', show: 'Hum advance nahi dete. Paisa loading ke baad hi.', en: "We don't pay advances. Payment only after loading." }),
      hear({ speak: 'तो बिना एडवांस नहीं होगा।', show: 'Toh bina advance nahi hoga.', en: 'Then no deal without an advance.' }),
      say(thanks),
    );
    return { brokerId: broker.id, lines, offer: makeOffer(opening), counters: 0 };
  }

  lines.push(
    hear(
      broker.kind === 'owner'
        ? {
            // Another owner passing on work from his own contract, not a broker's load.
            speak: `हाँ, मेरे कॉन्ट्रैक्ट का एक एक्स्ट्रा लोड है, ${hi(broker.pickup)} से। ${words(opening)} दूँगा, ${time.hi} लोडिंग।`,
            show: `Haan, mere contract ka ek extra load hai, ${broker.pickup} se. ${rs(opening)} dunga, ${time.show} loading.`,
            en: `Yes, I have an extra load from my own contract, from ${broker.pickup}. I'll pay Rs ${rs(opening)}, loading at ${time.en}.`,
          }
        : {
            speak: `हाँ, ${hi(broker.pickup)} से लोड है। ${words(opening)} दूँगा, ${time.hi} लोडिंग।`,
            show: `Haan, ${broker.pickup} se load hai. ${rs(opening)} dunga, ${time.show} loading.`,
            en: `Yes, there's a load from ${broker.pickup}. I'll pay Rs ${rs(opening)}, loading at ${time.en}.`,
          },
      opening,
    ),
  );

  const target = counterTarget(Math.max(ctx.bestSoFar ?? opening, opening));
  const { max } = broker.offerRange;
  let price = opening;
  let counters = 0;

  if (target > opening) {
    for (let round = 1; round <= MAX_COUNTERS; round++) {
      counters++;
      lines.push(
        say(
          round === 1
            ? { speak: `${words(price)} में नहीं होगा। ${words(target)} कर दीजिए?`, show: `${rs(price)} mein nahi hoga. ${rs(target)} kar dijiye?`, en: `Rs ${rs(price)} won't work. Can you do Rs ${rs(target)}?` }
            : { speak: `${words(target)} पर पक्का करते हैं। गाड़ी समय पर पहुँचेगी।`, show: `${rs(target)} pe pakka karte hain. Gaadi time pe pahunchegi.`, en: `Let's settle at Rs ${rs(target)}. The truck will be on time.` },
        ),
      );
      const lastRound = round === MAX_COUNTERS || broker.style === 'quick';
      if (target <= max && (lastRound || broker.style !== 'hard_bargainer')) {
        price = target;
        history.push(price);
        lines.push(hear({ speak: `ठीक है, ${words(price)}। पक्का।`, show: `Theek hai, ${rs(price)}. Pakka.`, en: `Okay, Rs ${rs(price)}. Done.` }, price));
        break;
      }
      const step = lastRound ? max : roundTo500((price + Math.min(target, max)) / 2);
      if (step > price) {
        price = step;
        history.push(price);
      }
      lines.push(
        hear(
          lastRound
            ? { speak: `${words(price)} फ़ाइनल है, इससे ज़्यादा नहीं।`, show: `${rs(price)} final hai, isse zyada nahi.`, en: `Rs ${rs(price)} is final, no more.` }
            : { speak: `${words(price)} लास्ट। इससे ऊपर मुश्किल है।`, show: `${rs(price)} last. Isse upar mushkil hai.`, en: `Rs ${rs(price)}, last. Hard to go higher.` },
          price,
        ),
      );
      if (lastRound) break;
    }
  }

  lines.push(say(close));
  return { brokerId: broker.id, lines, offer: makeOffer(price), counters };
}
