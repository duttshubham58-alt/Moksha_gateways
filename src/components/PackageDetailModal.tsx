import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, MapPin, Star, X } from 'lucide-react';
import { TourPackage, TravellerReview } from '../types/travel';
import { formatINR } from '../utils/formatters';
import { ResilientImage } from './ResilientImage';

interface PackageDetailModalProps {
  pkg: TourPackage | null;
  reviews: TravellerReview[];
  onClose: () => void;
  onBookPackage: (pkg: TourPackage) => void;
  onCustomizePackage: (pkg: TourPackage) => void;
}

export function PackageDetailModal({
  pkg,
  reviews,
  onClose,
  onBookPackage,
  onCustomizePackage,
}: PackageDetailModalProps) {
  const [expandedDay, setExpandedDay] = useState<number>(1);

  if (!pkg) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pkg-modal-title"
      className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Top Bar */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <p className="text-xs font-medium text-saffron-700 truncate">
              {pkg.destination} · {pkg.durationDays} Days / {pkg.durationNights} Nights ·{' '}
              {pkg.bestSeason}
            </p>
            <h2
              id="pkg-modal-title"
              className="font-display text-lg sm:text-xl font-semibold text-navy-900 truncate"
            >
              {pkg.title}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close package details"
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-6 space-y-8 flex-1">
          {/* Top Overview */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
            <div className="md:col-span-5 rounded-xl overflow-hidden bg-slate-100 aspect-[4/3]">
              <ResilientImage src={pkg.image} alt={pkg.title} fallbackLabel={pkg.title} />
            </div>

            <div className="md:col-span-7 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <p className="text-sm text-slate-600 leading-relaxed">{pkg.subtitle}</p>
                <div className="flex items-start gap-2 text-xs text-slate-600 bg-navy-50 border border-slate-200 rounded-lg p-3">
                  <MapPin className="w-4 h-4 text-saffron-600 shrink-0 mt-0.5" />
                  <span>{pkg.routeSummary}</span>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-navy-900">Trip Highlights</p>
                  <ul className="space-y-1.5">
                    {pkg.highlights.map((h) => (
                      <li
                        key={h}
                        className="flex items-start gap-2 text-xs sm:text-sm text-slate-700"
                      >
                        <Check className="w-4 h-4 text-saffron-600 shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Day-by-Day Itinerary */}
          <div className="space-y-3">
            <h3 className="font-display text-lg font-semibold text-navy-900">
              Day-by-Day Itinerary
            </h3>
            <div className="border border-slate-200 rounded-xl divide-y divide-slate-200">
              {pkg.itinerary.map((day) => {
                const isOpen = expandedDay === day.day;
                return (
                  <div key={day.day}>
                    <button
                      type="button"
                      onClick={() => setExpandedDay(isOpen ? 0 : day.day)}
                      className="w-full px-4 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <div>
                        <span className="text-xs font-semibold text-saffron-700">
                          Day {day.day} · {day.location}
                        </span>
                        <p className="text-sm font-semibold text-navy-900 mt-0.5">
                          {day.title}
                        </p>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="px-4 pb-4 pt-1 bg-slate-50/70 space-y-2 text-xs sm:text-sm text-slate-600">
                        <p>
                          <strong className="text-slate-800">Morning:</strong> {day.morning}
                        </p>
                        <p>
                          <strong className="text-slate-800">Afternoon:</strong>{' '}
                          {day.afternoon}
                        </p>
                        <p>
                          <strong className="text-slate-800">Evening:</strong> {day.evening}
                        </p>
                        <p className="pt-1 text-xs text-slate-500">
                          Stay: <span className="text-slate-800 font-medium">{day.stay}</span>{' '}
                          · Meals:{' '}
                          <span className="text-slate-800 font-medium">{day.meals}</span>
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Inclusions & Exclusions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
              <p className="text-xs font-semibold text-slate-900">What is Included</p>
              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600">
                {pkg.inclusions.map((inc) => (
                  <li key={inc} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-saffron-600 shrink-0 mt-1" />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
              <p className="text-xs font-semibold text-navy-900">Exclusions</p>
              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600 list-disc pl-4">
                {pkg.exclusions.map((exc) => (
                  <li key={exc}>{exc}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Regional Reviews */}
          {reviews.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-display text-base font-semibold text-navy-900">
                Recent Traveller Notes ({pkg.destination})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {reviews.slice(0, 2).map((rev) => (
                  <div
                    key={rev.id}
                    className="border border-slate-200 rounded-xl p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-navy-900">
                        {rev.authorName} · {rev.authorCity}
                      </span>
                      <span className="inline-flex items-center gap-1 text-saffron-700 font-medium tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-saffron-500 text-saffron-500" />
                        {rev.rating}.0
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer CTA */}
        <div className="px-6 py-4 border-t border-slate-200 bg-navy-50 flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div>
            <span className="text-xs text-slate-500 block">Package Price</span>
            <span className="font-display text-xl font-semibold text-navy-900 tabular-nums">
              {formatINR(pkg.basePricePerPerson)}
            </span>
            <span className="text-xs text-slate-500"> /person + 5% GST</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onCustomizePackage(pkg)}
              className="px-4 py-2.5 text-xs sm:text-sm font-medium text-navy-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              Customize in Planner
            </button>
            <button
              type="button"
              onClick={() => onBookPackage(pkg)}
              className="px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-saffron-600 rounded-lg hover:bg-saffron-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              Book This Package
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
