// Tap options shown on the owner's phone after a field has failed twice by voice (noise, a strong
// accent, a busy road). Tapping one feeds its text in as if he had said it.
import { roundTo500 } from '../brokers/negotiate';
import { routeAverage } from '../data/seed';
import type { LoadRequest } from '../data/types';
import { formatIndian } from '../understand/numbers';
import type { RequestField } from '../understand/request';

export interface Choice {
  label: string;
  /** What tapping it "says". */
  text: string;
}

export interface Choices {
  field: RequestField;
  options: Choice[];
}

const POPULAR_DESTINATIONS = ['Nagpur', 'Mumbai', 'Pune', 'Jaipur', 'Lucknow', 'Ahmedabad'];

const READY_BY: Choice[] = [
  { label: 'Aaj shaam', text: 'aaj shaam' },
  { label: 'Kal subah', text: 'kal subah' },
  { label: 'Kal dopahar', text: 'kal dopahar' },
  { label: 'Parso subah', text: 'parso subah' },
];

export function choicesFor(field: RequestField, request: LoadRequest): Choices | null {
  if (field === 'to') {
    const options = POPULAR_DESTINATIONS.filter((city) => city !== request.from)
      .slice(0, 5)
      .map((city) => ({ label: city, text: `${city} ka load` }));
    return { field, options };
  }
  if (field === 'readyBy') return { field, options: READY_BY };
  if (field === 'floorPrice') {
    // Around the route's usual fare, so every option is a sensible floor.
    const average = routeAverage(request.from, request.to) ?? 45000;
    const options = [0.9, 0.95, 1, 1.05].map((ratio) => {
      const price = roundTo500(average * ratio);
      return { label: `₹${formatIndian(price)}`, text: String(price) };
    });
    return { field, options };
  }
  return null;
}
