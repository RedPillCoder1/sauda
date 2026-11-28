// Shared data shapes for Sauda.
// All people, companies and prices in the demo data are fictional and illustrative.

/** One thing Sauda says, stored three ways. */
export interface Line {
  /** Devanagari text that the Hindi voice reads aloud. */
  speak: string;
  /** Roman Hinglish shown on screen. */
  show: string;
  /** English subtitle for judges. */
  en: string;
}

export type TruckStatus = 'on_trip' | 'empty' | 'searching' | 'booked';

export interface Truck {
  number: string;
  driver: string;
  /** The driver's name in Devanagari, for the Hindi voice. */
  driverHi: string;
  capacityTonnes: number;
  city: string;
  status: TruckStatus;
}

export interface Owner {
  name: string;
  /** The name in Devanagari, for the Hindi voice. */
  nameHi: string;
  trucks: Truck[];
}

/** What the owner wants. Null means "not said yet". */
export interface LoadRequest {
  from: string | null;
  to: string | null;
  tonnes: number | null;
  readyBy: Date | null;
  floorPrice: number | null;
}

export type BrokerStyle =
  | 'quick' // gives a fair offer fast
  | 'hard_bargainer' // starts low, moves on a counter
  | 'part_loads_only' // only has smaller loads
  | 'asks_advance'; // wants money upfront: always red-flagged

export interface PartLoad {
  pickup: string;
  tonnes: number;
  price: number;
  /** Extra kilometres this pickup adds to the trip. */
  detourKm: number;
}

/** Who is on the other end: a load broker, or another fleet owner with an overflow load. */
export type PartyKind = 'broker' | 'owner';

/**
 * How Sauda reaches them. On the Sauda network the request goes to their app and is answered
 * in seconds at no cost; everyone else still gets a phone call, so it works from day one.
 */
export type Channel = 'app' | 'phone';

export interface Broker {
  id: string;
  name: string;
  kind: PartyKind;
  channel: Channel;
  /** The name in Devanagari, for the Hindi voice. */
  nameHi: string;
  city: string;
  language: 'hi' | 'mr';
  trusted: boolean;
  style: BrokerStyle;
  /** Hidden from the owner and never revealed by Sauda. */
  offerRange: { min: number; max: number };
  pickup: string;
  /** Loading hour (24-hour clock) on the day the owner wants the load. */
  loadingHour: number;
  partLoads: PartLoad[];
}

export type OfferFlag =
  | 'too_high' // more than 25 percent above the route average: red flag
  | 'advance' // asks for money upfront: red flag
  | 'late' // loads after the owner's ready-by time
  | 'below_floor' // under the owner's lowest fare
  | 'unclear'; // the broker wouldn't name a firm rate: the owner must check, and it stays unranked

export interface Offer {
  brokerId: string;
  kind: 'full' | 'part';
  pickup: string;
  tonnes: number;
  price: number;
  loadingAt: Date;
  detourKm: number;
  flags: OfferFlag[];
  /** Every price this broker named, in order, so counter-offers are visible. */
  priceHistory: number[];
}

export type Scenario = 'normal' | 'low_market' | 'no_offers';
