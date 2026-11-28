// Sauda network first, phone as the fallback. Requests to parties on the network go through the
// app: answered in seconds, no telephony cost. Phone calls go only to those not on Sauda yet, and
// only when the network has nothing that meets the owner's floor.
import type { Broker, Channel } from '../data/types';

/** A voice AI phone call costs about Rs 3.5 to 5.5 a minute (published Sarvam and Bolna rates). */
export const PHONE_RATE_PER_MINUTE = 4.5;
/** Ringing, the greeting and pauses add to every call; each spoken line takes a few seconds more. */
const CALL_SETUP_SECONDS = 15;
const SECONDS_PER_LINE = 7;

/** In-app replies come quickly; phone lines arrive at speaking pace. */
export const LINE_INTERVAL_MS: Record<Channel, number> = { app: 1200, phone: 2000 };
export const CONNECT_MS: Record<Channel, number> = { app: 600, phone: 1200 };

/** Wave 1 is everyone on the network; wave 2 is the phone fallback. */
export function planWaves(parties: Broker[]): [Broker[], Broker[]] {
  return [parties.filter((p) => p.channel === 'app'), parties.filter((p) => p.channel === 'phone')];
}

/** Rough cost of one call in rupees: nothing in the app, per-minute on the phone. */
export function callCost(channel: Channel, lineCount: number): number {
  if (channel === 'app') return 0;
  const minutes = (CALL_SETUP_SECONDS + lineCount * SECONDS_PER_LINE) / 60;
  return Math.ceil(minutes * PHONE_RATE_PER_MINUTE);
}
