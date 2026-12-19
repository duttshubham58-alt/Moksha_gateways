import { ArrowRight, Search, Star, X } from 'lucide-react';
import { DESTINATIONS, STORY_CIRCLES, TOUR_PACKAGES } from '../data/mokshaData';
import {
  DepartureMonth,
  DestinationKey,
  MegaCategory,
  TourPackage,
} from '../types/travel';
import { formatINR } from '../utils/formatters';
import { ResilientImage } from './ResilientImage';

interface PackagesCatalogProps {
  selectedStoryId: string;
  onSelectStory: (storyId: string, dest: DestinationKey | 'All', search?: string) => void;
  selectedMonth: DepartureMonth;
  onMonthChange: (month: DepartureMonth) => void;
  selectedMegaCategory: MegaCategory | 'All';
  onMegaCategoryChange: (cat: MegaCategory | 'All') => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onViewPackage: (pkg: TourPackage) => void;
  onBookPackage: (pkg: TourPackage) => void;
  onActivateWinterBanner: () => void;
  onOpenDestinationPage: (dest: DestinationKey) => void;
}

const MONTHS: DepartureMonth[] = ['All', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May'];

export function PackagesCatalog({
  selectedStoryId,
  onSelectStory,
  selectedMonth,
  onMonthChange,
  selectedMegaCategory,
  onMegaCategoryChange,
  searchQuery,
  onSearchQueryChange,
  onViewPackage,
  onBookPackage,
  onActivateWinterBanner,
  onOpenDestinationPage,
}: PackagesCatalogProps) {
  const activeStory =
    STORY_CIRCLES.find((s) => s.id === selectedStoryId) ?? STORY_CIRCLES[0];
  const allDestinations = Object.values(DESTINATIONS);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filtered = TOUR_PACKAGES.filter((pkg) => {
    if (activeStory.destination !== 'All') {
      if (pkg.destination !== activeStory.destination) return false;
      if (activeStory.searchFilter) {
        const matchText = `${pkg.title} ${pkg.storyTag} ${pkg.routeSummary}`.toLowerCase();
        if (!matchText.includes(activeStory.searchFilter.toLowerCase())) return false;
      }
    }

    if (selectedMonth !== 'All' && !pkg.departureMonths.includes(selectedMonth)) {
      return false;
    }

    if (selectedMegaCategory !== 'All' && pkg.megaCategory !== selectedMegaCategory) {
      return false;
    }

    if (normalizedSearch) {
      const haystack =
        `${pkg.title} ${pkg.subtitle} ${pkg.destination} ${pkg.routeSummary} ${pkg.storyTag}`.toLowerCase();
      if (!haystack.includes(normalizedSearch)) return false;
    }

    return true;
  });

  return (
    <section id="packages" className="py-8 sm:py-12 bg-white border-b border-slate-200">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
        {/* Centered Story-Ring Destination Selector Bar (Matching Screenshot 2) */}
        <div className="flex flex-col items-center space-y-3">
          <div className="inline-flex items-center gap-1 p-1 bg-navy-50 rounded-lg text-xs font-semibold">
            <span className="px-4 py-1.5 rounded-md bg-navy-900 text-white">
              DOMESTIC &amp; INTERNATIONAL
            </span>
            {selectedMegaCategory !== 'All' && (
              <button
                type="button"
                onClick={() => onMegaCategoryChange('All')}
                className="px-3 py-1.5 rounded-md text-navy-900 hover:text-saffron-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{selectedMegaCategory}</span>
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="w-full max-w-5xl bg-white border border-slate-200 shadow-sm rounded-3xl px-4 py-3.5 overflow-x-auto">
            <div className="flex items-center justify-start md:justify-center gap-4 sm:gap-5 min-w-max">
              {STORY_CIRCLES.map((story) => {
                const isActive = selectedStoryId === story.id;
                return (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() =>
                      onSelectStory(story.id, story.destination, story.searchFilter)
                    }
                    className="flex flex-col items-center gap-1.5 group cursor-pointer shrink-0"
                  >
                    <span
                      className={`p-[2.5px] rounded-full transition-transform duration-150 group-hover:scale-105 ${
                        isActive
                          ? 'bg-gradient-to-tr from-navy-900 via-saffron-500 to-amber-400'
                          : 'bg-gradient-to-tr from-slate-200 to-slate-300'
                      }`}
                    >
                      <span className="block w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden border-2 border-white bg-slate-100">
                        <ResilientImage
                          src={story.image}
                          alt={story.label}
                          className="w-full h-full object-cover"
                        />
                      </span>
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        isActive ? 'text-saffron-700 font-semibold' : 'text-navy-900'
                      }`}
                    >
                      {story.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Dedicated Destination Pages Quick Strip */}
        <div id="destinations" className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg sm:text-xl font-semibold text-navy-900">
              Explore Destination Guides &amp; Booking Desks
            </h2>
            <span className="text-xs text-slate-500">
              Click any region to open its dedicated page
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {allDestinations.map((dest) => {
              const count = TOUR_PACKAGES.filter(
                (p) => p.destination === dest.key,
              ).length;
              return (
                <button
                  key={dest.key}
                  type="button"
                  onClick={() => onOpenDestinationPage(dest.key)}
                  className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-navy-900 text-left cursor-pointer shadow-xs"
                >
                  <ResilientImage
                    src={dest.image}
                    alt={dest.key}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-900/25 to-transparent" />
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 text-white">
                    <p className="text-xs font-semibold leading-tight group-hover:text-saffron-400 truncate">
                      {dest.shortLabel}
                    </p>
                    <p className="text-[10px] text-slate-200 flex items-center justify-between mt-0.5">
                      <span>{count} packages</span>
                      <ArrowRight className="w-3 h-3 text-saffron-400" />
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Book Your Next Trip Header + Month Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-navy-900 tracking-tight">
              Book Your Next Trip
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              ({filtered.length} {filtered.length === 1 ? 'package' : 'packages'})
            </span>
            {activeStory.destination !== 'All' && (
              <button
                type="button"
                onClick={() =>
                  onOpenDestinationPage(activeStory.destination as DestinationKey)
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-saffron-700 hover:underline cursor-pointer"
              >
                <span>Open {activeStory.label} Full Page</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative min-w-[200px]">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder="Search city or tour..."
                aria-label="Filter packages by keyword"
                className="w-full h-9 pl-8 pr-7 text-xs bg-white border border-slate-300 rounded-full focus:outline-none focus:ring-2 focus:ring-saffron-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => onSearchQueryChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Month Filter Buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              {MONTHS.map((m) => {
                const active = selectedMonth === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onMonthChange(m)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-navy-900 text-white border-navy-900'
                        : 'bg-white text-navy-900 border-slate-200 hover:border-saffron-500'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 4-Column Vertical Poster Package Cards (Matching Screenshot 2) */}
        {filtered.length === 0 ? (
          <div className="bg-navy-50 border border-slate-200 rounded-2xl p-10 text-center space-y-3">
            <p className="font-display text-lg font-semibold text-navy-900">
              No packages match your selected filters
            </p>
            <p className="text-sm text-slate-600">
              Reset your filters or switch to All destinations to view all curated tours.
            </p>
            <button
              type="button"
              onClick={() => {
                onSelectStory('all', 'All');
                onMonthChange('All');
                onMegaCategoryChange('All');
                onSearchQueryChange('');
              }}
              className="px-5 py-2 text-xs font-semibold text-white bg-saffron-600 rounded-full hover:bg-saffron-700 cursor-pointer"
            >
              Show All Packages
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filtered.map((pkg) => {
              const savings = pkg.originalPricePerPerson - pkg.basePricePerPerson;
              return (
                <article
                  key={pkg.id}
                  onClick={() => onViewPackage(pkg)}
                  className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-navy-900 cursor-pointer flex flex-col justify-between shadow-sm"
                >
                  {/* Full-bleed Photo */}
                  <div className="absolute inset-0">
                    <ResilientImage
                      src={pkg.image}
                      alt={pkg.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950/95 via-navy-900/40 to-navy-950/35" />
                  </div>

                  {/* Top Poster Header */}
                  <div className="relative z-10 p-4 flex items-start justify-between gap-2">
                    <div className="text-white">
                      <span className="text-[11px] font-medium text-saffron-400 block">
                        {pkg.destination}
                      </span>
                      <span className="font-display text-lg font-semibold leading-tight drop-shadow-sm">
                        {pkg.storyTag}
                      </span>
                    </div>

                    {pkg.isBestseller && (
                      <span className="px-2.5 py-0.5 rounded-full bg-white/95 text-navy-900 text-[10px] font-semibold">
                        Bestseller
                      </span>
                    )}
                  </div>

                  {/* Bottom Poster Content */}
                  <div className="relative z-10 p-4 space-y-2.5 text-white">
                    <div className="space-y-1">
                      <h3 className="text-base font-semibold leading-snug line-clamp-2 group-hover:text-saffron-400 transition-colors">
                        {pkg.title}
                      </h3>

                      <div className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-white/40 bg-navy-950/45 text-[11px] text-slate-100">
                        {pkg.pickupDropLabel}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-200 pt-1">
                        <span>
                          {pkg.durationNights}N/{pkg.durationDays}D · {pkg.bestSeason}
                        </span>
                        {savings > 0 && (
                          <span className="px-2 py-0.5 rounded bg-saffron-600 text-white font-semibold tabular-nums">
                            Save {formatINR(savings)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/20 flex items-end justify-between gap-2">
                      <div>
                        {savings > 0 && (
                          <span className="text-[11px] text-slate-300 line-through block tabular-nums">
                            {formatINR(pkg.originalPricePerPerson)}
                          </span>
                        )}
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-bold text-white tabular-nums">
                            {formatINR(pkg.basePricePerPerson)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-saffron-400 tabular-nums">
                            <Star className="w-3 h-3 fill-saffron-400 text-saffron-400" />
                            {pkg.rating} ({pkg.reviewCountLabel})
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onBookPackage(pkg);
                        }}
                        className="px-3.5 py-1.5 text-xs font-semibold text-white bg-saffron-600 hover:bg-saffron-500 rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        Book
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Seasonal Winter & New Year Banner Strip */}
        <div className="relative rounded-2xl overflow-hidden bg-navy-900 min-h-[160px] flex flex-col md:flex-row items-start md:items-center justify-between gap-6 p-6 sm:p-10 text-white">
          <div className="absolute inset-0 opacity-45">
            <ResilientImage
              src="/src/assets/images/dest_uttarakhand_himachal_1797525073828.jpg"
              alt="Winter and New Year Trips across India"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-navy-950/95 via-navy-900/75 to-navy-900/35" />
          </div>

          <div className="relative z-10 space-y-1.5 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-saffron-400">
              Winter &amp; New Year Specials
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold">
              Snow Valleys, Desert Camps &amp; Festive Getaways
            </h3>
            <p className="text-sm text-slate-200">
              Choose from curated December &amp; January group departures across Himachal,
              Uttarakhand, Rajasthan, and Kashmir.
            </p>
          </div>

          <button
            type="button"
            onClick={onActivateWinterBanner}
            className="relative z-10 px-6 py-3 text-sm font-semibold text-white bg-saffron-600 hover:bg-saffron-500 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            View Dec &amp; Jan Departures
          </button>
        </div>
      </div>
    </section>
  );
}
