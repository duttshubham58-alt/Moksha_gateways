import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bike,
  ChevronDown,
  Compass,
  Globe,
  Menu,
  Mountain,
  Phone,
  Search,
  User,
  X,
} from 'lucide-react';
import {
  COMPANY_INFO,
  DESTINATIONS,
  MEGA_CATEGORIES,
  TOUR_PACKAGES,
} from '../data/mokshaData';
import { DestinationKey, MegaCategory, TourPackage } from '../types/travel';
import { formatINR } from '../utils/formatters';
import { ResilientImage } from './ResilientImage';

interface HeaderProps {
  activeTripsCount: number;
  winterModeActive: boolean;
  onNavigate: (sectionId: string) => void;
  onSelectDestination: (dest: DestinationKey) => void;
  onSelectMegaCategory: (cat: MegaCategory) => void;
  onToggleWinterFilter: () => void;
  onSearchSubmit: (query: string) => void;
  onViewPackage: (pkg: TourPackage) => void;
}

const CATEGORY_ICONS: Record<MegaCategory, typeof Compass> = {
  'Backpacking Trips': Compass,
  'Bike & Road Trips': Bike,
  'Himalayan Treks': Mountain,
  'International Tours': Globe,
};

export function Header({
  activeTripsCount,
  winterModeActive,
  onNavigate,
  onSelectDestination,
  onSelectMegaCategory,
  onToggleWinterFilter,
  onSearchSubmit,
  onViewPackage,
}: HeaderProps) {
  const [megaOpen, setMegaOpen] = useState(false);
  const [destMenuOpen, setDestMenuOpen] = useState(false);
  const [activeMegaCat, setActiveMegaCat] =
    useState<MegaCategory>('Backpacking Trips');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const allDestinations = Object.values(DESTINATIONS);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
        setDestMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const currentMegaObj =
    MEGA_CATEGORIES.find((c) => c.id === activeMegaCat) ?? MEGA_CATEGORIES[0];

  const bestsellers = TOUR_PACKAGES.filter((p) => p.isBestseller).slice(0, 4);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(searchText.trim());
    setSearchOpen(false);
  };

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 bg-white border-b border-slate-200"
    >
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Left: Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setMegaOpen(false);
            onNavigate('top');
          }}
          className="inline-flex items-center gap-2.5 text-navy-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <img
            src={COMPANY_INFO.logoUrl}
            alt="Moksha Gateways logo"
            className="w-10 h-10 object-contain rounded-md shrink-0"
          />
          <span className="font-display text-lg sm:text-xl font-bold tracking-tight">
            <span className="text-navy-900">MOKSHA</span>{' '}
            <span className="text-saffron-500">GATEWAYS</span>
          </span>
        </a>

        {/* Center: Clean Single-Line Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-3.5 xl:gap-5 text-[13px] xl:text-sm font-medium text-navy-900"
        >
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setDestMenuOpen((prev) => !prev);
                setMegaOpen(false);
              }}
              aria-expanded={destMenuOpen}
              className={`inline-flex items-center gap-1 py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                destMenuOpen
                  ? 'border-saffron-500 text-saffron-600'
                  : 'border-transparent hover:text-saffron-600'
              }`}
            >
              <span>Destinations</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-150 ${
                  destMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {destMenuOpen && (
              <div className="absolute left-0 top-12 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 z-50 space-y-1">
                {allDestinations.map((dest) => (
                  <button
                    key={dest.key}
                    type="button"
                    onClick={() => {
                      setDestMenuOpen(false);
                      onSelectDestination(dest.key);
                    }}
                    className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-saffron-50/70 text-left transition-colors cursor-pointer group"
                  >
                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                      <ResilientImage
                        src={dest.image}
                        alt={dest.key}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-navy-900 group-hover:text-saffron-700 truncate">
                        {dest.key}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {dest.bestMonths}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setMegaOpen((prev) => !prev);
              setDestMenuOpen(false);
            }}
            aria-expanded={megaOpen}
            className={`inline-flex items-center gap-1 py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              megaOpen
                ? 'border-saffron-500 text-saffron-600'
                : 'border-transparent hover:text-saffron-600'
            }`}
          >
            <span>Group Trips</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-150 ${
                megaOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => {
              setMegaOpen(false);
              setDestMenuOpen(false);
              onNavigate('planner');
            }}
            className="py-2 border-b-2 border-transparent hover:text-saffron-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Customized</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMegaOpen(false);
              setDestMenuOpen(false);
              onToggleWinterFilter();
            }}
            className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              winterModeActive
                ? 'border-saffron-600 bg-saffron-50 text-saffron-700'
                : 'border-saffron-500 text-saffron-700 hover:bg-saffron-50'
            }`}
          >
            Winter &amp; New Year
          </button>

          <button
            type="button"
            onClick={() => {
              setMegaOpen(false);
              setDestMenuOpen(false);
              onNavigate('packages');
            }}
            className="py-2 border-b-2 border-transparent hover:text-saffron-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Packages
          </button>

          <button
            type="button"
            onClick={() => {
              setMegaOpen(false);
              setDestMenuOpen(false);
              onNavigate('reviews');
            }}
            className="py-2 border-b-2 border-transparent hover:text-saffron-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Reviews
          </button>

          <button
            type="button"
            onClick={() => {
              setMegaOpen(false);
              setDestMenuOpen(false);
              onNavigate('support');
            }}
            className="py-2 border-b-2 border-transparent hover:text-saffron-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Support
          </button>
        </nav>

        {/* Right: Call Us, Search, My Trips */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <a
            href={`tel:${COMPANY_INFO.rawPhone}`}
            aria-label={`Call Us ${COMPANY_INFO.phone}`}
            className="hidden sm:inline-flex items-center gap-2 pr-1 text-left hover:opacity-80 transition-opacity whitespace-nowrap shrink-0"
          >
            <span className="w-9 h-9 rounded-full bg-saffron-50 border border-saffron-100 flex items-center justify-center text-saffron-600">
              <Phone className="w-4 h-4" />
            </span>
            <span className="hidden 2xl:block leading-tight">
              <span className="block text-[11px] text-slate-500">Call Us</span>
              <span className="block text-xs font-semibold text-navy-900 tabular-nums">
                {COMPANY_INFO.phone}
              </span>
            </span>
          </a>

          <button
            type="button"
            aria-label="Search trips"
            onClick={() => {
              setMegaOpen(false);
              setSearchOpen((prev) => !prev);
            }}
            className="w-9 h-9 rounded-full bg-navy-900 text-white flex items-center justify-center hover:bg-navy-800 transition-colors cursor-pointer shrink-0"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            aria-label="My Trips Manager"
            onClick={() => {
              setMegaOpen(false);
              onNavigate('my-trips');
            }}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-saffron-600 text-white text-xs font-semibold hover:bg-saffron-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <User className="w-3.5 h-3.5" />
            <span>My Trips{activeTripsCount > 0 ? ` (${activeTripsCount})` : ''}</span>
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Quick Search Bar Drawer */}
      {searchOpen && (
        <div className="border-t border-slate-200 bg-slate-50 px-4 py-3">
          <form
            onSubmit={handleSearch}
            className="w-full max-w-2xl mx-auto flex items-center gap-2"
          >
            <input
              type="text"
              autoFocus
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search Spiti, Leh Ladakh, Kedarnath, Udaipur, Vietnam, Bali..."
              className="flex-1 h-10 px-4 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
            />
            <button
              type="submit"
              className="h-10 px-5 text-sm font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* 4-Column Mega-Menu Panel */}
      {megaOpen && (
        <div className="hidden lg:block absolute left-0 right-0 top-16 bg-white border-b border-slate-200 shadow-xl z-50">
          <div className="w-full max-w-[1440px] mx-auto px-6 lg:px-10 py-6 grid grid-cols-12 gap-6">
            {/* Col 1: CATEGORY */}
            <div className="col-span-3 border-r border-slate-100 pr-4 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-2 pb-1">
                Category
              </p>
              {MEGA_CATEGORIES.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.id];
                const active = activeMegaCat === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onMouseEnter={() => setActiveMegaCat(cat.id)}
                    onClick={() => {
                      setActiveMegaCat(cat.id);
                      onSelectMegaCategory(cat.id);
                      setMegaOpen(false);
                    }}
                    className={`w-full p-2.5 rounded-xl flex items-center gap-3 text-left transition-colors cursor-pointer ${
                      active ? 'bg-saffron-50 text-navy-900' : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                        active
                          ? 'border-saffron-500 bg-white text-saffron-600'
                          : 'border-slate-200 bg-white text-navy-900'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold leading-tight">{cat.id}</p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {cat.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Col 2: INDIA DESTINATIONS THUMBNAIL GRID */}
            <div className="col-span-4 border-r border-slate-100 pr-5 space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {activeMegaCat} Destinations · India &amp; World
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {currentMegaObj.destinations.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      onSelectDestination(item.dest);
                      setMegaOpen(false);
                    }}
                    className="group relative aspect-[16/10] rounded-lg overflow-hidden bg-slate-100 cursor-pointer text-left"
                  >
                    <ResilientImage
                      src={item.image}
                      alt={item.label}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-900/20 to-transparent" />
                    <span className="absolute bottom-1.5 left-2 right-2 text-xs font-semibold text-white truncate">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Col 3: TRENDING DESTINATIONS */}
            <div className="col-span-2 border-r border-slate-100 pr-4 space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Trending Destinations
              </p>
              <div className="space-y-3 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    onSelectDestination('Himachal Pradesh');
                    setMegaOpen(false);
                  }}
                  className="block text-left group cursor-pointer"
                >
                  <p className="font-semibold text-navy-900 group-hover:text-saffron-600">
                    Spiti Valley Circuit
                  </p>
                  <p className="text-xs text-slate-500">6N / 7D · ₹20,000</p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectDestination('Kashmir & Ladakh');
                    setMegaOpen(false);
                  }}
                  className="block text-left group cursor-pointer"
                >
                  <p className="font-semibold text-navy-900 group-hover:text-saffron-600">
                    Leh Ladakh Expedition
                  </p>
                  <p className="text-xs text-slate-500">9N / 10D · ₹35,000</p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectDestination('Uttarakhand');
                    setMegaOpen(false);
                  }}
                  className="block text-left group cursor-pointer"
                >
                  <p className="font-semibold text-navy-900 group-hover:text-saffron-600">
                    Char Dham &amp; Kedarnath
                  </p>
                  <p className="text-xs text-slate-500">Starting ₹5,000</p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectDestination('International');
                    setMegaOpen(false);
                  }}
                  className="block text-left group cursor-pointer"
                >
                  <p className="font-semibold text-navy-900 group-hover:text-saffron-600">
                    Vietnam, Thailand &amp; Bali
                  </p>
                  <p className="text-xs text-slate-500">Bhutan also available</p>
                </button>
              </div>
            </div>

            {/* Col 4: BEST SELLERS + UPCOMING CARD */}
            <div className="col-span-3 space-y-3 flex flex-col justify-between">
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Best Sellers
                </p>
                <div className="space-y-2">
                  {bestsellers.map((pkg) => (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => {
                        setMegaOpen(false);
                        onViewPackage(pkg);
                      }}
                      className="block text-left w-full group cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-navy-900 group-hover:text-saffron-600 truncate">
                        {pkg.title}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        Starting from {formatINR(pkg.basePricePerPerson)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative rounded-xl overflow-hidden h-28 bg-navy-900 p-4 flex flex-col justify-between text-white">
                <div className="absolute inset-0 opacity-45">
                  <ResilientImage
                    src="/src/assets/images/hero_india_himalayas_1797525072284.jpg"
                    alt="Upcoming Group Trips"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="relative z-10">
                  <p className="text-sm font-semibold">Upcoming Group Trips</p>
                  <p className="text-[11px] text-slate-200">Dec – Jan – Feb</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMegaOpen(false);
                    onNavigate('departures');
                  }}
                  className="relative z-10 w-fit inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-saffron-600 hover:bg-saffron-500 text-[11px] font-semibold text-white cursor-pointer"
                >
                  <span>View All Trips</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
          <div className="pb-2 border-b border-slate-100">
            <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Destination Pages
            </p>
            <div className="grid grid-cols-2 gap-1.5 px-2 pt-1">
              {allDestinations.map((dest) => (
                <button
                  key={dest.key}
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onSelectDestination(dest.key);
                  }}
                  className="text-left px-2.5 py-1.5 text-xs font-semibold text-navy-900 bg-navy-50 hover:bg-saffron-50 hover:text-saffron-700 rounded-lg truncate"
                >
                  {dest.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('packages');
            }}
            className="w-full text-left px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
          >
            Packages &amp; Group Trips
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('planner');
            }}
            className="w-full text-left px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
          >
            Custom Trip Planner
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onToggleWinterFilter();
            }}
            className="w-full text-left px-3 py-2 text-sm font-semibold text-saffron-700 hover:bg-saffron-50 rounded-lg"
          >
            Winter &amp; New Year Departures
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('reviews');
            }}
            className="w-full text-left px-3 py-2 text-sm font-medium text-navy-900 hover:bg-slate-50 rounded-lg"
          >
            Traveller Reviews
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('my-trips');
            }}
            className="w-full text-left px-3 py-2 text-sm font-semibold text-navy-900 hover:bg-navy-50 rounded-lg"
          >
            My Trips ({activeTripsCount})
          </button>
        </div>
      )}
    </header>
  );
}
