import { useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck, X } from 'lucide-react';
import { PICKUP_HUBS } from '../data/mokshaData';
import {
  BookingTarget,
  MerchantPaymentConfig,
  StayTier,
  TransportMode,
  TripBooking,
} from '../types/travel';
import { formatINR, generateBookingRef } from '../utils/formatters';
import { ExactPaymentCheckout } from './ExactPaymentCheckout';

interface BookingModalProps {
  target: BookingTarget | null;
  paymentConfig: MerchantPaymentConfig;
  onClose: () => void;
  onConfirmBooking: (booking: TripBooking) => void;
  onGoToMyTrips: () => void;
}

export function BookingModal({
  target,
  paymentConfig,
  onClose,
  onConfirmBooking,
  onGoToMyTrips,
}: BookingModalProps) {
  const isPackage = target?.type === 'package';
  const pkg = target?.type === 'package' ? target.pkg : null;
  const draft = target?.type === 'custom' ? target.draft : null;

  const [step, setStep] = useState<'details' | 'payment' | 'checkout' | 'confirmed'>(
    'details',
  );
  const [pendingRef] = useState<string>(() => generateBookingRef());
  const [travellers, setTravellers] = useState<number>(draft?.travellers ?? 2);
  const [startDate, setStartDate] = useState<string>(
    target?.type === 'package' && target.preselectedBatchDate
      ? target.preselectedBatchDate
      : '2027-02-14',
  );
  const [pickupCity, setPickupCity] = useState<string>(
    draft?.pickupCity ?? 'Delhi NCR',
  );
  const [stayTier, setStayTier] = useState<StayTier>(
    draft?.stayTier ?? '4-Star Heritage & Resort',
  );
  const [transport, setTransport] = useState<TransportMode>(
    draft?.transport ?? 'Private AC Innova Crysta',
  );
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');

  const [paymentPlan, setPaymentPlan] = useState<'30% Advance Reserve' | 'Full Payment'>(
    '30% Advance Reserve',
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [createdBooking, setCreatedBooking] = useState<TripBooking | null>(null);

  if (!target) return null;

  const destination = pkg ? pkg.destination : draft!.destination;
  const tripTitle = pkg
    ? pkg.title
    : `Custom ${draft!.destination} (${draft!.days}D/${Math.max(1, draft!.days - 1)}N)`;
  const days = pkg ? pkg.durationDays : draft!.days;
  const nights = pkg ? pkg.durationNights : Math.max(1, draft!.days - 1);

  const stayMultiplier =
    isPackage && stayTier === 'Luxury Retreat'
      ? 1.35
      : isPackage && stayTier === 'Boutique Homestay'
        ? 0.88
        : 1;

  const subtotal = pkg
    ? Math.round(pkg.basePricePerPerson * stayMultiplier * travellers)
    : draft!.subtotal;
  const gstAmount = Math.round(subtotal * 0.05);
  const totalAmount = subtotal + gstAmount;
  const payableNow =
    paymentPlan === 'Full Payment' ? totalAmount : Math.round(totalAmount * 0.3);
  const balanceDue = totalAmount - payableNow;

  const handleDetailsNext = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPhone = customerPhone.replace(/\D/g, '');
    if (!customerName.trim() || customerName.trim().length < 2) {
      setErrorMsg('Please enter the primary traveller full name.');
      return;
    }
    if (cleanedPhone.length < 10) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!customerEmail.includes('@') || !customerEmail.includes('.')) {
      setErrorMsg('Please enter a valid email address for your digital voucher.');
      return;
    }
    setErrorMsg('');
    setStep('payment');
  };

  const handleProceedToCheckout = () => {
    setErrorMsg('');
    setStep('checkout');
  };

  const handleVerifiedPaymentConfirm = (params: {
    paidAmount: number;
    transactionRef: string;
    paymentMethod: 'UPI';
    paymentScreenshotName: string;
    paymentScreenshotDataUrl: string;
  }) => {
    setErrorMsg('');
    const actualPaid = Math.min(totalAmount, Math.max(0, params.paidAmount));
    const actualBalance = Math.max(0, totalAmount - actualPaid);
    const isPaidInFull = actualBalance === 0;
    const newBooking: TripBooking = {
      bookingRef: pendingRef,
      createdAt: new Date().toISOString(),
      destination,
      tripTitle,
      sourceType:
        target.type === 'package' && target.preselectedBatchDate
          ? 'Fixed Departure'
          : isPackage
            ? 'Curated Package'
            : 'Custom Itinerary',
      startDate,
      days,
      nights,
      travellers,
      stayTier,
      transport,
      pickupCity,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim(),
      specialRequests: specialRequests.trim(),
      itinerary: pkg ? pkg.itinerary : draft!.itinerary,
      addons: draft ? draft.selectedActivityIds : [],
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
          label: `Confirm ${pickupCity} pickup point with coordinator`,
          checked: false,
        },
      ],
    };

    setCreatedBooking(newBooking);
    onConfirmBooking(newBooking);
    setStep('confirmed');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <p className="text-xs font-medium text-saffron-700">
              {step === 'details'
                ? 'Step 1 of 3 · Traveller Details'
                : step === 'payment'
                  ? 'Step 2 of 3 · Payment Schedule'
                  : step === 'checkout'
                    ? 'Step 3 of 3 · Scan QR & Upload Screenshot'
                    : 'Booking Confirmed'}
            </p>
            <h2
              id="booking-modal-title"
              className="font-display text-lg font-semibold text-navy-900 truncate"
            >
              {tripTitle}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close booking modal"
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {step === 'details' && (
            <form onSubmit={handleDetailsNext} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-navy-900">
                    Lead Traveller Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Rohan Verma"
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-navy-900">
                    10-Digit Mobile / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="e.g. 7352883580"
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Email for Digital Voucher *
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Departure Date / Batch
                  </label>
                  <input
                    type="text"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    placeholder="YYYY-MM-DD or batch date"
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Number of Travellers
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={travellers}
                    onChange={(e) =>
                      setTravellers(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Pickup City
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

                {isPackage && (
                  <>
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        Stay Preference
                      </label>
                      <select
                        value={stayTier}
                        onChange={(e) => setStayTier(e.target.value as StayTier)}
                        className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                      >
                        <option value="Boutique Homestay">Boutique Homestay (-12%)</option>
                        <option value="4-Star Heritage & Resort">
                          4-Star Heritage &amp; Resort (Standard)
                        </option>
                        <option value="Luxury Retreat">Luxury Retreat (+35%)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        Transport Mode
                      </label>
                      <select
                        value={transport}
                        onChange={(e) => setTransport(e.target.value as TransportMode)}
                        className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                      >
                        <option value="Private AC Innova Crysta">
                          Private AC Innova Crysta
                        </option>
                        <option value="AC Volvo + Local Cab">
                          AC Volvo + Local Cab
                        </option>
                        <option value="Train / Flight + Private Cab">
                          Train / Flight + Private Cab
                        </option>
                      </select>
                    </div>
                  </>
                )}
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Special Requests (Optional)
                </label>
                <textarea
                  rows={2}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="Jain meals, ground-floor room for seniors, anniversary cake, etc."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                />
              </div>

              {/* Price Summary Strip */}
              <div className="bg-navy-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between text-sm">
                <div>
                  <p className="text-xs text-slate-500">
                    Total for {travellers}{' '}
                    {travellers === 1 ? 'traveller' : 'travellers'} (incl. 5% GST)
                  </p>
                  <p className="font-display text-xl font-semibold text-navy-900 tabular-nums">
                    {formatINR(totalAmount)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">30% Advance Reserve</p>
                  <p className="text-sm font-semibold text-saffron-700 tabular-nums">
                    {formatINR(Math.round(totalAmount * 0.3))} now
                  </p>
                </div>
              </div>

              {errorMsg && <p className="text-xs font-medium text-red-700">{errorMsg}</p>}

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-saffron-600 rounded-lg hover:bg-saffron-700 transition-colors cursor-pointer"
                >
                  Continue to Payment
                </button>
              </div>
            </form>
          )}

          {step === 'payment' && (
            <div className="space-y-5">
              {/* Plan Selection */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-navy-900">
                  Choose Exact Payment Schedule
                </span>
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
                        className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-saffron-600 bg-saffron-50/60'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <p className="text-sm font-semibold text-navy-900">{plan}</p>
                        <p className="text-sm font-semibold text-saffron-700 mt-1 tabular-nums">
                          Pay {formatINR(amt)} today
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Breakdown */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5 text-xs sm:text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Base Package Subtotal</span>
                  <span className="tabular-nums">{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>GST (5%)</span>
                  <span className="tabular-nums">{formatINR(gstAmount)}</span>
                </div>
                <div className="flex justify-between font-semibold text-navy-900 pt-1.5 border-t border-slate-200">
                  <span>Exact Amount Payable Now</span>
                  <span className="text-saffron-700 tabular-nums">{formatINR(payableNow)}</span>
                </div>
                {balanceDue > 0 && (
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Balance due 7 days before departure</span>
                    <span className="tabular-nums">{formatINR(balanceDue)}</span>
                  </div>
                )}
              </div>

              {errorMsg && <p className="text-xs font-medium text-red-700">{errorMsg}</p>}

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setStep('details')}
                  className="px-4 py-2.5 text-sm font-medium text-navy-900 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleProceedToCheckout}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-saffron-600 rounded-lg hover:bg-saffron-700 transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>Proceed to Pay {formatINR(payableNow)}</span>
                </button>
              </div>
            </div>
          )}

          {step === 'checkout' && (
            <ExactPaymentCheckout
              bookingRef={pendingRef}
              tripTitle={tripTitle}
              customerName={customerName}
              exactAmount={payableNow}
              totalAmount={totalAmount}
              balanceDue={balanceDue}
              paymentPlan={paymentPlan}
              onBack={() => setStep('payment')}
              onVerifyAndConfirm={handleVerifiedPaymentConfirm}
            />
          )}

          {step === 'confirmed' && createdBooking && (
            <div className="text-center space-y-5 py-4">
              <CheckCircle2 className="w-12 h-12 text-saffron-600 mx-auto" />
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-saffron-700 font-mono">
                  BOOKING REF: {createdBooking.bookingRef}
                </p>
                <h3 className="font-display text-2xl font-semibold text-navy-900">
                  Your Moksha Gateways trip is confirmed!
                </h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  We have added this trip to your <strong>My Trips</strong> dashboard and
                  recorded your UTR on your digital voucher.
                </p>
              </div>

              <div className="bg-navy-50 border border-slate-200 rounded-xl p-4 text-left text-xs sm:text-sm space-y-1.5 max-w-md mx-auto">
                <p>
                  <strong className="text-navy-900">Trip:</strong>{' '}
                  {createdBooking.tripTitle}
                </p>
                <p>
                  <strong className="text-navy-900">Traveller:</strong>{' '}
                  {createdBooking.customerName} ({createdBooking.travellers} pax)
                </p>
                <p>
                  <strong className="text-navy-900">Paid:</strong>{' '}
                  <span className="tabular-nums">{formatINR(createdBooking.paidAmount)}</span>{' '}
                  via {createdBooking.paymentMethod}
                </p>
                {createdBooking.transactionRef && (
                  <p>
                    <strong className="text-navy-900">UTR / Ref:</strong>{' '}
                    <span className="font-mono text-navy-900">
                      {createdBooking.transactionRef}
                    </span>
                  </p>
                )}
                {createdBooking.balanceDue > 0 && (
                  <p>
                    <strong className="text-navy-900">Remaining Balance:</strong>{' '}
                    <span className="tabular-nums">
                      {formatINR(createdBooking.balanceDue)}
                    </span>
                  </p>
                )}
                <div className="pt-2 mt-2 border-t border-slate-200 flex items-center gap-2 text-xs text-emerald-700 font-semibold">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    Booking submitted to Moksha Gateways Desk for UTR verification &amp;
                    voucher dispatch.
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToMyTrips();
                  }}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-saffron-600 rounded-lg hover:bg-saffron-700 transition-colors cursor-pointer"
                >
                  Open My Trips Manager
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 text-sm font-medium text-navy-900 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
                >
                  Continue Browsing
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
