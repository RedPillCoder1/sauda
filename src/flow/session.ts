import { useSyncExternalStore } from 'react';
import { owner } from '../data/seed';
import type { LoadRequest, Truck } from '../data/types';
import { requestFor } from '../understand/request';
import { canMove, type Stage } from './machine';

export interface Session {
  stage: Stage;
  /** The owner's trucks, with live status. The first one is the truck the demo follows. */
  fleet: Truck[];
  request: LoadRequest;
}

const initial = (): Session => {
  const fleet = owner.trucks.map((truck) => ({ ...truck }));
  return { stage: 'idle', fleet, request: requestFor(fleet[0]) };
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
  reset() {
    state = initial();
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
