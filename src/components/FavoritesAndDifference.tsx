import { useState } from 'react';
import { BedDouble, Check, Compass, FileCheck2, ShieldCheck } from 'lucide-react';
import { TOUR_PACKAGES } from '../data/mokshaData';
import { TourPackage } from '../types/travel';
import { formatINR } from '../utils/formatters';
import { ResilientImage } from './ResilientImage';

interface FavoritesAndDifferenceProps {
  onViewPackage: (pkg: TourPackage) => void;
  onBookPackage: (pkg: TourPackage) => void;
  onOpenPlanner: () => void;
}

type DurationFilter = 'All' | '2N/3D' | '3N/4D' | '5N/6D';
type BudgetFilter = 'Under ₹10K' | '₹10K – ₹25K' | '₹25K+';

const DIFFERENCE_ITEMS = [
  {
    id: 'queue',
    title: 'The Queue Ends Here',
    description:
      'We handle inner-line permits, safari slots, and verified cab coordination—so you save your energy for the views.',
    image: '/src/assets/images/hero_india_himalayas_1797525072284.jpg',
    cardTitle: 'Leave the logistics to us',
    perks: ['Permits & Safaris Sorted', 'Verified Hill Drivers', 'Ready to Travel'],
    icon: FileCheck2,
  },
  {
    id: 'hotels',
    title: "Hotels You'll Actually Talk About",
    description:
      'Not just places to sleep. Handpicked riverside cottages, heritage havelis, and houseboats mornings begin with.',
    image: '/src/assets/images/dest_rajasthan_heritage_1797525073430.jpg',
    cardTitle: 'Curated boutique stays across India',
    perks: ['Inspected Properties', 'Daily Breakfast Included', 'Scenic Locations'],
    icon: BedDouble,
  },
  {
    id: 'pricing',
    title: 'Transparent INR Pricing Always',
    description:
      'Every quote itemizes stay, driver allowance, tolls, and 5% GST clearly upfront with flexible 25% advance locking.',
    image: '/src/assets/images/dest_udaipur_lake_1797691966062.jpg',
    cardTitle: 'Zero hidden fees on the road',
    perks: ['25% Advance Reserve', 'All State Tolls Covered', 'Clear GST Invoice'],
    icon: ShieldCheck,
  },
];

