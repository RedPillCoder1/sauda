import type { Truck } from '../data/types';
import { TruckIcon } from './icons';
import { TruckStatus } from './TruckStatus';

/** The owner's home screen: every truck he runs and what it is doing. */
export function FleetList({ fleet }: { fleet: Truck[] }) {
  return (
    <section className="fleet" aria-label="Your trucks">
      <h2 className="fleet__title">Aapki gaadiyan</h2>
      <ul className="fleet__list">
        {fleet.map((truck) => (
          <li key={truck.number} className="fleet__item">
            <span className="fleet__icon">
              <TruckIcon size={18} />
            </span>
            <div className="fleet__body">
              <span className="fleet__number">{truck.number}</span>
              <span className="fleet__driver">{truck.driver}</span>
            </div>
            <TruckStatus truck={truck} />
          </li>
        ))}
      </ul>
    </section>
  );
}
