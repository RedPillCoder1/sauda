import { brokers } from '../data/seed';
import type { Broker, PartLoad, Scenario } from '../data/types';

/** What one broker has today. Anything not set comes from the seed data. */
interface BrokerSetup {
  available?: boolean;
  offerRange?: { min: number; max: number };
  partLoads?: PartLoad[];
  /** Won't name a firm rate ("aas paas kar denge"). */
  vague?: boolean;
}

export const scenarioLabels: Record<Scenario, string> = {
  normal: 'Normal market',
  low_market: 'Low market',
  no_offers: 'No offers',
};

const setups: Record<Scenario, Record<string, BrokerSetup>> = {
  normal: {},
  // Full loads pay under the floor, so only two part loads together make the trip worth it.
  low_market: {
    sharma: { offerRange: { min: 39000, max: 41000 } },
    bharat: { offerRange: { min: 40000, max: 40500 } },
    jaimata: { offerRange: { min: 58000, max: 59000 } },
    kapoor: { offerRange: { min: 42000, max: 43000 }, vague: true },
    patil: { offerRange: { min: 41500, max: 41500 } },
  },
  no_offers: Object.fromEntries(brokers.map((b) => [b.id, { available: false }])),
};

export interface BrokerToday extends Broker {
  available: boolean;
  vague: boolean;
}

/** A broker as he is in the chosen scenario. */
export function brokerIn(scenario: Scenario, broker: Broker): BrokerToday {
  const setup = setups[scenario][broker.id] ?? {};
  return {
    ...broker,
    available: setup.available ?? true,
    vague: setup.vague ?? false,
    offerRange: setup.offerRange ?? broker.offerRange,
    partLoads: setup.partLoads ?? broker.partLoads,
  };
}
