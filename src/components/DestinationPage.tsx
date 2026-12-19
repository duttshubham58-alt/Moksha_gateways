import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Minus,
  PhoneCall,
  Plus,
  ShieldCheck,
  Star,
} from 'lucide-react';
import {
  COMPANY_INFO,
  DEPARTURE_BATCHES,
  DESTINATIONS,
  PICKUP_HUBS,
  STAY_TIER_PRICING,
  TOUR_PACKAGES,
  TRANSPORT_PRICING,
} from '../data/mokshaData';
import {
  CallbackInquiry,
  DestinationKey,
  MerchantPaymentConfig,
  StayTier,
  TourPackage,
  TransportMode,
  TravellerReview,
  TripBooking,
} from '../types/travel';
import {
  calculateCustomDraft,
  formatINR,
  generateBookingRef,
} from '../utils/formatters';
import { ExactPaymentCheckout } from './ExactPaymentCheckout';
import { ResilientImage } from './ResilientImage';

interface DestinationPageProps {
  destination: DestinationKey;
  reviews: TravellerReview[];
  paymentConfig: MerchantPaymentConfig;
  onBackHome: () => void;
  onSwitchDestination: (dest: DestinationKey) => void;
  onViewPackage: (pkg: TourPackage) => void;
  onConfirmBooking: (booking: TripBooking) => void;
  onSubmitInquiry: (inquiry: CallbackInquiry) => void;
  onGoToMyTrips: () => void;
}

const ALL_DEST_KEYS = Object.keys(DESTINATIONS) as DestinationKey[];
const STAY_TIERS = Object.keys(STAY_TIER_PRICING) as StayTier[];
const TRANSPORT_OPTIONS = Object.keys(TRANSPORT_PRICING) as TransportMode[];

