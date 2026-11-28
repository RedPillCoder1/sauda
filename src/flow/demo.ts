// The demo story across both phones, driven by the stage in the session:
// the driver reports an empty truck, the owner's phone rings, Sauda collects and confirms the request.
import { lines } from '../data/lines';
import { owner } from '../data/seed';
import { voice, type Heard, type Phone } from '../speech/engine';
import { startRinging, stopRinging } from '../speech/ringtone';
import { parseDriverReport } from '../understand/driver';
import { hasAnyField, parseRequest, requestFor } from '../understand/request';
import { classifyYesNo } from '../understand/yesNo';
import { offerSearch, ownerAlreadyTold, tellingOwner } from './phrases';
import { cancelCalls } from './calls';
import { collectRequest } from './requestDialog';
import { answerWaitingOffer, search } from './search';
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

/** Driver: "Gaadi khali ho gayi, Delhi mein". Asks once more if the city or the news is missing. */
async function driverReport(firstReply: string) {
  let report = parseDriverReport(firstReply);
  if (!report.empty || !report.city) {
    const heard = await voice.ask('driver', lines.driverWhere);
    if (heard.kind !== 'speech') return;
    const again = parseDriverReport(heard.text);
    report = { empty: report.empty || again.empty || again.city !== null, city: again.city ?? report.city };
  }
  if (!report.empty) return;

  const city = report.city ?? session.truck().city;
  session.updateTruck({ status: 'empty', city });
  session.update({ request: requestFor(session.truck()) });
  session.moveTo('driver_reported');
  await voice.say('driver', tellingOwner(owner));

  if (session.moveTo('ringing')) startRinging();
}

/** Owner's first reply to "Wapas load dhoondhun?" */
async function answerOffer(reply: string) {
  const truck = session.truck();
  const refused = classifyYesNo(reply) === 'no' && !hasAnyField(parseRequest(reply, truck));
  if (refused) {
    session.moveTo('declined');
    await voice.say('owner', lines.notSearching);
    return;
  }
  await requestThenSearch(reply);
}

/** Collects (or resumes) the request, and on a confirmed yes calls the brokers. */
async function requestThenSearch(reply: string) {
  const request = await collectRequest('owner', session.truck(), reply);
  if (request) await search(request);
}

/** Handles speech on a phone when Sauda hadn't asked anything. */
async function respond(phone: Phone, heard: Heard) {
  if (heard.kind !== 'speech') return;
  const { stage } = session.get();

  if (phone === 'driver') {
    if (stage === 'idle') await driverReport(heard.text);
    else await voice.say('driver', ownerAlreadyTold(owner));
    return;
  }

  if (stage === 'asking' || stage === 'readback' || stage === 'draft') {
    await requestThenSearch(heard.text);
  } else if (stage === 'offer') {
    await answerWaitingOffer(heard.text, session.get().request);
  } else if (stage === 'booked') {
    await voice.say('owner', lines.alreadyBooked);
  } else if (stage === 'calling') {
    await voice.say('owner', lines.heard);
  } else if (stage === 'idle' || stage === 'driver_reported') {
    await voice.say('owner', lines.noTruckEmpty);
  }
}

function turn(phone: Phone) {
  return run(async () => respond(phone, await voice.listen(phone)));
}

/** Runs after "Shuru karein". The story waits for the driver to speak. */
export function begin() {
  stopRinging();
  cancelCalls();
  session.reset();
}

export function answerCall() {
  if (!session.moveTo('asking')) return;
  stopRinging();
  void run(async () => {
    const heard = await voice.ask('owner', offerSearch(session.truck()));
    if (heard.kind === 'speech') await answerOffer(heard.text);
    else {
      session.moveTo('draft');
      await voice.say('owner', lines.draftSaved);
    }
  });
}

export function declineCall() {
  if (!session.moveTo('declined')) return;
  stopRinging();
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
