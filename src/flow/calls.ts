// Runs the requests in demo mode. Wave 1 goes in parallel to everyone on the Sauda network, in the app.
// Wave 2 phones the brokers who aren't on Sauda, only if nothing meets the floor after wave 1, or after
// 60 seconds. App replies appear every 1.2 seconds, phone lines every 2.
import { callCost, CONNECT_MS, LINE_INTERVAL_MS, planWaves } from '../brokers/channels';
import { isBookable, isRedFlagged } from '../brokers/negotiate';
import { brokerIn } from '../brokers/scenarios';
import { buildCall, openingPrice, type CallLine, type CallScript } from '../brokers/script';
import { brokers, owner, routeAverage } from '../data/seed';
import type { Broker, Channel, Line, LoadRequest, Offer } from '../data/types';
import { live, varyBrokerLines } from '../live/live';
import { session, type CallView } from './session';

const WAVE_TWO_AFTER_MS = 60000;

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

/** True if both texts name the same numbers, so reworded broker lines can never change a price. */
function sameNumbers(a: string, b: string): boolean {
  const numbers = (text: string) => (text.match(/\d[\d,]*/g) ?? []).map((n) => n.replace(/,/g, '')).sort().join(' ');
  return numbers(a) === numbers(b);
}

/** The best clean full-load price among the given offers or openings. */
function bestClean(offers: (Offer | null)[]): number | null {
  const prices = offers
    .filter((o): o is Offer => !!o && o.kind === 'full' && !isRedFlagged(o) && !o.flags.includes('unclear'))
    .map((o) => o.price);
  return prices.length ? Math.max(...prices) : null;
}

async function runWave(wave: 1 | 2, group: Broker[], request: LoadRequest, earlier: Offer[], run: number): Promise<Offer[]> {
  if (run !== currentRun || group.length === 0) return [];
  const channel: Channel = wave === 1 ? 'app' : 'phone';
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

  // Live mode: ask for varied wording of the brokers' lines while the phones ring. Whatever arrives
  // in time replaces the scripted wording; prices, flags and Sauda's own lines never change.
  const reworded = new Map<string, Line>();
  if (live.isOn()) {
    const asks = scripts.flatMap((script, s) =>
      script.lines.flatMap((l, i) =>
        l.who === 'broker'
          ? [{ id: `${script.brokerId}:${i}`, style: today[s].vague ? 'vague' : today[s].style, show: l.line.show, en: l.line.en }]
          : [],
      ),
    );
    void varyBrokerLines(asks).then((lines) => {
      for (const l of lines) {
        const [brokerId, index] = l.id.split(':');
        const original = scripts.find((s) => s.brokerId === brokerId)?.lines[Number(index)];
        if (original && sameNumbers(original.line.show, l.show)) reworded.set(l.id, { speak: l.speak, show: l.show, en: l.en });
      }
    });
  }
  const linesUpTo = (script: CallScript, step: number): CallLine[] =>
    script.lines.slice(0, step + 1).map((l, i) => {
      const better = reworded.get(`${script.brokerId}:${i}`);
      return better ? { ...l, line: better } : l;
    });

  session.update({
    calls: [
      ...session.get().calls,
      ...scripts.map(
        (s): CallView => ({ brokerId: s.brokerId, wave, channel, cost: 0, status: 'ringing', lines: [], offer: null, confirmed: false }),
      ),
    ],
  });
  await sleep(CONNECT_MS[channel]);

  const longest = Math.max(...scripts.map((s) => s.lines.length));
  for (let step = 0; step < longest; step++) {
    if (run !== currentRun) return [];
    for (const script of scripts) {
      if (step < script.lines.length) {
        patchCall(script.brokerId, { status: 'talking', lines: linesUpTo(script, step) });
      }
      if (step === script.lines.length - 1) {
        patchCall(script.brokerId, { status: 'done', offer: script.offer, cost: callCost(channel, script.lines.length) });
      }
    }
    await sleep(LINE_INTERVAL_MS[channel]);
  }
  return scripts.map((s) => s.offer).filter((o): o is Offer => o !== null);
}

/** Calls the brokers and returns every offer heard. */
export async function runCalls(request: LoadRequest): Promise<Offer[]> {
  const run = ++currentRun;
  session.update({ calls: [] });
  const [waveOne, waveTwo] = planWaves(brokers);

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
