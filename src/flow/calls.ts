// Runs the broker calls in demo mode: wave 1 is three trusted brokers in parallel; wave 2 calls the
// rest only if nothing meets the floor after wave 1, or after 60 seconds. Lines appear every 2 seconds.
import { isBookable, isRedFlagged } from '../brokers/negotiate';
import { brokerIn } from '../brokers/scenarios';
import { buildCall, openingPrice, type CallScript } from '../brokers/script';
import { brokers, owner, routeAverage } from '../data/seed';
import type { Broker, LoadRequest, Offer } from '../data/types';
import { session, type CallView } from './session';

const LINE_EVERY_MS = 2000;
const RING_MS = 1200;
const WAVE_TWO_AFTER_MS = 60000;
const WAVE_ONE_SIZE = 3;

/** Each run gets a number; a reset bumps it, and an older run stops at its next step. */
let currentRun = 0;
const sleepers = new Set<() => void>();

/** A pause that a reset can cut short. */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const wake = () => {
      clearTimeout(timer);
      sleepers.delete(wake);
      resolve();
    };
    const timer = setTimeout(wake, ms);
    sleepers.add(wake);
  });
}

export function cancelCalls() {
  currentRun++;
  [...sleepers].forEach((wake) => wake());
}

function patchCall(brokerId: string, patch: Partial<CallView>) {
  session.update({ calls: session.get().calls.map((c) => (c.brokerId === brokerId ? { ...c, ...patch } : c)) });
}

/** The best clean full-load price among the given offers or openings. */
function bestClean(offers: (Offer | null)[]): number | null {
  const prices = offers
    .filter((o): o is Offer => !!o && o.kind === 'full' && !isRedFlagged(o) && !o.flags.includes('unclear'))
    .map((o) => o.price);
  return prices.length ? Math.max(...prices) : null;
}

async function runWave(wave: 1 | 2, group: Broker[], request: LoadRequest, earlier: Offer[], run: number): Promise<Offer[]> {
  if (run !== currentRun) return [];
  const scenario = session.get().scenario;
  const today = group.map((b) => brokerIn(scenario, b));
  const average = routeAverage(request.from, request.to);

  // Every broker in a wave names a price before Sauda counters, so "best so far" includes them all.
  const openings = today.map((b) => {
    const price = b.vague ? null : openingPrice(b);
    if (price === null) return null;
    const tooHigh = average !== null && price > average * 1.25;
    return b.style === 'asks_advance' || tooHigh ? null : price;
  });
  const fromOpenings = openings.filter((p): p is number => p !== null);
  const bestSoFar = Math.max(bestClean(earlier) ?? 0, ...fromOpenings, 0) || null;
  const scripts: CallScript[] = today.map((b) => buildCall(b, { request, owner, routeAverage: average, bestSoFar }));

  session.update({
    calls: [
      ...session.get().calls,
      ...scripts.map((s): CallView => ({ brokerId: s.brokerId, wave, status: 'ringing', lines: [], offer: null, confirmed: false })),
    ],
  });
  await sleep(RING_MS);

  const longest = Math.max(...scripts.map((s) => s.lines.length));
  for (let step = 0; step < longest; step++) {
    if (run !== currentRun) return [];
    for (const script of scripts) {
      if (step < script.lines.length) {
        patchCall(script.brokerId, { status: 'talking', lines: script.lines.slice(0, step + 1) });
      }
      if (step === script.lines.length - 1) patchCall(script.brokerId, { status: 'done', offer: script.offer });
    }
    await sleep(LINE_EVERY_MS);
  }
  return scripts.map((s) => s.offer).filter((o): o is Offer => o !== null);
}

/** Calls the brokers and returns every offer heard. */
export async function runCalls(request: LoadRequest): Promise<Offer[]> {
  const run = ++currentRun;
  session.update({ calls: [] });
  const trusted = brokers.filter((b) => b.trusted);
  const waveOne = trusted.slice(0, WAVE_ONE_SIZE);
  const waveTwo = brokers.filter((b) => !waveOne.includes(b));

  let waveOneDone = false;
  const first = runWave(1, waveOne, request, [], run).then((offers) => {
    waveOneDone = true;
    return offers;
  });
  const winner = await Promise.race([first, sleep(WAVE_TWO_AFTER_MS).then(() => null)]);
  if (run !== currentRun) return [];

  let offers: Offer[];
  if (winner && winner.some(isBookable)) {
    offers = winner;
  } else {
    const second = runWave(2, waveTwo, request, winner ?? [], run);
    const [a, b] = await Promise.all([waveOneDone ? Promise.resolve(winner ?? []) : first, second]);
    offers = [...a, ...b];
  }
  return run === currentRun ? offers : [];
}
