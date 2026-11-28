// What the two phones do for now. The owner phone offers to find a return load and
// collects the request; the driver phone simply listens and acknowledges.
// Phase D replaces this with the full state machine (driver report, incoming call, booking).
import { lines } from '../data/lines';
import { demoTruck } from '../data/seed';
import { voice, type Heard, type Phone } from '../speech/engine';
import { hasAnyField, parseRequest } from '../understand/request';
import { classifyYesNo } from '../understand/yesNo';
import { offerSearch } from './phrases';
import { collectRequest } from './requestDialog';
import { session } from './session';

let busy = false;
let handOverTo: Phone | null = null;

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

/** Handles one reply on a phone that nobody asked a question on. */
async function respond(phone: Phone, heard: Heard) {
  if (heard.kind !== 'speech') return;
  if (phone === 'driver') {
    await voice.say('driver', lines.heard);
    return;
  }
  if (session.get().requestStatus === 'confirmed') {
    await voice.say('owner', lines.heard);
    return;
  }
  await answerOffer(heard.text);
}

async function answerOffer(reply: string) {
  const refused = classifyYesNo(reply) === 'no' && !hasAnyField(parseRequest(reply, demoTruck));
  if (refused) {
    session.update({ requestStatus: 'declined' });
    await voice.say('owner', lines.notSearching);
    return;
  }
  await collectRequest('owner', demoTruck, reply);
}

function turn(phone: Phone) {
  return run(async () => respond(phone, await voice.listen(phone)));
}

/** Runs once after "Shuru karein": the owner hears that the truck is empty. */
export function begin() {
  session.reset();
  return run(async () => {
    const heard = await voice.ask('owner', offerSearch(demoTruck));
    if (heard.kind === 'speech') await answerOffer(heard.text);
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
    await respond(phone, await heard);
  });
}
