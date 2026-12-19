import { Check, Minus, Plus, Calendar, ArrowRight } from 'lucide-react';
import {
  DESTINATIONS,
  PICKUP_HUBS,
  STAY_TIER_PRICING,
  TRANSPORT_PRICING,
} from '../data/mokshaData';
import {
  CustomTripDraft,
  DestinationKey,
  StayTier,
  TransportMode,
} from '../types/travel';
import { formatINR } from '../utils/formatters';

interface CustomTripPlannerProps {
  draft: CustomTripDraft;
  onUpdateDraft: (params: {
    destination: DestinationKey;
    days: number;
    travellers: number;
    stayTier: StayTier;
    transport: TransportMode;
    pickupCity: string;
    selectedActivityIds: string[];
  }) => void;
  onProceedToBooking: (draft: CustomTripDraft) => void;
}

const DESTINATION_OPTIONS = Object.keys(DESTINATIONS) as DestinationKey[];
const STAY_TIERS = Object.keys(STAY_TIER_PRICING) as StayTier[];
const TRANSPORT_OPTIONS = Object.keys(TRANSPORT_PRICING) as TransportMode[];

export function CustomTripPlanner({
  draft,
  onUpdateDraft,
  onProceedToBooking,
}: CustomTripPlannerProps) {
  const destInfo = DESTINATIONS[draft.destination];
  const nights = Math.max(1, draft.days - 1);

  const updateField = (
    partial: Partial<{
      destination: DestinationKey;
      days: number;
      travellers: number;
      stayTier: StayTier;
      transport: TransportMode;
      pickupCity: string;
      selectedActivityIds: string[];
    }>,
  ) => {
    const nextDest = partial.destination ?? draft.destination;
    const nextActivityIds =
      partial.destination && partial.destination !== draft.destination
        ? DESTINATIONS[partial.destination].popularActivities
            .slice(0, 2)
            .map((a) => a.id)
        : partial.selectedActivityIds ?? draft.selectedActivityIds;

    onUpdateDraft({
      destination: nextDest,
      days: partial.days ?? draft.days,
      travellers: partial.travellers ?? draft.travellers,
      stayTier: partial.stayTier ?? draft.stayTier,
      transport: partial.transport ?? draft.transport,
      pickupCity: partial.pickupCity ?? draft.pickupCity,
      selectedActivityIds: nextActivityIds,
    });
  };

  const toggleActivity = (actId: string) => {
    const exists = draft.selectedActivityIds.includes(actId);
    const next = exists
      ? draft.selectedActivityIds.filter((id) => id !== actId)
      : [...draft.selectedActivityIds, actId];
    updateField({ selectedActivityIds: next });
  };

  return (
    <section id="planner" className="py-16 sm:py-20 bg-navy-50/50 border-b border-slate-200">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
        {/* Heading */}
        <div className="space-y-2 max-w-2xl">
          <p className="text-sm font-medium text-saffron-700">
            Custom Domestic Itinerary Planner
          </p>
          <h2
            className="font-display text-2xl sm:text-3xl font-semibold text-navy-900 tracking-tight"
            style={{ textWrap: 'balance' }}
          >
            Tailor your own route, stays &amp; activities with instant INR pricing
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Pick your destination, stay category, transport, and experiences. Review the
            auto-generated day plan and lock your trip with 30% advance.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Configurator */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-7">
            {/* Step 1: Destination & Pickup */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="planner-destination"
                  className="block text-xs font-semibold text-navy-900"
                >
                  01. Select Region / State
                </label>
                <select
                  id="planner-destination"
                  value={draft.destination}
                  onChange={(e) =>
                    updateField({ destination: e.target.value as DestinationKey })
                  }
                  className="w-full h-11 px-3 text-sm bg-white border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:ring-2 focus:ring-saffron-500"
                >
                  {DESTINATION_OPTIONS.map((dest) => (
                    <option key={dest} value={dest}>
                      {dest}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="planner-hub"
                  className="block text-xs font-semibold text-navy-900"
                >
                  02. Departure / Pickup Hub
                </label>
                <select
                  id="planner-hub"
                  value={draft.pickupCity}
                  onChange={(e) => updateField({ pickupCity: e.target.value })}
                  className="w-full h-11 px-3 text-sm bg-white border border-slate-300 rounded-lg text-navy-900 focus:outline-none focus:ring-2 focus:ring-saffron-500"
                >
                  {PICKUP_HUBS.map((hub) => (
                    <option key={hub} value={hub}>
                      {hub}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Step 2: Days & Travellers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="planner-days" className="font-semibold text-navy-900">
                    03. Trip Duration
                  </label>
                  <span className="font-semibold text-saffron-700 tabular-nums">
                    {draft.days} Days / {nights} Nights
                  </span>
                </div>
                <input
                  id="planner-days"
                  type="range"
                  min={3}
                  max={12}
                  value={draft.days}
                  onChange={(e) => updateField({ days: Number(e.target.value) })}
                  className="w-full accent-saffron-600 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
                  <span>3 Days</span>
                  <span>7 Days</span>
                  <span>12 Days</span>
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-700">
                  04. Number of Travellers
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Decrease travellers"
                    onClick={() =>
                      updateField({ travellers: Math.max(1, draft.travellers - 1) })
                    }
                    className="w-10 h-10 rounded-lg border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="min-w-[80px] text-center text-sm font-semibold text-slate-900 tabular-nums">
                    {draft.travellers}{' '}
                    {draft.travellers === 1 ? 'Traveller' : 'Travellers'}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase travellers"
                    onClick={() =>
                      updateField({ travellers: Math.min(16, draft.travellers + 1) })
                    }
                    className="w-10 h-10 rounded-lg border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Step 3: Stay Tier */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <span className="block text-xs font-semibold text-slate-700">
                05. Stay Category
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {STAY_TIERS.map((tier) => {
                  const selected = draft.stayTier === tier;
                  const meta = STAY_TIER_PRICING[tier];
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => updateField({ stayTier: tier })}
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-saffron-600 bg-saffron-50/60'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <p className="text-sm font-semibold text-navy-900">{tier}</p>
                      <p className="text-xs font-semibold text-saffron-700 mt-1 tabular-nums">
                        {formatINR(meta.nightlyPerPerson)} /person/night
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1.5 leading-snug">
                        {meta.note}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 4: Transport */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <span className="block text-xs font-semibold text-navy-900">
                06. Transport &amp; Local Transfers
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {TRANSPORT_OPTIONS.map((mode) => {
                  const selected = draft.transport === mode;
                  const meta = TRANSPORT_PRICING[mode];
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateField({ transport: mode })}
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-saffron-600 bg-saffron-50/60'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <p className="text-sm font-semibold text-navy-900">{mode}</p>
                      <p className="text-xs font-semibold text-saffron-700 mt-1 tabular-nums">
                        {formatINR(meta.dailyGroupCost)} /day (group)
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1.5 leading-snug">
                        {meta.note}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 5: Experiences */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-navy-900">
                  07. Optional Curated Experiences in {draft.destination}
                </span>
                <span className="text-xs text-slate-500 tabular-nums">
                  {draft.selectedActivityIds.length} selected
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {destInfo.popularActivities.map((act) => {
                  const checked = draft.selectedActivityIds.includes(act.id);
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => toggleActivity(act.id)}
                      className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-colors cursor-pointer ${
                        checked
                          ? 'border-saffron-600 bg-saffron-50/50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-saffron-600 border-saffron-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-xs font-semibold text-navy-900 leading-snug">
                          {act.title}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {act.location} · {act.duration} ·{' '}
                          <span className="font-semibold text-navy-900 tabular-nums">
                            {formatINR(act.costPerPerson)}/person
                          </span>
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Live Quote & Day Preview */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
            <div className="space-y-1 border-b border-slate-100 pb-4">
              <p className="text-xs font-medium text-saffron-700">
                Live Custom Quote · {draft.destination}
              </p>
              <h3 className="font-display text-xl font-semibold text-navy-900">
                {draft.days} Days / {nights} Nights from {draft.pickupCity}
              </h3>
              <p className="text-xs text-slate-500">
                {draft.travellers} {draft.travellers === 1 ? 'Traveller' : 'Travellers'} ·{' '}
                {draft.stayTier} · {draft.transport}
              </p>
            </div>

            {/* Itemized Breakdown */}
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <span>
                  Accommodation ({nights}N × {draft.travellers} pax)
                </span>
                <span className="font-medium text-navy-900 tabular-nums">
                  {formatINR(
                    STAY_TIER_PRICING[draft.stayTier].nightlyPerPerson *
                      nights *
                      draft.travellers,
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Transport ({draft.days} days group vehicle)</span>
                <span className="font-medium text-navy-900 tabular-nums">
                  {formatINR(
                    TRANSPORT_PRICING[draft.transport].dailyGroupCost * draft.days,
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>
                  Experiences ({draft.selectedActivityIds.length} added)
                </span>
                <span className="font-medium text-navy-900 tabular-nums">
                  {formatINR(
                    draft.subtotal -
                      STAY_TIER_PRICING[draft.stayTier].nightlyPerPerson *
                        nights *
                        draft.travellers -
                      TRANSPORT_PRICING[draft.transport].dailyGroupCost * draft.days,
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>GST (5%)</span>
                <span className="font-medium text-navy-900 tabular-nums">
                  {formatINR(draft.gstAmount)}
                </span>
              </div>
            </div>

            <div className="bg-navy-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4">
              <div>
                <span className="text-xs text-slate-500 block">Estimated Total (incl. GST)</span>
                <span className="font-display text-2xl font-semibold text-navy-900 tabular-nums">
                  {formatINR(draft.totalPrice)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-500 block">Per Person</span>
                <span className="text-base font-semibold text-saffron-700 tabular-nums">
                  {formatINR(draft.perPersonPrice)}
                </span>
              </div>
            </div>

            {/* Draft Itinerary Outline */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-navy-900">
                <Calendar className="w-3.5 h-3.5 text-saffron-600" aria-hidden="true" />
                <span>Day-by-Day Outline Preview</span>
              </div>
              <div className="max-h-56 overflow-y-auto pr-1 divide-y divide-slate-100 border border-slate-100 rounded-xl px-3">
                {draft.itinerary.map((day) => (
                  <div key={day.day} className="py-2.5 text-xs space-y-0.5">
                    <p className="font-semibold text-navy-900">
                      Day {day.day}: {day.title}
                    </p>
                    <p className="text-slate-500">
                      {day.location} · {day.meals}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onProceedToBooking(draft)}
              className="w-full py-3.5 px-5 text-sm font-semibold text-white bg-saffron-600 rounded-xl hover:bg-saffron-700 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Proceed to Book Custom Trip</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
