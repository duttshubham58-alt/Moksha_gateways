import { ArrowRight, Calendar, Clock } from 'lucide-react';
import { DEPARTURE_BATCHES, DESTINATIONS, TOUR_PACKAGES } from '../data/mokshaData';
import { DepartureBatch, DestinationKey, TourPackage } from '../types/travel';
import { formatINR } from '../utils/formatters';

interface DestinationExplorerProps {
  activeDest: DestinationKey;
  onReserveBatch: (pkg: TourPackage, batchDate: string) => void;
  onCustomizeDestination: (dest: DestinationKey) => void;
}

export function DestinationExplorer({
  activeDest,
  onReserveBatch,
  onCustomizeDestination,
}: DestinationExplorerProps) {
  const info = DESTINATIONS[activeDest];
  const matchingBatches: DepartureBatch[] = DEPARTURE_BATCHES.filter(
    (b) => b.destination === activeDest,
  );
  const displayBatches =
    matchingBatches.length > 0 ? matchingBatches : DEPARTURE_BATCHES;

  const handleBatchReserve = (batch: DepartureBatch) => {
    const pkg = TOUR_PACKAGES.find((p) => p.id === batch.packageId);
    if (pkg) {
      onReserveBatch(pkg, batch.dateRange);
    }
  };

  return (
    <section id="departures" className="py-12 sm:py-16 bg-navy-50/50 border-b border-slate-200">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Upcoming Fixed Departures */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-navy-900">
                  Upcoming Fixed Departures
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Confirmed small-group dates with trip coordinator &amp; verified stays
                </p>
              </div>
              <button
                type="button"
                onClick={() => onCustomizeDestination(activeDest)}
                className="text-xs font-semibold text-saffron-700 hover:underline cursor-pointer whitespace-nowrap"
              >
                Need private dates?
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {displayBatches.map((batch) => (
                <div
                  key={batch.id}
                  className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Calendar className="w-3.5 h-3.5 text-saffron-600" aria-hidden="true" />
                      <span className="font-medium text-navy-900">{batch.dateRange}</span>
                      <span aria-hidden="true">·</span>
                      <span>{batch.destination}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-saffron-700 font-semibold tabular-nums">
                        {batch.seatsLeft} seats left
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-navy-900">{batch.route}</p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    <span className="text-sm font-semibold text-navy-900 tabular-nums">
                      {formatINR(batch.pricePerPerson)}
                      <span className="text-xs font-normal text-slate-500"> /person</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleBatchReserve(batch)}
                      className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>Reserve Seat</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Popular Experiences in Selected Destination */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-navy-900">
                  Top Experiences in {info.shortLabel}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Included in itineraries or addable inside the Custom Trip Planner
                </p>
              </div>
              <button
                type="button"
                onClick={() => onCustomizeDestination(activeDest)}
                className="px-3.5 py-1.5 text-xs font-semibold text-saffron-700 bg-saffron-50 border border-saffron-100 rounded-lg hover:bg-saffron-100 cursor-pointer whitespace-nowrap"
              >
                Add in Planner
              </button>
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
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {act.duration}
                      </span>
                      <span aria-hidden="true">·</span>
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
      </div>
    </section>
  );
}
