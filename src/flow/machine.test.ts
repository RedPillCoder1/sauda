import { describe, expect, it } from 'vitest';
import { canMove } from './machine';

describe('story stages', () => {
  it('follows the demo story in order', () => {
    expect(canMove('idle', 'driver_reported')).toBe(true);
    expect(canMove('driver_reported', 'ringing')).toBe(true);
    expect(canMove('ringing', 'asking')).toBe(true);
    expect(canMove('asking', 'readback')).toBe(true);
    expect(canMove('readback', 'calling')).toBe(true);
  });

  it('never calls brokers without a readback', () => {
    expect(canMove('asking', 'calling')).toBe(false);
    expect(canMove('draft', 'calling')).toBe(false);
    expect(canMove('ringing', 'calling')).toBe(false);
  });

  it('lets a correction after the readback go back to asking', () => {
    expect(canMove('readback', 'asking')).toBe(true);
  });

  it('books only from an offer put to the owner', () => {
    expect(canMove('calling', 'booked')).toBe(false);
    expect(canMove('calling', 'offer')).toBe(true);
    expect(canMove('offer', 'booked')).toBe(true);
  });

  it('calls again after no offers, once the owner lowers the floor', () => {
    expect(canMove('no_offers', 'calling')).toBe(true);
  });

  it('lets an owner who said no change his mind, but never jump straight to booking', () => {
    expect(canMove('declined', 'asking')).toBe(true);
    expect(canMove('declined', 'booked')).toBe(false);
    expect(canMove('declined', 'calling')).toBe(false);
  });

  it('only rings after a driver report', () => {
    expect(canMove('idle', 'ringing')).toBe(false);
  });
});
