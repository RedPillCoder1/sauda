// Demo data. Every name, company and price here is fictional and illustrative.
import type { Broker, Owner } from './types';

export const owner: Owner = {
  name: 'Ramesh',
  nameHi: 'रमेश',
  trucks: [
    { number: 'MH31-4521', driver: 'Suresh', capacityTonnes: 20, city: 'Delhi', status: 'on_trip' },
    { number: 'MH31-7790', driver: 'Imran', capacityTonnes: 20, city: 'Pune', status: 'on_trip' },
    { number: 'MH40-2216', driver: 'Balwinder', capacityTonnes: 20, city: 'Nagpur', status: 'on_trip' },
  ],
};

/** The truck the demo story follows. */
export const demoTruck = owner.trucks[0];

/** Average full-truck fare for a 20-tonne load, in rupees. Key: "From>To". */
export const routeAverages: Record<string, number> = {
  'Delhi>Nagpur': 46000,
};

export function routeAverage(from: string | null, to: string | null): number | null {
  if (!from || !to) return null;
  return routeAverages[`${from}>${to}`] ?? null;
}

export const brokers: Broker[] = [
  {
    id: 'sharma',
    name: 'Sharma Roadlines',
    city: 'Okhla',
    language: 'hi',
    trusted: true,
    style: 'hard_bargainer',
    offerRange: { min: 44000, max: 48500 },
    pickup: 'Okhla',
    loadingTime: 'subah 6 baje',
    partLoads: [],
  },
  {
    id: 'bharat',
    name: 'Bharat Cargo Movers',
    city: 'Gurugram',
    language: 'hi',
    trusted: true,
    style: 'quick',
    offerRange: { min: 46000, max: 46500 },
    pickup: 'Gurugram',
    loadingTime: 'subah 9 baje',
    partLoads: [],
  },
  {
    id: 'jaimata',
    name: 'Jai Mata Transport',
    city: 'Ghaziabad',
    language: 'hi',
    trusted: true,
    style: 'asks_advance',
    offerRange: { min: 61000, max: 62000 },
    pickup: 'Ghaziabad',
    loadingTime: 'subah 7 baje',
    partLoads: [],
  },
  {
    id: 'singh',
    name: 'Singh Logistics',
    city: 'Faridabad',
    language: 'hi',
    trusted: true,
    style: 'part_loads_only',
    offerRange: { min: 0, max: 0 },
    pickup: 'Faridabad',
    loadingTime: 'subah 10 baje',
    partLoads: [{ pickup: 'Faridabad', tonnes: 10, price: 26000, detourKm: 25 }],
  },
  {
    id: 'noida',
    name: 'Noida Goods Carriers',
    city: 'Noida',
    language: 'hi',
    trusted: false,
    style: 'part_loads_only',
    offerRange: { min: 0, max: 0 },
    pickup: 'Noida',
    loadingTime: 'subah 8 baje',
    partLoads: [{ pickup: 'Noida', tonnes: 10, price: 26000, detourKm: 30 }],
  },
  {
    id: 'kapoor',
    name: 'Kapoor Freight',
    city: 'Sonipat',
    language: 'hi',
    trusted: false,
    style: 'quick',
    offerRange: { min: 43000, max: 44000 },
    pickup: 'Sonipat',
    loadingTime: 'dopahar 2 baje',
    partLoads: [],
  },
];
