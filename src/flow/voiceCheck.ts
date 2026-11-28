// A short listen-and-reply loop that proves the voice layer works end to end.
// Phase D replaces it with the full driver and owner flow.
import { lines } from '../data/lines';
import { voice, type Heard, type Phone } from '../speech/engine';

let busy = false;
let handOverTo: Phone | null = null;

async function reply(phone: Phone, heard: Heard) {
  if (heard.kind === 'speech') await voice.say(phone, lines.heard);
}

function turn(phone: Phone) {
  return run(async () => reply(phone, await voice.listen(phone)));
}

async function run(task: () => Promise<void>) {
  if (busy) return;
  busy = true;
  try {
    await task();
  } finally {
    busy = false;
    const next = handOverTo;
    handOverTo = null;
    if (next) void turn(next);
  }
}

export function greet() {
  return run(async () => {
    const heard = await voice.ask('driver', lines.greeting);
    await reply('driver', heard);
  });
}

/** The mic button: interrupts Sauda, stops listening, or starts a new turn. */
export function tapMic(phone: Phone) {
  const { speaking, listening } = voice.getSnapshot();
  if (speaking) {
    // Cutting Sauda off moves straight to listening on the phone it was speaking on.
    voice.interrupt();
    if (!busy) void turn(phone);
    return;
  }
  if (listening === phone) {
    voice.stopListening();
    return;
  }
  if (listening) {
    // The other phone has the mic: close it and open this one.
    handOverTo = phone;
    voice.stopListening();
    return;
  }
  void turn(phone);
}

/** Debug mode: typed text stands in for speech. */
export function typeReply(phone: Phone, text: string) {
  if (voice.typeReply(phone, text)) return;
  void run(async () => {
    const heard = voice.listen(phone);
    voice.typeReply(phone, text);
    await reply(phone, await heard);
  });
}
