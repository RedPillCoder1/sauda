import { useSyncExternalStore } from 'react';
import { owner } from '../data/seed';
import type { CallLine } from '../brokers/script';
import type { Channel, LoadRequest, Offer, Scenario, Truck } from '../data/types';
import { requestFor } from '../understand/request';
import type { Choices } from './choices';
import { canMove, type Stage } from './machine';

export type CallStatus = 'ringing' | 'talking' | 'done';

/** One broker call as the owner's call board shows it. */
export interface CallView {
  brokerId: string;
  wave: 1 | 2;
  /** In the app (Sauda network) or a phone call. */
  channel: Channel;
  /** Estimated cost in rupees once the call ends: 0 in the app. */
  cost: number;
  status: CallStatus;
  /** Lines revealed so far. */
  lines: CallLine[];
  offer: Offer | null;
  confirmed: boolean;
}

/** What Sauda is putting to the owner: one full load, or two part loads together. */
export type Proposal = { kind: 'single'; offers: [Offer] } | { kind: 'combo'; offers: [Offer, Offer] };

export interface Session {
  stage: Stage;
  scenario: Scenario;
  calls: CallView[];
  proposal: Proposal | null;
  /** Every offer worth putting to the owner, best first; `proposal` is the one being asked about. */
  proposals: Proposal[];
  /** Tap options for a field that failed twice by voice. */
  choices: Choices | null;
  /** When Sauda will call the brokers again, after "baad mein try karo". */
  retryAt: Date | null;
  /** The owner's trucks, with live status. The first one is the truck the demo follows. */
  fleet: Truck[];
  request: LoadRequest;
}

const initial = (): Session => {
  const fleet = owner.trucks.map((truck) => ({ ...truck }));
  return {
    stage: 'idle',
    scenario: 'normal',
    calls: [],
    proposal: null,
    proposals: [],
    choices: null,
    retryAt: null,
    fleet,
    request: requestFor(fleet[0]),
  };
};

let state = initial();
const subscribers = new Set<() => void>();

export const session = {
  get: () => state,
  truck: () => state.fleet[0],
  update(patch: Partial<Session>) {
    state = { ...state, ...patch };
    subscribers.forEach((fn) => fn());
  },
  /** Moves the story on. Returns false, and changes nothing, if the move isn't allowed. */
  moveTo(stage: Stage): boolean {
    if (state.stage === stage) return true;
    if (!canMove(state.stage, stage)) return false;
    session.update({ stage });
    return true;
  },
  updateTruck(patch: Partial<Truck>) {
    const [first, ...rest] = state.fleet;
    session.update({ fleet: [{ ...first, ...patch }, ...rest] });
  },
  /** Starts the story again, keeping the chosen market scenario. */
  reset() {
    state = { ...initial(), scenario: state.scenario };
    subscribers.forEach((fn) => fn());
  },
  subscribe(fn: () => void) {
    subscribers.add(fn);
    return () => {
      subscribers.delete(fn);
    };
  },
};

export function useSession() {
  return useSyncExternalStore(session.subscribe, session.get);
}
