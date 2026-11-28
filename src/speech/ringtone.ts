// A phone ring drawn with the Web Audio API: the familiar double ring (two short bursts,
// then a pause), so no audio file has to ship with the app.

let context: AudioContext | null = null;
let output: GainNode | null = null;
let timer: ReturnType<typeof setInterval> | undefined;

const RING_EVERY_MS = 3000;
const VOLUME = 0.12;

/** Must run inside a click, like speech: browsers only allow sound after a user gesture. */
export function unlockAudio(): void {
  const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return;
  context ??= new AudioCtor();
  void context.resume();
}

function burst(ctx: AudioContext, out: GainNode, start: number, length: number) {
  const envelope = ctx.createGain();
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(VOLUME, start + 0.02);
  envelope.gain.setValueAtTime(VOLUME, start + length - 0.03);
  envelope.gain.linearRampToValueAtTime(0, start + length);
  envelope.connect(out);
  for (const frequency of [400, 450]) {
    const tone = ctx.createOscillator();
    tone.frequency.value = frequency;
    tone.connect(envelope);
    tone.start(start);
    tone.stop(start + length);
  }
}

export function startRinging(): void {
  if (!context) return;
  stopRinging();
  const ctx = context;
  const out = ctx.createGain();
  out.connect(ctx.destination);
  output = out;

  const ring = () => {
    const now = ctx.currentTime + 0.05;
    burst(ctx, out, now, 0.4);
    burst(ctx, out, now + 0.6, 0.4);
  };
  ring();
  timer = setInterval(ring, RING_EVERY_MS);
}

export function stopRinging(): void {
  clearInterval(timer);
  timer = undefined;
  output?.disconnect();
  output = null;
}
