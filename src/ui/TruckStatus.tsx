import type { Truck } from '../data/types';

const labels: Record<Truck['status'], (truck: Truck) => string> = {
  on_trip: () => 'On trip',
  empty: (truck) => `Empty in ${truck.city}`,
  searching: () => 'Finding a load',
  booked: () => 'Load booked',
};

/** A small coloured pill with a truck's live status. */
export function TruckStatus({ truck }: { truck: Truck }) {
  return <span className={`truck-status truck-status--${truck.status}`}>{labels[truck.status](truck)}</span>;
}
