// The one state machine every screen is drawn from. Each stage lists the stages it may move to,
// so the voice flow, timers and buttons can never leave the story in an impossible place.

export type Stage =
  | 'idle' // trucks on their trips, waiting for a driver
  | 'driver_reported' // the driver has said his truck is empty
  | 'ringing' // the owner's phone is ringing
  | 'asking' // Sauda is collecting the owner's request
  | 'readback' // Sauda is reading the request back for a yes
  | 'draft' // the owner went quiet; what he said is kept for later
  | 'declined' // the owner doesn't want a load right now
  | 'calling' // the request is confirmed and brokers are being called
  | 'offer' // Sauda is putting an offer to the owner
  | 'booked' // the owner said yes and the load is booked
  | 'no_offers'; // nobody had a load

const TRANSITIONS: Record<Stage, Stage[]> = {
  idle: ['driver_reported'],
  driver_reported: ['ringing'],
  ringing: ['asking', 'declined'],
  asking: ['readback', 'draft', 'declined'],
  readback: ['asking', 'calling', 'draft'],
  draft: ['asking', 'readback'],
  declined: ['asking'], // the owner changes his mind: "haan, dhoondo"
  calling: ['offer', 'no_offers'],
  offer: ['booked', 'declined'],
  booked: [],
  no_offers: ['calling', 'declined'], // "floor kam karo" asks again; anything else stops
};

export function canMove(from: Stage, to: Stage): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Stages where the owner is in a conversation with Sauda about the request. */
export const OWNER_TALKING: Stage[] = ['asking', 'readback', 'draft', 'declined'];

/** Stages where the owner's phone shows the broker calls. */
export const SEARCHING: Stage[] = ['calling', 'offer', 'booked', 'no_offers'];
