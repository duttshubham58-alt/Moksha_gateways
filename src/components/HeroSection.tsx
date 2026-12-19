import { useState } from 'react';
import { Calendar, ChevronRight } from 'lucide-react';
import { DESTINATIONS } from '../data/mokshaData';
import { DestinationKey } from '../types/travel';
import { ResilientImage } from './ResilientImage';

interface HeroSectionProps {
  activeDestination: DestinationKey;
  onOpenDepartures: () => void;
  onOpenPlanner: () => void;
  onExplorePackages: () => void;
  onOpenDestinationPage: (dest: DestinationKey) => void;
}

export function HeroSection({
  activeDestination,
  onOpenDepartures,
  onOpenPlanner,
  onExplorePackages,
  onOpenDestinationPage,
}: HeroSectionProps) {
  const [expanded, setExpanded] = useState(false);
  const info = DESTINATIONS[activeDestination];

  return (
    <section id="top" className="bg-white pt-6 pb-10 sm:pt-8 sm:pb-12">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mb-6"
        >
          <span>Home</span>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Tours</span>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{info.key === 'International' ? 'Global' : 'India'}</span>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          <button
            type="button"
            onClick={() => onOpenDestinationPage(info.key)}
            className="font-medium text-saffron-700 hover:underline cursor-pointer"
          >
            {info.key}
          </button>
        </nav>

        {/* 2-Column Editorial Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 space-y-5">
            <h1
              className="font-display font-semibold text-navy-900 tracking-tight leading-[1.15]"
              style={{ fontSize: 'clamp(2rem, 3.3vw, 2.85rem)', textWrap: 'balance' }}
            >
              {info.heroTitle}
            </h1>

            <div className="space-y-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              <p className="font-semibold text-navy-900">{info.heroSubtitle}</p>
              <p>{info.description}</p>
              <p>{info.expandedDescription}</p>

              {expanded && (
                <div className="pt-2 space-y-2 text-sm text-slate-600 border-t border-slate-100">
                  <p>
                    <strong className="text-navy-900">Best Months:</strong>{' '}
                    {info.bestMonths}
                  </p>
                  <p>
                    <strong className="text-navy-900">Connectivity:</strong>{' '}
                    {info.hubAccess}
                  </p>
                  <p>
                    <strong className="text-navy-900">Signature Circuits:</strong>{' '}
                    {info.signatureCircuits.join(' · ')}
                  </p>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => !prev)}
                  className="text-xs font-semibold text-saffron-700 hover:text-navy-900 underline underline-offset-2 cursor-pointer"
                >
                  {expanded ? 'Show Less' : 'Read More!'}
                </button>
              </div>
            </div>

            {/* Action Row with Calendar Shortcut */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onOpenDepartures}
                className="inline-flex flex-col items-center gap-1 px-4 py-2 rounded-xl border border-slate-200 hover:border-saffron-500 hover:bg-saffron-50/60 transition-colors cursor-pointer"
              >
                <Calendar className="w-6 h-6 text-saffron-600" aria-hidden="true" />
                <span className="text-[11px] font-semibold text-navy-900">
                  Calendar
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenDestinationPage(info.key)}
                className="px-5 py-3 text-sm font-semibold text-white bg-saffron-600 rounded-xl hover:bg-saffron-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                Open {info.shortLabel} Page &amp; Book
              </button>

              <button
                type="button"
                onClick={onExplorePackages}
                className="px-4 py-3 text-sm font-semibold text-navy-900 bg-navy-50 border border-slate-200 rounded-xl hover:border-saffron-500 transition-colors cursor-pointer whitespace-nowrap"
              >
                Explore Packages
              </button>

              <button
                type="button"
                onClick={onOpenPlanner}
                className="px-4 py-3 text-sm font-semibold text-white bg-navy-900 rounded-xl hover:bg-navy-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                Customize Itinerary
              </button>
            </div>
          </div>

          {/* Right 4-Photo Asymmetric Editorial Collage with Smooth Floating Motion */}
          <div className="lg:col-span-6 grid grid-cols-12 gap-4 hero-collage-grid py-2">
            <div className="col-span-6 space-y-4">
              <div className="hero-float-1 aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 shadow-md transition-transform duration-300 hover:scale-[1.03]">
                <ResilientImage
                  src={info.collageImages[0]}
                  alt={`${info.key} scenic landscape`}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="hero-float-2 aspect-[16/10] rounded-2xl overflow-hidden bg-slate-100 shadow-md transition-transform duration-300 hover:scale-[1.03]">
                <ResilientImage
                  src={info.collageImages[1]}
                  alt={`${info.key} mountain or heritage trail`}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="col-span-6 space-y-4 pt-5 sm:pt-7">
              <div className="hero-float-3 aspect-[16/10] rounded-2xl overflow-hidden bg-slate-100 shadow-md transition-transform duration-300 hover:scale-[1.03]">
                <ResilientImage
                  src={info.collageImages[2]}
                  alt={`${info.key} travel highlight`}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="hero-float-4 aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 shadow-md transition-transform duration-300 hover:scale-[1.03]">
                <ResilientImage
                  src={info.collageImages[3]}
                  alt={`${info.key} curated experience`}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