export function DestinationPage({
  destination,
  reviews,
  paymentConfig,
  onBackHome,
  onSwitchDestination,
  onViewPackage,
  onConfirmBooking,
  onSubmitInquiry,
  onGoToMyTrips,
}: DestinationPageProps) {
  const info = DESTINATIONS[destination];
  const destPackages = useMemo(
    () => TOUR_PACKAGES.filter((p) => p.destination === destination),
    [destination],
  );
  const destBatches = useMemo(
    () => DEPARTURE_BATCHES.filter((b) => b.destination === destination),
    [destination],
  );
  const destReviews = useMemo(
    () => reviews.filter((r) => r.destination === destination),
    [destination, reviews],
  );

  const startingPrice = useMemo(() => {
    if (destPackages.length === 0) return 12900;
    return Math.min(...destPackages.map((p) => p.basePricePerPerson));
  }, [destPackages]);

  const bookingSectionRef = useRef<HTMLElement>(null);

  // Integrated Destination Booking System state
  const [bookingMode, setBookingMode] = useState<'package' | 'custom'>(
    destPackages.length > 0 ? 'package' : 'custom',
  );
  const [selectedPkgId, setSelectedPkgId] = useState<string>(
    destPackages[0]?.id ?? '',
  );
  const [selectedBatchDate, setSelectedBatchDate] = useState<string>('');
  const [days, setDays] = useState<number>(5);
  const [travellers, setTravellers] = useState<number>(2);
  const [startDate, setStartDate] = useState<string>('2027-02-18');
  const [pickupCity, setPickupCity] = useState<string>('Delhi NCR');
  const [stayTier, setStayTier] = useState<StayTier>('4-Star Heritage & Resort');
  const [transport, setTransport] = useState<TransportMode>(
    'Private AC Innova Crysta',
  );
  const [selectedActivityIds, setSelectedActivityIds] = useState<string[]>(() =>
    info.popularActivities.slice(0, 2).map((a) => a.id),
  );

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');

  const [paymentPlan, setPaymentPlan] = useState<
    '30% Advance Reserve' | 'Full Payment'
  >('30% Advance Reserve');
  const [checkoutDraftRef, setCheckoutDraftRef] = useState<string | null>(null);

  const [bookingError, setBookingError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<TripBooking | null>(
    null,
  );

  // Destination-specific Quick Callback / Quote Form
  const [inqName, setInqName] = useState('');
  const [inqPhone, setInqPhone] = useState('');
  const [inqMonth, setInqMonth] = useState('Next Month');
  const [inqError, setInqError] = useState('');
  const [inqSuccess, setInqSuccess] = useState(false);

  // Reset booking defaults cleanly whenever user switches destination
  useEffect(() => {
    const nextPackages = TOUR_PACKAGES.filter(
      (p) => p.destination === destination,
    );
    setBookingMode(nextPackages.length > 0 ? 'package' : 'custom');
    setSelectedPkgId(nextPackages[0]?.id ?? '');
    setSelectedBatchDate('');
    setDays(nextPackages[0]?.durationDays ?? 5);
    setSelectedActivityIds(
      DESTINATIONS[destination].popularActivities.slice(0, 2).map((a) => a.id),
    );
    setCheckoutDraftRef(null);
    setConfirmedBooking(null);
    setBookingError('');
    setInqSuccess(false);
    setInqError('');
  }, [destination]);

  const activePackage =
    destPackages.find((p) => p.id === selectedPkgId) ?? destPackages[0] ?? null;

  const customDraft = useMemo(
    () =>
      calculateCustomDraft({
        destination,
        days,
        travellers,
        stayTier,
        transport,
        pickupCity,
        selectedActivityIds,
      }),
    [
      destination,
      days,
      travellers,
      stayTier,
      transport,
      pickupCity,
      selectedActivityIds,
    ],
  );

  const isPkgMode = bookingMode === 'package' && activePackage !== null;

  const stayMultiplier =
    isPkgMode && stayTier === 'Luxury Retreat'
      ? 1.35
      : isPkgMode && stayTier === 'Boutique Homestay'
        ? 0.88
        : 1;

  const subtotal = isPkgMode
    ? Math.round(activePackage.basePricePerPerson * stayMultiplier * travellers)
    : customDraft.subtotal;
  const gstAmount = Math.round(subtotal * 0.05);
  const totalAmount = subtotal + gstAmount;
  const payableNow =
    paymentPlan === 'Full Payment' ? totalAmount : Math.round(totalAmount * 0.3);
  const balanceDue = totalAmount - payableNow;

  const scrollToBooking = () => {
    bookingSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const handleSelectPackageForBooking = (pkg: TourPackage, batchDate?: string) => {
    setConfirmedBooking(null);
    setCheckoutDraftRef(null);
    setBookingMode('package');
    setSelectedPkgId(pkg.id);
    if (batchDate) {
      setSelectedBatchDate(batchDate);
      setStartDate(batchDate);
    } else {
      setSelectedBatchDate('');
    }
    scrollToBooking();
  };

  const toggleActivity = (actId: string) => {
    setSelectedActivityIds((prev) =>
      prev.includes(actId) ? prev.filter((id) => id !== actId) : [...prev, actId],
    );
  };

  const handleProceedToExactCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPhone = customerPhone.replace(/\D/g, '');
    if (!customerName.trim() || customerName.trim().length < 2) {
      setBookingError('Please enter the lead traveller full name.');
      return;
    }
    if (cleanedPhone.length < 10) {
      setBookingError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!customerEmail.includes('@') || !customerEmail.includes('.')) {
      setBookingError('Please enter a valid email address for your digital voucher.');
      return;
    }

    setBookingError('');
    setCheckoutDraftRef(generateBookingRef());
    scrollToBooking();
  };

  const handleVerifiedDestinationBooking = (params: {
    paidAmount: number;
    transactionRef: string;
    paymentMethod: 'UPI';
    paymentScreenshotName: string;
    paymentScreenshotDataUrl: string;
  }) => {
    const tripTitle = isPkgMode
      ? activePackage.title
      : `Custom ${destination} (${days}D/${Math.max(1, days - 1)}N)`;
    const actualPaid = Math.min(totalAmount, Math.max(0, params.paidAmount));
    const actualBalance = Math.max(0, totalAmount - actualPaid);
    const isPaidInFull = actualBalance === 0;

    const newBooking: TripBooking = {
      bookingRef: checkoutDraftRef || generateBookingRef(),
      createdAt: new Date().toISOString(),
      destination,
      tripTitle,
      sourceType: selectedBatchDate ? 'Fixed Departure' : 'Destination Page',
      startDate: selectedBatchDate || startDate,
      days: isPkgMode ? activePackage.durationDays : days,
      nights: isPkgMode ? activePackage.durationNights : Math.max(1, days - 1),
      travellers,
      stayTier,
      transport,
      pickupCity,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim(),
      specialRequests: specialRequests.trim(),
      itinerary: isPkgMode ? activePackage.itinerary : customDraft.itinerary,
      addons: isPkgMode ? [] : selectedActivityIds,
      subtotal,
      gstAmount,
      totalAmount,
      paidAmount: actualPaid,
      balanceDue: actualBalance,
      paymentMethod: params.paymentMethod,
      paymentPlan: isPaidInFull ? 'Full Payment' : paymentPlan,
      paymentStatus: isPaidInFull ? 'Paid in Full' : 'Advance Paid (30%)',
      transactionRef: params.transactionRef,
      paymentScreenshotName: params.paymentScreenshotName,
      paymentScreenshotDataUrl: params.paymentScreenshotDataUrl,
      paymentVerification: 'Screenshot Uploaded',
      tripStatus: 'Confirmed',
      checklist: [
        {
          id: `chk-${Date.now()}-1`,
          label: 'Carry original government photo ID (Aadhaar / Driving Licence)',
          checked: false,
        },
        {
          id: `chk-${Date.now()}-2`,
          label: 'Keep Moksha Gateways digital booking voucher saved offline',
          checked: true,
        },
        {
          id: `chk-${Date.now()}-3`,
          label:
            destination === 'Rajasthan' || destination === 'International'
              ? 'Sunglasses, breathable cottons & evening layer'
              : 'Warm fleece layer, rain shell & sturdy walking shoes',
          checked: false,
        },
        {
          id: `chk-${Date.now()}-4`,
          label: `Confirm ${pickupCity} pickup timing with coordinator`,
          checked: false,
        },
      ],
    };

    setCheckoutDraftRef(null);
    setConfirmedBooking(newBooking);
    onConfirmBooking(newBooking);
  };

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = inqPhone.replace(/\D/g, '');
    if (!inqName.trim() || digits.length < 10) {
      setInqError('Enter your name and a valid 10-digit Indian mobile number.');
      setInqSuccess(false);
      return;
    }

    onSubmitInquiry({
      id: `INQ-${Math.floor(100000 + Math.random() * 900000)}`,
      submittedAt: new Date().toISOString(),
      name: inqName.trim(),
      phone: inqPhone.trim(),
      destination,
      travelMonth: inqMonth,
      source: `${destination} Destination Page`,
    });

    setInqError('');
    setInqSuccess(true);
    setInqName('');
    setInqPhone('');
  };

  return (
    <div className="bg-white">
      {/* Top Breadcrumb + 5-Destination Quick Switcher */}
      <div className="bg-navy-50/70 border-b border-slate-200">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-navy-900 font-semibold hover:border-saffron-500 hover:text-saffron-700 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Home</span>
            </button>
            <span className="text-slate-400" aria-hidden="true">
              /
            </span>
            <span className="text-slate-500">Destinations</span>
            <span className="text-slate-400" aria-hidden="true">
              /
            </span>
            <span className="font-semibold text-saffron-700">{info.key}</span>
          </div>

          <div
            aria-label="Switch destination page"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
          >
            {ALL_DEST_KEYS.map((destKey) => {
              const active = destKey === destination;
              return (
                <button
                  key={destKey}
                  type="button"
                  onClick={() => onSwitchDestination(destKey)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    active
                      ? 'bg-navy-900 text-white border-navy-900'
                      : 'bg-white text-navy-900 border-slate-200 hover:border-saffron-500 hover:text-saffron-700'
                  }`}
                >
                  {DESTINATIONS[destKey].shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Destination Dedicated Hero */}
      <section className="py-8 sm:py-12 border-b border-slate-200">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-saffron-700">
                {info.heroSubtitle}
              </p>
              <h1
                className="font-display font-semibold text-navy-900 tracking-tight leading-[1.15]"
                style={{ fontSize: 'clamp(2rem, 3.2vw, 2.75rem)', textWrap: 'balance' }}
              >
                {info.heroTitle}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {info.description}
              </p>
              <p className="text-sm text-slate-600 leading-relaxed">
                {info.expandedDescription}
              </p>
            </div>

            {/* Clean Key Specs Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 border-y border-slate-200 text-xs">
              <div>
                <p className="text-slate-500">Best Season</p>
                <p className="font-semibold text-navy-900 mt-0.5">{info.bestMonths}</p>
              </div>
              <div>
                <p className="text-slate-500">Starting From</p>
                <p className="font-semibold text-saffron-700 mt-0.5 tabular-nums">
                  {formatINR(startingPrice)} / person
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="text-slate-500">Key Circuits</p>
                <p className="font-semibold text-navy-900 mt-0.5">
                  {info.signatureCircuits.length} Curated Routes
                </p>
              </div>
            </div>

            <div className="text-xs text-slate-600 space-y-1">
              <p>
                <strong className="text-navy-900">Hub &amp; Access:</strong>{' '}
                {info.hubAccess}
              </p>
              <p>
                <strong className="text-navy-900">Popular Circuits:</strong>{' '}
                {info.signatureCircuits.join(' · ')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={scrollToBooking}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-saffron-600 hover:bg-saffron-700 rounded-xl transition-colors cursor-pointer"
              >
                <span>Book {info.shortLabel} Trip Now</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <a
                href={`tel:${COMPANY_INFO.rawPhone}`}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-navy-900 bg-navy-50 border border-slate-200 hover:border-saffron-500 rounded-xl transition-colors"
              >
                <PhoneCall className="w-4 h-4 text-saffron-600" aria-hidden="true" />
                <span className="tabular-nums">Call {COMPANY_INFO.phone}</span>
              </a>
            </div>
          </div>

          {/* Right 4-Photo Floating Collage */}
          <div className="lg:col-span-6 grid grid-cols-12 gap-4 hero-collage-grid py-2">
            <div className="col-span-6 space-y-4">
              <div className="hero-float-1 aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 shadow-md">
                <ResilientImage
                  src={info.collageImages[0]}
                  alt={`${info.key} view 1`}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="hero-float-2 aspect-[16/10] rounded-2xl overflow-hidden bg-slate-100 shadow-md">
                <ResilientImage
                  src={info.collageImages[1]}
                  alt={`${info.key} view 2`}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="col-span-6 space-y-4 pt-5 sm:pt-7">
              <div className="hero-float-3 aspect-[16/10] rounded-2xl overflow-hidden bg-slate-100 shadow-md">
                <ResilientImage
                  src={info.collageImages[2]}
                  alt={`${info.key} view 3`}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="hero-float-4 aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 shadow-md">
                <ResilientImage
                  src={info.collageImages[3]}
                  alt={`${info.key} view 4`}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curated Packages for This Destination */}
      <section className="py-12 sm:py-14 bg-white border-b border-slate-200">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-saffron-700">
                Curated Itineraries
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-navy-900 mt-1">
                {info.key} Packages ({destPackages.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setConfirmedBooking(null);
                setBookingMode('custom');
                scrollToBooking();
              }}
              className="text-xs font-semibold text-saffron-700 hover:underline cursor-pointer w-fit"
            >
              Prefer a custom route in {info.shortLabel}? Configure below →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {destPackages.map((pkg) => {
              const savings = pkg.originalPricePerPerson - pkg.basePricePerPerson;
              return (
                <article
                  key={pkg.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-saffron-400 transition-colors"
                >
                  <div>
                    <div
                      onClick={() => onViewPackage(pkg)}
                      className="relative aspect-[16/10] bg-slate-100 cursor-pointer overflow-hidden"
                    >
                      <ResilientImage
                        src={pkg.image}
                        alt={pkg.title}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-900/20 to-transparent" />
                      <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
                        <div>
                          <span className="text-[11px] text-saffron-400 font-medium block">
                            {pkg.pickupDropLabel}
                          </span>
                          <span className="font-display text-base font-semibold">
                            {pkg.durationNights}N / {pkg.durationDays}D
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-saffron-400 text-saffron-400" />
                          {pkg.rating} ({pkg.reviewCountLabel})
                        </span>
                      </div>
                    </div>

                    <div className="p-5 space-y-3">
                      <div>
                        <h3
                          onClick={() => onViewPackage(pkg)}
                          className="font-display text-lg font-semibold text-navy-900 leading-snug cursor-pointer hover:text-saffron-700"
                        >
                          {pkg.title}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1">{pkg.routeSummary}</p>
                      </div>

                      <ul className="space-y-1.5 pt-2 border-t border-slate-100">
                        {pkg.highlights.slice(0, 3).map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-xs text-slate-600"
                          >
                            <Check className="w-3.5 h-3.5 text-saffron-600 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      {savings > 0 && (
                        <span className="text-[11px] text-slate-400 line-through block tabular-nums">
                          {formatINR(pkg.originalPricePerPerson)}
                        </span>
                      )}
                      <span className="text-lg font-bold text-navy-900 tabular-nums">
                        {formatINR(pkg.basePricePerPerson)}
                      </span>
                      <span className="text-xs text-slate-500"> /person</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onViewPackage(pkg)}
                        className="px-3 py-2 text-xs font-semibold text-navy-900 border border-slate-200 rounded-lg hover:border-navy-900 cursor-pointer"
                      >
                        Itinerary
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectPackageForBooking(pkg)}
                        className="px-4 py-2 text-xs font-semibold text-white bg-saffron-600 hover:bg-saffron-700 rounded-lg transition-colors cursor-pointer"
                      >
                        Book Now
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Fixed Departures & Top Experiences for This Destination */}
      <section className="py-12 bg-navy-50/50 border-b border-slate-200">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Batches */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-navy-900">
                Upcoming {info.shortLabel} Fixed Departures
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Confirmed small-group departures with instant seat locking
              </p>
            </div>

            {destBatches.length === 0 ? (
              <div className="p-5 rounded-xl bg-navy-50 border border-slate-200 space-y-2">
                <p className="text-sm font-semibold text-navy-900">
                  Daily Private &amp; Flexible Departures Available
                </p>
                <p className="text-xs text-slate-600">
                  {info.key} departures run every week on your preferred dates. Choose
                  any date in the booking form below.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {destBatches.map((batch) => {
                  const matchedPkg = TOUR_PACKAGES.find(
                    (p) => p.id === batch.packageId,
                  );
                  return (
                    <div
                      key={batch.id}
                      className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Calendar className="w-3.5 h-3.5 text-saffron-600" />
                          <span className="font-medium text-navy-900">
                            {batch.dateRange}
                          </span>
                          <span>·</span>
                          <span className="text-saffron-700 font-semibold tabular-nums">
                            {batch.seatsLeft} seats left
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-navy-900">
                          {batch.route}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                        <span className="text-sm font-semibold text-navy-900 tabular-nums">
                          {formatINR(batch.pricePerPerson)}
                          <span className="text-xs font-normal text-slate-500">
                            {' '}
                            /person
                          </span>
                        </span>
                        {matchedPkg && (
                          <button
                            type="button"
                            onClick={() =>
                              handleSelectPackageForBooking(matchedPkg, batch.dateRange)
                            }
                            className="px-3.5 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Reserve Seat
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Top Experiences */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-navy-900">
                Top Experiences in {info.shortLabel}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Include any of these inside your custom booking below
              </p>
            </div>

            <div className="divide-y divide-slate-100">
              {info.popularActivities.map((act) => (
                <div
                  key={act.id}
                  className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{act.location}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {act.duration}
                      </span>
                      <span>·</span>
                      <span className="text-saffron-700 font-medium">{act.pace}</span>
                    </div>
                    <p className="text-sm font-semibold text-navy-900">{act.title}</p>
                    <p className="text-xs text-slate-600">{act.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-sm font-semibold text-navy-900 tabular-nums">
                      {formatINR(act.costPerPerson)}
                    </span>
                    <span className="block text-[11px] text-slate-500">per person</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ON-PAGE DESTINATION BOOKING SYSTEM + GOOGLE SHEETS AUTO-SYNC */}
      <section
        id="destination-booking"
        ref={bookingSectionRef}
        className="py-14 sm:py-16 bg-white border-b border-slate-200"
      >
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-saffron-700">
                Direct {info.key} Booking Desk
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-navy-900 tracking-tight">
                Book Your {info.shortLabel} Trip
              </h2>
              <p className="text-sm text-slate-600">
                Reserve a curated {info.shortLabel} package or build a custom route.
                Submit your traveller details and lock your seat with 30% advance or full
                payment.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold shrink-0">
              <ShieldCheck className="w-4 h-4" />
              <span>Instant Seat Reservation · 5% GST Itemized</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left 7 cols: Full Booking Form or Confirmation Card */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
              {confirmedBooking ? (
                <div className="py-6 space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-full bg-saffron-50 text-saffron-600 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-saffron-700">
                        {confirmedBooking.destination} Booking Confirmed
                      </p>
                      <h3 className="font-display text-2xl font-semibold text-navy-900 mt-0.5">
                        {confirmedBooking.tripTitle}
                      </h3>
                      <p className="text-sm text-slate-600 mt-1">
                        Booking Ref:{' '}
                        <strong className="font-mono text-navy-900">
                          {confirmedBooking.bookingRef}
                        </strong>{' '}
                        · {confirmedBooking.travellers} Travellers ·{' '}
                        {confirmedBooking.startDate}
                      </p>
                    </div>
                  </div>

                  <div className="bg-navy-50 border border-slate-200 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    <div>
                      <p className="text-slate-500">Total Package Value</p>
                      <p className="font-semibold text-navy-900 mt-0.5 tabular-nums">
                        {formatINR(confirmedBooking.totalAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Paid Today</p>
                      <p className="font-semibold text-saffron-700 mt-0.5 tabular-nums">
                        {formatINR(confirmedBooking.paidAmount)} (
                        {confirmedBooking.paymentMethod})
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">UTR / Ref</p>
                      <p className="font-mono font-semibold text-navy-900 mt-0.5 truncate">
                        {confirmedBooking.transactionRef || '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Status</p>
                      <p className="font-semibold text-emerald-700 mt-0.5">
                        Sent to Travel Desk
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={onGoToMyTrips}
                      className="px-5 py-2.5 text-sm font-semibold text-white bg-saffron-600 hover:bg-saffron-700 rounded-lg transition-colors cursor-pointer"
                    >
                      Manage in My Trips
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmedBooking(null);
                        setCheckoutDraftRef(null);
                      }}
                      className="px-4 py-2.5 text-sm font-semibold text-slate-600 hover:text-navy-900 cursor-pointer"
                    >
                      Make Another {info.shortLabel} Booking
                    </button>
                  </div>
                </div>
              ) : checkoutDraftRef ? (
                <ExactPaymentCheckout
                  bookingRef={checkoutDraftRef}
                  tripTitle={
                    isPkgMode
                      ? activePackage.title
                      : `Custom ${destination} (${days}D/${Math.max(1, days - 1)}N)`
                  }
                  customerName={customerName}
                  exactAmount={payableNow}
                  totalAmount={totalAmount}
                  balanceDue={balanceDue}
                  paymentPlan={paymentPlan}
                  onBack={() => setCheckoutDraftRef(null)}
                  onVerifyAndConfirm={handleVerifiedDestinationBooking}
                />
              ) : (
                <form onSubmit={handleProceedToExactCheckout} className="space-y-6">
                  {/* Mode Selector */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                    <div className="inline-flex p-1 bg-navy-50 rounded-xl border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setBookingMode('package')}
                        className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                          bookingMode === 'package'
                            ? 'bg-navy-900 text-white'
                            : 'text-navy-900 hover:text-saffron-700'
                        }`}
                      >
                        Curated Package
                      </button>
                      <button
                        type="button"
                        onClick={() => setBookingMode('custom')}
                        className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                          bookingMode === 'custom'
                            ? 'bg-navy-900 text-white'
                            : 'text-navy-900 hover:text-saffron-700'
                        }`}
                      >
                        Custom {info.shortLabel} Plan
                      </button>
                    </div>
                    <span className="text-xs text-slate-500">
                      5% GST itemized · 30% advance reserve
                    </span>
                  </div>

                  {/* Package OR Custom Config */}
                  {isPkgMode ? (
                    <div className="space-y-3">
                      <label className="block text-xs font-semibold text-navy-900">
                        Select {info.shortLabel} Package
                      </label>
                      <select
                        value={activePackage.id}
                        onChange={(e) => {
                          setSelectedPkgId(e.target.value);
                          setSelectedBatchDate('');
                        }}
                        className="w-full h-11 px-3 text-sm bg-white border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:ring-2 focus:ring-saffron-500"
                      >
                        {destPackages.map((pkg) => (
                          <option key={pkg.id} value={pkg.id}>
                            {pkg.title} ({pkg.durationNights}N/{pkg.durationDays}D —{' '}
                            {formatINR(pkg.basePricePerPerson)}/person)
                          </option>
                        ))}
                      </select>

                      {destBatches.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="text-[11px] font-semibold text-slate-500">
                            Quick Batch Dates:
                          </span>
                          {destBatches.map((batch) => (
                            <button
                              key={batch.id}
                              type="button"
                              onClick={() => {
                                setSelectedPkgId(batch.packageId);
                                setSelectedBatchDate(batch.dateRange);
                                setStartDate(batch.dateRange);
                              }}
                              className={`px-3 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
                                selectedBatchDate === batch.dateRange
                                  ? 'border-saffron-600 bg-saffron-50 text-saffron-800'
                                  : 'border-slate-200 text-navy-900 hover:border-saffron-400'
                              }`}
                            >
                              {batch.dateRange} ({batch.seatsLeft} left)
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-semibold text-navy-900">
                            Trip Duration
                          </span>
                          <span className="font-semibold text-saffron-700 tabular-nums">
                            {days} Days / {Math.max(1, days - 1)} Nights
                          </span>
                        </div>
                        <input
                          type="range"
                          min={3}
                          max={10}
                          value={days}
                          onChange={(e) => setDays(Number(e.target.value))}
                          className="w-full accent-saffron-600 cursor-pointer"
                        />
                      </div>

                      <div className="space-y-2">
                        <span className="block text-xs font-semibold text-navy-900">
                          Add {info.shortLabel} Experiences
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {info.popularActivities.map((act) => {
                            const selected = selectedActivityIds.includes(act.id);
                            return (
                              <button
                                key={act.id}
                                type="button"
                                onClick={() => toggleActivity(act.id)}
                                className={`p-3 rounded-xl border text-left text-xs transition-colors cursor-pointer ${
                                  selected
                                    ? 'border-saffron-600 bg-saffron-50/70'
                                    : 'border-slate-200 hover:border-slate-300'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-semibold text-navy-900 line-clamp-1">
                                    {act.title}
                                  </span>
                                  <span className="font-semibold text-saffron-700 tabular-nums shrink-0">
                                    +{formatINR(act.costPerPerson)}
                                  </span>
                                </div>
                                <span className="text-[11px] text-slate-500 mt-0.5 block">
                                  {act.location} · {act.duration}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Trip Parameters Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-navy-900">
                        Departure Date / Batch
                      </label>
                      <input
                        type="text"
                        value={startDate}
                        onChange={(e) => {
                          setStartDate(e.target.value);
                          setSelectedBatchDate('');
                        }}
                        placeholder="YYYY-MM-DD or batch date"
                        className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-navy-900">
                        Travellers
                      </label>
                      <div className="h-10 px-2 border border-slate-300 rounded-lg flex items-center justify-between bg-white">
                        <button
                          type="button"
                          aria-label="Decrease travellers"
                          onClick={() => setTravellers((t) => Math.max(1, t - 1))}
                          className="w-7 h-7 rounded bg-navy-50 hover:bg-navy-100 flex items-center justify-center text-navy-900 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-sm font-semibold text-navy-900 tabular-nums">
                          {travellers} {travellers === 1 ? 'Adult' : 'Adults'}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase travellers"
                          onClick={() => setTravellers((t) => Math.min(20, t + 1))}
                          className="w-7 h-7 rounded bg-navy-50 hover:bg-navy-100 flex items-center justify-center text-navy-900 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-navy-900">
                        Stay Tier
                      </label>
                      <select
                        value={stayTier}
                        onChange={(e) => setStayTier(e.target.value as StayTier)}
                        className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                      >
                        {STAY_TIERS.map((tier) => (
                          <option key={tier} value={tier}>
                            {tier}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-navy-900">
                        Transport Mode
                      </label>
                      <select
                        value={transport}
                        onChange={(e) => setTransport(e.target.value as TransportMode)}
                        className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                      >
                        {TRANSPORT_OPTIONS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label className="block text-xs font-semibold text-navy-900">
                        Pickup / Departure Hub
                      </label>
                      <select
                        value={pickupCity}
                        onChange={(e) => setPickupCity(e.target.value)}
                        className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                      >
                        {PICKUP_HUBS.map((hub) => (
                          <option key={hub} value={hub}>
                            {hub}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Traveller Contact Details */}
                  <div className="pt-4 border-t border-slate-200 space-y-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-navy-900">
                      Traveller &amp; Voucher Contact
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Full name *"
                        className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                      />
                      <input
                        type="tel"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="10-digit mobile * (e.g. 7352883580)"
                        className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                      />
                      <input
                        type="email"
                        required
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="Email for voucher *"
                        className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                      />
                    </div>
                    <input
                      type="text"
                      value={specialRequests}
                      onChange={(e) => setSpecialRequests(e.target.value)}
                      placeholder="Special requests (Jain meals, senior floor preference, anniversary setup...)"
                      className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                    />
                  </div>

                  {/* Payment Schedule Selection */}
                  <div className="pt-4 border-t border-slate-200 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(
                        ['30% Advance Reserve', 'Full Payment'] as const
                      ).map((plan) => {
                        const active = paymentPlan === plan;
                        const amt =
                          plan === 'Full Payment'
                            ? totalAmount
                            : Math.round(totalAmount * 0.3);
                        return (
                          <button
                            key={plan}
                            type="button"
                            onClick={() => setPaymentPlan(plan)}
                            className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                              active
                                ? 'border-saffron-600 bg-saffron-50/70'
                                : 'border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <p className="text-xs font-semibold text-navy-900">{plan}</p>
                            <p className="text-sm font-bold text-saffron-700 mt-0.5 tabular-nums">
                              Pay exact {formatINR(amt)} now
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {bookingError && (
                    <p className="text-xs font-medium text-red-700">{bookingError}</p>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <Lock className="w-3.5 h-3.5 text-saffron-600" />
                      <span>Next: Scan QR code, enter paid amount &amp; upload screenshot</span>
                    </span>
                    <button
                      type="submit"
                      className="px-6 py-3 text-sm font-semibold text-white bg-saffron-600 hover:bg-saffron-700 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Proceed to Pay {formatINR(payableNow)}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Right 5 cols: Live Summary + Destination Callback Inquiry Form */}
            <div className="lg:col-span-5 space-y-6">
              {/* Live Quote Breakdown */}
              <div className="bg-navy-900 text-white rounded-2xl p-6 space-y-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-saffron-400">
                    Live Booking Summary
                  </p>
                  <h3 className="font-display text-lg font-semibold leading-snug">
                    {isPkgMode
                      ? activePackage.title
                      : `Custom ${destination} (${days}D/${Math.max(1, days - 1)}N)`}
                  </h3>
                  <p className="text-xs text-slate-300">
                    {travellers} {travellers === 1 ? 'Traveller' : 'Travellers'} ·{' '}
                    {stayTier} · {pickupCity}
                  </p>
                </div>

                <div className="border-t border-navy-800 pt-3 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-300">
                    <span>Package / Land Subtotal</span>
                    <span className="tabular-nums">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>GST (5%)</span>
                    <span className="tabular-nums">{formatINR(gstAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold text-white pt-2 border-t border-navy-800">
                    <span>Total Amount</span>
                    <span className="tabular-nums">{formatINR(totalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-saffron-400 font-semibold">
                    <span>Payable Now ({paymentPlan})</span>
                    <span className="tabular-nums">{formatINR(payableNow)}</span>
                  </div>
                  {balanceDue > 0 && (
                    <div className="flex justify-between text-slate-400">
                      <span>Balance due 7 days before departure</span>
                      <span className="tabular-nums">{formatINR(balanceDue)}</span>
                    </div>
                  )}
                </div>

                <div className="bg-navy-800/80 rounded-xl p-3 text-xs flex items-start gap-2.5 text-slate-200">
                  <ShieldCheck className="w-4 h-4 text-saffron-400 shrink-0 mt-0.5" />
                  <span>
                    Direct booking with our Noida Sector 76 travel desk ({COMPANY_INFO.phone}
                    ). Verified stays, transparent pricing, and 24/7 trip support.
                  </span>
                </div>
              </div>

              {/* Destination Quick Callback / Custom Quote Inquiry Form */}
              <form
                onSubmit={handleInquirySubmit}
                className="bg-navy-50/70 border border-slate-200 rounded-2xl p-6 space-y-3"
              >
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-saffron-700">
                    Need {info.shortLabel} Custom Quote?
                  </p>
                  <h3 className="font-display text-lg font-semibold text-navy-900">
                    Request {info.shortLabel} Callback
                  </h3>
                  <p className="text-xs text-slate-600">
                    Drop your number for a quick call from our Noida Sector 76 travel
                    desk ({COMPANY_INFO.phone}).
                  </p>
                </div>

                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={inqName}
                    onChange={(e) => setInqName(e.target.value)}
                    placeholder="Your full name *"
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                  />
                  <input
                    type="tel"
                    value={inqPhone}
                    onChange={(e) => setInqPhone(e.target.value)}
                    placeholder="10-digit mobile / WhatsApp *"
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                  />
                  <select
                    value={inqMonth}
                    onChange={(e) => setInqMonth(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                  >
                    <option>This Month</option>
                    <option>Next Month</option>
                    <option>Within 3 Months</option>
                    <option>Flexible Dates</option>
                  </select>
                </div>

                {inqError && (
                  <p className="text-xs font-medium text-red-700">{inqError}</p>
                )}
                {inqSuccess && (
                  <p className="text-xs font-medium text-saffron-700">
                    Callback request received for {info.shortLabel}! Our team will call
                    you shortly from {COMPANY_INFO.phone}.
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 text-sm font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg transition-colors cursor-pointer"
                >
                  Submit {info.shortLabel} Inquiry
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Destination Traveller Reviews */}
      {destReviews.length > 0 && (
        <section className="py-12 bg-white border-b border-slate-200">
          <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-saffron-700">
                Verified Guest Experiences
              </p>
              <h2 className="font-display text-2xl font-semibold text-navy-900 mt-1">
                Travellers Who Explored {info.shortLabel}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {destReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="border border-slate-200 rounded-2xl p-6 space-y-3 bg-navy-50/30"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-navy-900 text-sm">
                        {rev.authorName}
                      </p>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-saffron-600" />
                        <span>
                          {rev.authorCity} · {rev.travelMonth}
                        </span>
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-0.5 text-saffron-500">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="w-3.5 h-3.5 fill-saffron-500 text-saffron-500"
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-saffron-700">
                    {rev.packageTitle}
                  </p>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
