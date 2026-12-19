import {
  CustomTripDraft,
  DestinationInfo,
  DestinationKey,
  ItineraryDay,
  StayTier,
  TransportMode,
} from '../types/travel';
import { DESTINATIONS, STAY_TIER_PRICING, TRANSPORT_PRICING } from '../data/mokshaData';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function generateBookingRef(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `MG-${num}`;
}

export const DESTINATION_SLUGS: Record<DestinationKey, string> = {
  'Himachal Pradesh': 'himachal-pradesh',
  Uttarakhand: 'uttarakhand',
  'Kashmir & Ladakh': 'kashmir-ladakh',
  Rajasthan: 'rajasthan',
  International: 'international',
};

export function getDestinationSlug(dest: DestinationKey): string {
  return DESTINATION_SLUGS[dest];
}

export function getDestinationBySlug(slug: string): DestinationKey | null {
  const normalized = slug.trim().toLowerCase();
  const entries = Object.entries(DESTINATION_SLUGS) as Array<[DestinationKey, string]>;
  const found = entries.find(([, s]) => s === normalized);
  return found ? found[0] : null;
}

export function formatReadableDate(isoOrDate: string): string {
  if (!isoOrDate) return 'Flexible Date';
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function buildCustomItineraryDays(
  destination: DestinationKey,
  days: number,
  stayTier: StayTier,
  pickupCity: string,
  selectedActivityIds: string[],
): ItineraryDay[] {
  const info: DestinationInfo = DESTINATIONS[destination];
  const selectedActivities = info.popularActivities.filter((a) =>
    selectedActivityIds.includes(a.id),
  );
  const circuit = info.signatureCircuits[0] || destination;

  const stayLabel =
    stayTier === 'Boutique Homestay'
      ? 'Handpicked Boutique Homestay'
      : stayTier === '4-Star Heritage & Resort'
        ? 'Verified 4-Star Resort / Heritage Stay'
        : 'Luxury Retreat & Palace Estate';

  const result: ItineraryDay[] = [];

  for (let d = 1; d <= days; d++) {
    const act = selectedActivities[(d - 1) % Math.max(1, selectedActivities.length)];

    if (d === 1) {
      result.push({
        day: 1,
        title: `Arrival & Transfer to ${destination}`,
        location: `${pickupCity} → ${destination}`,
        morning: `Pickup from ${pickupCity} hub by your Moksha Gateways chauffeur or representative and scenic transfer toward ${circuit.split('–')[0].trim()}.`,
        afternoon: `Check-in at your ${stayLabel.toLowerCase()}, freshen up, and enjoy a relaxed orientation walk nearby.`,
        evening: `Welcome chai / regional dinner briefing with your trip coordinator for the days ahead.`,
        stay: stayLabel,
        meals: 'Dinner',
      });
    } else if (d === days) {
      result.push({
        day: d,
        title: `Final Morning & Return to ${pickupCity}`,
        location: `${destination} → ${pickupCity}`,
        morning: `Unhurried breakfast at the property followed by local handicraft or spice market stops if time permits.`,
        afternoon: `Departure transfer back toward ${pickupCity} railway station, airport, or doorstep drop-off.`,
        evening: `Trip concludes with complete digital receipt and feedback log in My Trips.`,
        stay: 'Home Return',
        meals: 'Breakfast',
      });
    } else if (act && d - 2 < selectedActivities.length) {
      result.push({
        day: d,
        title: act.title,
        location: act.location,
        morning: `Breakfast at property followed by guided transfer to ${act.location} (${act.duration}).`,
        afternoon: `${act.description}`,
        evening: `Free evening for local café hopping, sunset viewpoints, or quiet relaxation at the stay.`,
        stay: stayLabel,
        meals: stayTier === 'Boutique Homestay' ? 'Breakfast' : 'Breakfast & Dinner',
      });
    } else {
      result.push({
        day: d,
        title: `Scenic Exploration along ${circuit}`,
        location: destination,
        morning: `Slow morning breakfast overlooking local landscapes followed by a curated heritage or nature drive.`,
        afternoon: `Visit key viewpoints, regional temples, or artisan workshops curated by your local driver-guide.`,
        evening: `Leisure evening with authentic regional cuisine and stargazing or courtyard music.`,
        stay: stayLabel,
        meals: stayTier === 'Boutique Homestay' ? 'Breakfast' : 'Breakfast & Dinner',
      });
    }
  }

  return result;
}

export function calculateCustomDraft(params: {
  destination: DestinationKey;
  days: number;
  travellers: number;
  stayTier: StayTier;
  transport: TransportMode;
  pickupCity: string;
  selectedActivityIds: string[];
}): CustomTripDraft {
  const nights = Math.max(1, params.days - 1);
  const stayPerNight = STAY_TIER_PRICING[params.stayTier].nightlyPerPerson;
  const transportDailyGroup = TRANSPORT_PRICING[params.transport].dailyGroupCost;
  const destInfo = DESTINATIONS[params.destination];
  const activitiesCostPerPerson = destInfo.popularActivities
    .filter((a) => params.selectedActivityIds.includes(a.id))
    .reduce((acc, a) => acc + a.costPerPerson, 0);

  const stayTotal = stayPerNight * nights * params.travellers;
  const transportTotal = transportDailyGroup * params.days;
  const activityTotal = activitiesCostPerPerson * params.travellers;

  const subtotal = Math.round(stayTotal + transportTotal + activityTotal);
  const gstAmount = Math.round(subtotal * 0.05);
  const totalPrice = subtotal + gstAmount;
  const perPersonPrice = Math.round(totalPrice / Math.max(1, params.travellers));

  const itinerary = buildCustomItineraryDays(
    params.destination,
    params.days,
    params.stayTier,
    params.pickupCity,
    params.selectedActivityIds,
  );

  return {
    id: `custom-${params.destination.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
    destination: params.destination,
    days: params.days,
    travellers: params.travellers,
    stayTier: params.stayTier,
    transport: params.transport,
    pickupCity: params.pickupCity,
    selectedActivityIds: params.selectedActivityIds,
    subtotal,
    gstAmount,
    totalPrice,
    perPersonPrice,
    itinerary,
  };
}
