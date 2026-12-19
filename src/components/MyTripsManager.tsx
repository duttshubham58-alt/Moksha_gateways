import { useState } from 'react';
import { Calendar, Check, FileText, Plus } from 'lucide-react';
import { MerchantPaymentConfig, TripBooking } from '../types/travel';
import { formatINR, formatReadableDate } from '../utils/formatters';
import { ExactPaymentCheckout } from './ExactPaymentCheckout';

interface MyTripsManagerProps {
  bookings: TripBooking[];
  paymentConfig: MerchantPaymentConfig;
  onToggleChecklistItem: (bookingRef: string, itemId: string) => void;
  onAddChecklistItem: (bookingRef: string, label: string) => void;
  onPayRemainingBalance: (
    bookingRef: string,
    transactionRef: string,
    paymentMethod: 'UPI' | 'Bank Transfer',
    paymentScreenshotName?: string,
    paymentScreenshotDataUrl?: string,
  ) => void;
  onRescheduleDate: (bookingRef: string, newDate: string) => void;
  onScrollToPackages: () => void;
}

export function MyTripsManager({
  bookings,
  paymentConfig,
  onToggleChecklistItem,
  onAddChecklistItem,
  onPayRemainingBalance,
  onRescheduleDate,
  onScrollToPackages,
}: MyTripsManagerProps) {
  const [newChecklistInput, setNewChecklistInput] = useState<Record<string, string>>({});
  const [expandedVoucherRef, setExpandedVoucherRef] = useState<string | null>(null);
  const [rescheduleRef, setRescheduleRef] = useState<string | null>(null);
  const [payingBalanceRef, setPayingBalanceRef] = useState<string | null>(null);
  const [newDateVal, setNewDateVal] = useState<string>('2027-02-20');

  const handleAddChecklist = (e: React.FormEvent, bookingRef: string) => {
    e.preventDefault();
    const val = (newChecklistInput[bookingRef] || '').trim();
    if (!val) return;
    onAddChecklistItem(bookingRef, val);
    setNewChecklistInput((prev) => ({ ...prev, [bookingRef]: '' }));
  };

  return (
    <section id="my-trips" className="py-16 sm:py-20 bg-navy-50/50 border-b border-slate-200">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-sm font-medium text-saffron-700">My Trips Manager</p>
            <h2
              className="font-display text-2xl sm:text-3xl font-semibold text-navy-900 tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Manage vouchers, pre-trip checklists &amp; balance payments
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Every package or custom itinerary you reserve appears here automatically.
            </p>
          </div>
        </div>

        {bookings.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-4">
            <p className="font-display text-lg font-semibold text-navy-900">
              No trips reserved yet
            </p>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Browse curated domestic packages or build a custom route to see your digital
              itinerary and checklist here.
            </p>
            <button
              type="button"
              onClick={onScrollToPackages}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-saffron-600 rounded-lg hover:bg-saffron-700 transition-colors cursor-pointer"
            >
              Browse Packages
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {bookings.map((booking) => {
              const voucherOpen = expandedVoucherRef === booking.bookingRef;
              const rescheduleOpen = rescheduleRef === booking.bookingRef;

              return (
                <article
                  key={booking.bookingRef}
                  className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6"
                >
                  {/* Top Summary */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-saffron-700">
                          {booking.bookingRef}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{booking.sourceType}</span>
                        <span aria-hidden="true">·</span>
                        <span>{booking.destination}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-700">
                          {booking.paymentStatus}
                        </span>
                      </div>

                      <h3 className="font-display text-xl font-semibold text-slate-900">
                        {booking.tripTitle}
                      </h3>

                      <p className="text-xs sm:text-sm text-slate-600">
                        Departure:{' '}
                        <strong className="text-slate-900">
                          {formatReadableDate(booking.startDate)}
                        </strong>{' '}
                        · {booking.days} Days / {booking.nights} Nights ·{' '}
                        {booking.travellers}{' '}
                        {booking.travellers === 1 ? 'Traveller' : 'Travellers'} · Pickup:{' '}
                        {booking.pickupCity}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedVoucherRef(voucherOpen ? null : booking.bookingRef)
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{voucherOpen ? 'Hide Voucher' : 'View Voucher'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleRef(rescheduleOpen ? null : booking.bookingRef);
                          setNewDateVal(booking.startDate);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Reschedule</span>
                      </button>

                      {booking.balanceDue > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setPayingBalanceRef(
                              payingBalanceRef === booking.bookingRef
                                ? null
                                : booking.bookingRef,
                            )
                          }
                          className="px-4 py-2 text-xs font-semibold text-white bg-saffron-600 rounded-lg hover:bg-saffron-700 transition-colors cursor-pointer tabular-nums"
                        >
                          {payingBalanceRef === booking.bookingRef
                            ? 'Close Payment'
                            : `Pay Balance (${formatINR(booking.balanceDue)})`}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Exact Balance Payment Checkout */}
                  {payingBalanceRef === booking.bookingRef && booking.balanceDue > 0 && (
                    <div className="bg-navy-50/40 border border-slate-200 rounded-2xl p-5">
                      <ExactPaymentCheckout
                        bookingRef={`${booking.bookingRef}-BAL`}
                        tripTitle={`${booking.tripTitle} (Balance)`}
                        customerName={booking.customerName}
                        exactAmount={booking.balanceDue}
                        totalAmount={booking.totalAmount}
                        balanceDue={0}
                        paymentPlan="Full Payment"
                        onBack={() => setPayingBalanceRef(null)}
                        onVerifyAndConfirm={({
                          transactionRef,
                          paymentMethod,
                          paymentScreenshotName,
                          paymentScreenshotDataUrl,
                        }) => {
                          onPayRemainingBalance(
                            booking.bookingRef,
                            transactionRef,
                            paymentMethod,
                            paymentScreenshotName,
                            paymentScreenshotDataUrl,
                          );
                          setPayingBalanceRef(null);
                        }}
                      />
                    </div>
                  )}

                  {/* Reschedule inline box */}
                  {rescheduleOpen && (
                    <div className="bg-navy-50/50 border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <label
                          htmlFor={`resched-${booking.bookingRef}`}
                          className="text-xs font-semibold text-navy-900"
                        >
                          Select New Departure Date:
                        </label>
                        <input
                          id={`resched-${booking.bookingRef}`}
                          type="date"
                          value={newDateVal}
                          onChange={(e) => setNewDateVal(e.target.value)}
                          className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onRescheduleDate(booking.bookingRef, newDateVal);
                            setRescheduleRef(null);
                          }}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer"
                        >
                          Save Date
                        </button>
                        <button
                          type="button"
                          onClick={() => setRescheduleRef(null)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Voucher View */}
                  {voucherOpen && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                        <div>
                          <span className="text-slate-500 block">Primary Guest</span>
                          <span className="font-semibold text-slate-900">
                            {booking.customerName} ({booking.customerPhone})
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Stay &amp; Transport</span>
                          <span className="font-semibold text-slate-900">
                            {booking.stayTier} · {booking.transport}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Financial Summary</span>
                          <span className="font-semibold text-slate-900 tabular-nums">
                            Paid {formatINR(booking.paidAmount)} / Total{' '}
                            {formatINR(booking.totalAmount)}
                          </span>
                        </div>
                      </div>

                      {booking.paymentScreenshotDataUrl && (
                        <div className="border-t border-slate-200 pt-3 flex items-center gap-3">
                          <img
                            src={booking.paymentScreenshotDataUrl}
                            alt="Uploaded payment screenshot"
                            className="w-16 h-16 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                          />
                          <div className="text-xs">
                            <p className="font-semibold text-navy-900">
                              Payment Screenshot Attached
                            </p>
                            <p className="text-slate-500">
                              {booking.paymentScreenshotName || 'payment-screenshot.jpg'}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="border-t border-slate-200 pt-3 space-y-2">
                        <p className="text-xs font-semibold text-slate-800">
                          Confirmed Day-by-Day Route
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                          {booking.itinerary.map((d) => (
                            <div
                              key={d.day}
                              className="bg-white border border-slate-200 rounded-lg p-3"
                            >
                              <p className="font-semibold text-slate-900">
                                Day {d.day}: {d.title}
                              </p>
                              <p className="text-slate-500 mt-0.5">
                                {d.location} · Stay: {d.stay}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Pre-trip Checklist */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-slate-800">
                        Pre-Trip Readiness Checklist
                      </p>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {booking.checklist.filter((c) => c.checked).length} /{' '}
                        {booking.checklist.length} completed
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {booking.checklist.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            onToggleChecklistItem(booking.bookingRef, item.id)
                          }
                          className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                            item.checked
                              ? 'border-saffron-500/40 bg-saffron-50/60 text-slate-500 line-through'
                              : 'border-slate-200 bg-white text-navy-900 hover:border-slate-300'
                          }`}
                        >
                          <span
                            className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              item.checked
                                ? 'bg-saffron-600 border-saffron-600 text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {item.checked && <Check className="w-3 h-3" />}
                          </span>
                          <span className="text-xs leading-snug">{item.label}</span>
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => handleAddChecklist(e, booking.bookingRef)}
                      className="flex gap-2 pt-1 max-w-md"
                    >
                      <input
                        type="text"
                        value={newChecklistInput[booking.bookingRef] || ''}
                        onChange={(e) =>
                          setNewChecklistInput((prev) => ({
                            ...prev,
                            [booking.bookingRef]: e.target.value,
                          }))
                        }
                        placeholder="Add reminder (e.g. Carry power bank, offline map)"
                        className="flex-1 h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 px-3.5 h-9 text-xs font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add</span>
                      </button>
                    </form>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
