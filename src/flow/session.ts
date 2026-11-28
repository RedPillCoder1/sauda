import { useSyncExternalStore } from 'react';
import { demoTruck } from '../data/seed';
import type { LoadRequest } from '../data/types';
import { requestFor } from '../understand/request';

export type RequestStatus = 'idle' | 'collecting' | 'confirmed' | 'declined';

export interface Session {
  request: LoadRequest;
  requestStatus: RequestStatus;
}

const initial = (): Session => ({ request: requestFor(demoTruck), requestStatus: 'idle' });

let state = initial();
const subscribers = new Set<() => void>();

export const session = {
  get: () => state,
  update(patch: Partial<Session>) {
    state = { ...state, ...patch };
    subscribers.forEach((fn) => fn());
  },
  reset() {
    session.update(initial());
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
