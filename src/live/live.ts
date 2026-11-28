// Live mode: the browser side. The key never reaches the browser; these calls go to Sauda's own
// server, which adds it. Every call has a short timeout, and any failure just means demo behaviour.
import { useSyncExternalStore } from 'react';

export interface LiveState {
  /** null while checking, false when the server has no key or isn't there (static hosting). */
  available: boolean | null;
  on: boolean;
}

const CLIENT_TIMEOUT_MS = 6000;

let state: LiveState = { available: null, on: false };
const subscribers = new Set<() => void>();

function update(patch: Partial<LiveState>) {
  state = { ...state, ...patch };
  subscribers.forEach((fn) => fn());
}

export const live = {
  get: () => state,
  isOn: () => state.on && state.available === true,
  setOn(on: boolean) {
    update({ on: on && state.available === true });
  },
  subscribe(fn: () => void) {
    subscribers.add(fn);
    return () => {
      subscribers.delete(fn);
    };
  },
};

export function useLive() {
  return useSyncExternalStore(live.subscribe, live.get);
}

/** Asks the server once whether live mode can run. */
export async function checkLive(): Promise<void> {
  // The hosted demo is a static site with no server and no key, so there is nothing to ask.
  if (import.meta.env.VITE_STATIC_DEMO === '1') {
    update({ available: false });
    return;
  }
  try {
    const response = await fetch('/api/live', { signal: AbortSignal.timeout(3000) });
    const body = response.ok ? await response.json() : null;
    update({ available: body?.available === true });
  } catch {
    update({ available: false });
  }
}

async function post<T>(path: string, body: unknown): Promise<T | null> {
  if (!live.isOn()) return null;
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
    });
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

/** The owner's words rewritten into the simple Hinglish the rule parser reads, or null. */
export async function rewriteForRules(text: string): Promise<string | null> {
  const result = await post<{ line: string }>('/api/live/rewrite', { text });
  return result?.line.trim() || null;
}

export interface BrokerLineRequest {
  id: string;
  style: string;
  show: string;
  en: string;
}

export interface BrokerLineRewrite {
  id: string;
  speak: string;
  show: string;
  en: string;
}

/** Varied wording for scripted broker lines. Only lines that kept every number come back. */
export async function varyBrokerLines(lines: BrokerLineRequest[]): Promise<BrokerLineRewrite[]> {
  if (lines.length === 0) return [];
  const result = await post<{ lines: BrokerLineRewrite[] }>('/api/live/broker-lines', { lines });
  return result?.lines ?? [];
}
