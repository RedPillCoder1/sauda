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

export interface Broker {
  id: string;
  name: string;
  city: string;
  language: 'hi' | 'mr';
  trusted: boolean;
  style: BrokerStyle;
  /** Hidden from the owner and never revealed by Sauda. */
  offerRange: { min: number; max: number };
  pickup: string;
  loadingTime: string;
  partLoads: PartLoad[];
}

export type OfferFlag = 'none' | 'red_too_high' | 'red_advance' | 'late' | 'unclear';

export interface Offer {
  brokerId: string;
  pickup: string;
  tonnes: number;
  price: number;
  loadingTime: string;
  flag: OfferFlag;
}

export type Scenario = 'normal' | 'low_market' | 'no_offers';