export function FavoritesAndDifference({
  onViewPackage,
  onBookPackage,
  onOpenPlanner,
}: FavoritesAndDifferenceProps) {
  const [durationFilter, setDurationFilter] = useState<DurationFilter>('All');
  const [budgetFilter, setBudgetFilter] = useState<BudgetFilter>('Under ₹10K');
  const [activeDiffId, setActiveDiffId] = useState<string>('queue');

  const durationPackages = TOUR_PACKAGES.filter((pkg) => {
    if (durationFilter === 'All') return true;
    return `${pkg.durationNights}N/${pkg.durationDays}D` === durationFilter;
  }).slice(0, 4);

  const budgetPackages = TOUR_PACKAGES.filter((pkg) => {
    if (budgetFilter === 'Under ₹10K') return pkg.basePricePerPerson <= 10000;
    if (budgetFilter === '₹10K – ₹25K') {
      return pkg.basePricePerPerson > 10000 && pkg.basePricePerPerson <= 25000;
    }
    return pkg.basePricePerPerson > 25000;
  }).slice(0, 4);

  const activeDiff =
    DIFFERENCE_ITEMS.find((d) => d.id === activeDiffId) ?? DIFFERENCE_ITEMS[0];

  return (
    <div className="bg-white border-b border-slate-200">
      {/* Section 1: Traveler Favorites (Duration Filter) */}
      <section className="py-12 sm:py-16 border-b border-slate-100">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-saffron-700">
                Traveler Favorites
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-navy-900 tracking-tight">
                The Trips You&apos;ll Wish You&apos;d Taken Sooner
              </h2>
              <p className="text-sm text-slate-600">
                Every itinerary here has earned its place through unforgettable memories —
                not marketing.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {(['All', '2N/3D', '3N/4D', '5N/6D'] as DurationFilter[]).map((dur) => {
                const active = durationFilter === dur;
                return (
                  <button
                    key={dur}
                    type="button"
                    onClick={() => setDurationFilter(dur)}
                    className={`px-4 py-1.5 text-xs font-semibold rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-navy-900 text-white border-navy-900'
                        : 'bg-white text-navy-900 border-slate-200 hover:border-saffron-500'
                    }`}
                  >
                    {dur}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {durationPackages.map((pkg) => (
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
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950/70 via-transparent to-transparent" />
                    <span className="absolute bottom-2.5 left-3 font-display text-lg font-semibold text-white drop-shadow-sm">
                      {pkg.storyTag}
                    </span>
                  </div>

                  <div className="p-4 space-y-2.5">
                    <h3
                      onClick={() => onViewPackage(pkg)}
                      className="text-sm font-semibold text-navy-900 leading-snug line-clamp-2 cursor-pointer hover:text-saffron-700"
                    >
                      {pkg.title}
                    </h3>

                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-saffron-700 tabular-nums">
                        From {formatINR(pkg.basePricePerPerson)}
                      </span>
                      <span className="text-slate-500 font-medium tabular-nums">
                        {pkg.durationNights}N/{pkg.durationDays}D
                      </span>
                    </div>

                    <ul className="space-y-1 pt-1 border-t border-slate-100">
                      {pkg.highlights.slice(0, 3).map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-1.5 text-[11px] text-slate-600"
                        >
                          <Check className="w-3.5 h-3.5 text-saffron-600 shrink-0 mt-0.5" />
                          <span className="line-clamp-1">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1">
                  <button
                    type="button"
                    onClick={() => onViewPackage(pkg)}
                    className="w-full py-2.5 text-xs font-semibold text-white bg-saffron-600 hover:bg-saffron-700 rounded-full transition-colors cursor-pointer"
                  >
                    Explore Package
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 2: Luxury Looks Different for Everyone (Budget Match) */}
      <section className="py-12 sm:py-16 border-b border-slate-100">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-saffron-700">
                Find Your Perfect Match
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-navy-900 tracking-tight">
                Comfort Looks Different for Everyone
              </h2>
              <p className="text-sm text-slate-600">
                Choose the budget that feels right. We&apos;ll craft a domestic journey
                that feels unforgettable.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {(['Under ₹10K', '₹10K – ₹25K', '₹25K+'] as BudgetFilter[]).map((b) => {
                const active = budgetFilter === b;
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBudgetFilter(b)}
                    className={`px-4 py-1.5 text-xs font-semibold rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-navy-900 text-white border-navy-900'
                        : 'bg-white text-navy-900 border-slate-200 hover:border-saffron-500'
                    }`}
                  >
                    {b}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {budgetPackages.map((pkg) => (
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
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950/70 via-transparent to-transparent" />
                    <span className="absolute bottom-2.5 left-3 font-display text-lg font-semibold text-white drop-shadow-sm">
                      {pkg.destination}
                    </span>
                  </div>

                  <div className="p-4 space-y-2.5">
                    <h3
                      onClick={() => onViewPackage(pkg)}
                      className="text-sm font-semibold text-navy-900 leading-snug line-clamp-2 cursor-pointer hover:text-saffron-700"
                    >
                      {pkg.title}
                    </h3>

                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-saffron-700 tabular-nums">
                        From {formatINR(pkg.basePricePerPerson)}
                      </span>
                      <span className="text-slate-500 font-medium tabular-nums">
                        {pkg.durationNights}N/{pkg.durationDays}D
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2 pt-1 border-t border-slate-100">
                      {pkg.routeSummary}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1">
                  <button
                    type="button"
                    onClick={() => onBookPackage(pkg)}
                    className="w-full py-2.5 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-full transition-colors cursor-pointer"
                  >
                    Plan This Trip
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: The Moksha Gateways Difference */}
      <section className="py-14 sm:py-18 bg-navy-50/50">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-navy-900 tracking-tight">
              The Moksha Gateways Difference
            </h2>
            <p className="text-sm text-slate-600">
              Some travel for the views. Some for the break. We plan for the reason you
              travel.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Interactive Feature Cards */}
            <div className="lg:col-span-4 flex flex-col justify-between gap-4">
              {DIFFERENCE_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeDiffId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveDiffId(item.id)}
                    className={`p-5 rounded-2xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-navy-900 border-navy-900 text-white'
                        : 'bg-white border-slate-200 text-navy-900 hover:border-saffron-400'
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${
                        active
                          ? 'bg-saffron-500/20 text-saffron-400'
                          : 'bg-saffron-50 text-saffron-600 border border-saffron-100'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <h3 className="text-base font-semibold leading-snug">{item.title}</h3>
                    <p
                      className={`text-xs mt-1.5 leading-relaxed ${
                        active ? 'text-slate-200' : 'text-slate-600'
                      }`}
                    >
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Right Visual Showcase + Floating Action Strip */}
            <div className="lg:col-span-8 relative rounded-2xl overflow-hidden bg-slate-200 min-h-[340px] lg:min-h-[420px]">
              <ResilientImage
                src={activeDiff.image}
                alt={activeDiff.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/65 via-transparent to-transparent" />

              <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-lg space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Compass className="w-5 h-5 text-saffron-600 shrink-0" />
                    <p className="font-display text-base sm:text-lg font-semibold text-navy-900">
                      {activeDiff.cardTitle}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenPlanner}
                    className="px-4 py-2 text-xs font-semibold text-white bg-saffron-600 hover:bg-saffron-700 rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Make Your Plan Now!
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                  {activeDiff.perks.map((perk) => (
                    <span key={perk} className="inline-flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-saffron-600" />
                      <span>{perk}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
