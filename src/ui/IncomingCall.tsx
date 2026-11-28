import type { Truck } from '../data/types';
import { LogoMark, PhoneDownIcon, PhoneIcon } from './icons';

interface IncomingCallProps {
  truck: Truck;
  onAnswer: () => void;
  onDecline: () => void;
}

/** Fills the owner's screen while Sauda is calling him. */
export function IncomingCall({ truck, onAnswer, onDecline }: IncomingCallProps) {
  return (
    <div className="call" role="dialog" aria-label="Incoming call from Sauda">
      <div className="call__caller">
        <span className="call__label">Incoming call</span>
        <span className="call__avatar">
          <LogoMark size={64} />
        </span>
        <span className="call__name">Sauda</span>
        <span className="call__reason">
          {truck.number} {truck.city} mein khali hai
        </span>
      </div>
      <div className="call__actions">
        <div className="call__action">
          <button type="button" className="call__button call__button--decline" onClick={onDecline} aria-label="Decline">
            <PhoneDownIcon size={26} />
          </button>
          <span>Decline</span>
        </div>
        <div className="call__action">
          <button type="button" className="call__button call__button--answer" onClick={onAnswer} aria-label="Answer">
            <PhoneIcon size={26} />
          </button>
          <span>Answer</span>
        </div>
      </div>
    </div>
  );
}
