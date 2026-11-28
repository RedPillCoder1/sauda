import type { Truck } from '../data/types';
import { TruckIcon } from './icons';
import { TruckStatus } from './TruckStatus';

/** Pinned at the top of the driver's phone: his truck and its live status. */
export function DriverTruckCard({ truck }: { truck: Truck }) {
  return (
    <section className="truck-card" aria-label="Your truck">
      <span className="truck-card__icon">
        <TruckIcon />
      </span>
      <div className="truck-card__body">
        <span className="truck-card__number">{truck.number}</span>
        <span className="truck-card__meta">{truck.capacityTonnes} tonnes</span>
      </div>
      <TruckStatus truck={truck} />
    </section>
  );
}
