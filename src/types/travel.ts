export type DestinationKey =
  | 'Himachal Pradesh'
  | 'Uttarakhand'
  | 'Kashmir & Ladakh'
  | 'Rajasthan'
  | 'International';

export type MegaCategory =
  | 'Backpacking Trips'
  | 'Bike & Road Trips'
  | 'Himalayan Treks'
  | 'International Tours';

export type PackageCategory =
  | 'All'
  | 'Mountains'
  | 'Treks'
  | 'Heritage'
  | 'Spiritual'
  | 'International';

export type DepartureMonth = 'All' | 'Dec' | 'Jan' | 'Feb' | 'Mar' | 'Apr' | 'May';

export type StayTier =
  | 'Boutique Homestay'
  | '4-Star Heritage & Resort'
  | 'Luxury Retreat';

export type TransportMode =
  | 'Private AC Innova Crysta'
  | 'AC Volvo + Local Cab'
  | 'Train / Flight + Private Cab';

export interface ActivityOption {
  id: string;
  title: string;
  location: string;
  duration: string;
  costPerPerson: number;
  pace: 'Relaxed' | 'Balanced' | 'Adventure';
  description: string;
}

export interface DepartureBatch {
  id: string;
  dateRange: string;
  route: string;
  seatsLeft: number;
  pricePerPerson: number;
  destination: DestinationKey;
  packageId: string;
}

export interface DestinationInfo {
  key: DestinationKey;
  shortLabel: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  description: string;
  expandedDescription: string;
  image: string;
  collageImages: [string, string, string, string];
  bestMonths: string;
  hubAccess: string;
  signatureCircuits: string[];
  popularActivities: ActivityOption[];
}

export interface ItineraryDay {
  day: number;
  title: string;
  location: string;
  morning: string;
  afternoon: string;
  evening: string;
  stay: string;
  meals: string;
}

export interface TourPackage {
  id: string;
  slug: string;
  destination: DestinationKey;
  storyTag: string;
  category: Exclude<PackageCategory, 'All'>;
  megaCategory: MegaCategory;
  title: string;
  subtitle: string;
  durationDays: number;
  durationNights: number;
  basePricePerPerson: number;
  originalPricePerPerson: number;
  pickupDropLabel: string;
  departureMonths: Exclude<DepartureMonth, 'All'>[];
  rating: number;
  reviewCountLabel: string;
  isBestseller?: boolean;
  routeSummary: string;
  bestSeason: string;
  groupSize: string;
  image: string;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  itinerary: ItineraryDay[];
}

export interface CustomTripDraft {
  id: string;
  destination: DestinationKey;
  days: number;
  travellers: number;
  stayTier: StayTier;
  transport: TransportMode;
  pickupCity: string;
  selectedActivityIds: string[];
  subtotal: number;
  gstAmount: number;
  totalPrice: number;
  perPersonPrice: number;
  itinerary: ItineraryDay[];
}

export interface ChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface TripBooking {
  bookingRef: string;
  createdAt: string;
  destination: DestinationKey;
  tripTitle: string;
  sourceType: 'Curated Package' | 'Custom Itinerary' | 'Fixed Departure' | 'Destination Page';
  startDate: string;
  days: number;
  nights: number;
  travellers: number;
  stayTier: StayTier;
  transport: TransportMode;
  pickupCity: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  specialRequests: string;
  itinerary: ItineraryDay[];
  addons: string[];
  subtotal: number;
  gstAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  paymentMethod: 'UPI' | 'Card' | 'NetBanking' | 'Bank Transfer';
  paymentPlan: '30% Advance Reserve' | 'Full Payment';
  paymentStatus: 'Paid in Full' | 'Advance Paid (30%)';
  transactionRef?: string;
  paymentScreenshotName?: string;
  paymentScreenshotDataUrl?: string;
  paymentVerification?: 'UTR Submitted' | 'Screenshot Uploaded' | 'Verified';
  tripStatus: 'Confirmed' | 'Upcoming';
  checklist: ChecklistItem[];
  syncedToSheet?: boolean;
}

export interface MerchantPaymentConfig {
  upiId: string;
  payeeName: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  ifscCode: string;
}

export interface CallbackInquiry {
  id: string;
  submittedAt: string;
  name: string;
  phone: string;
  destination: string;
  travelMonth: string;
  source: string;
  syncedToSheet?: boolean;
}

export interface TravellerReview {
  id: string;
  authorName: string;
  authorCity: string;
  destination: DestinationKey;
  packageTitle: string;
  travelMonth: string;
  rating: number;
  comment: string;
  helpfulCount: number;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export type BookingTarget =
  | { type: 'package'; pkg: TourPackage; preselectedBatchDate?: string }
  | { type: 'custom'; draft: CustomTripDraft };
