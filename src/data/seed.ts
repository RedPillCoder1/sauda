// Demo data. Every name, company and price here is fictional and illustrative.
import type { Broker, Owner } from './types';

export const owner: Owner = {
  name: 'Ramesh',
  nameHi: 'रमेश',
  trucks: [
    { number: 'MH31-4521', driver: 'Suresh', driverHi: 'सुरेश', capacityTonnes: 20, city: 'Delhi', status: 'on_trip' },
    { number: 'MH31-7790', driver: 'Imran', driverHi: 'इमरान', capacityTonnes: 20, city: 'Pune', status: 'on_trip' },
    { number: 'MH40-2216', driver: 'Balwinder', driverHi: 'बलविंदर', capacityTonnes: 20, city: 'Nagpur', status: 'on_trip' },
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
    kind: 'broker',
    channel: 'app',
    name: 'Sharma Roadlines',
    nameHi: 'शर्मा रोडलाइंस',
    city: 'Okhla',
    language: 'hi',
    trusted: true,
    style: 'hard_bargainer',
    offerRange: { min: 44000, max: 48500 },
    pickup: 'Okhla',
    loadingHour: 6,
    partLoads: [],
  },
  {
    id: 'bharat',
    kind: 'broker',
    channel: 'app',
    name: 'Bharat Cargo Movers',
    nameHi: 'भारत कार्गो मूवर्स',
    city: 'Gurugram',
    language: 'hi',
    trusted: true,
    style: 'quick',
    offerRange: { min: 46000, max: 46500 },
    pickup: 'Gurugram',
    loadingHour: 9,
    partLoads: [],
  },
  {
    id: 'jaimata',
    kind: 'broker',
    channel: 'app',
    name: 'Jai Mata Transport',
    nameHi: 'जय माता ट्रांसपोर्ट',
    city: 'Ghaziabad',
    language: 'hi',
    trusted: true,
    style: 'asks_advance',
    offerRange: { min: 61000, max: 62000 },
    pickup: 'Ghaziabad',
    loadingHour: 7,
    partLoads: [],
  },
  {
    id: 'singh',
    kind: 'broker',
    channel: 'phone',
    name: 'Singh Logistics',
    nameHi: 'सिंह लॉजिस्टिक्स',
    city: 'Faridabad',
    language: 'hi',
    trusted: true,
    style: 'part_loads_only',
    offerRange: { min: 0, max: 0 },
    pickup: 'Faridabad',
    loadingHour: 6,
    partLoads: [{ pickup: 'Faridabad', tonnes: 10, price: 26000, detourKm: 25 }],
  },
  {
    id: 'noida',
    kind: 'broker',
    channel: 'phone',
    name: 'Noida Goods Carriers',
    nameHi: 'नोएडा गुड्स कैरियर्स',
    city: 'Noida',
    language: 'hi',
    trusted: false,
    style: 'part_loads_only',
    offerRange: { min: 0, max: 0 },
    pickup: 'Noida',
    loadingHour: 7,
    partLoads: [{ pickup: 'Noida', tonnes: 10, price: 26000, detourKm: 30 }],
  },
  {
    id: 'kapoor',
    kind: 'broker',
    channel: 'phone',
    name: 'Kapoor Freight',
    nameHi: 'कपूर फ्रेट',
    city: 'Sonipat',
    language: 'hi',
    trusted: false,
    style: 'quick',
    offerRange: { min: 43000, max: 44000 },
    pickup: 'Sonipat',
    loadingHour: 14,
    partLoads: [],
  },
  {
    // Another fleet owner on the network, passing on an overflow load from his own contract.
    id: 'patil',
    kind: 'owner',
    channel: 'app',
    name: 'Patil Transport',
    nameHi: 'पाटिल ट्रांसपोर्ट',
    city: 'Narela',
    language: 'hi',
    trusted: true,
    style: 'quick',
    offerRange: { min: 47000, max: 47000 },
    pickup: 'Narela',
    loadingHour: 7,
    partLoads: [],
  },
];

export function brokerById(id: string): Broker {
  const broker = brokers.find((b) => b.id === id);
  if (!broker) throw new Error(`Unknown broker ${id}`);
  return broker;
}
