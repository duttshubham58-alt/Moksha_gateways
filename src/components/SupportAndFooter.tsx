import { useState } from 'react';
import { ChevronDown, ChevronUp, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { COMPANY_INFO, DESTINATIONS, DOMESTIC_FAQS } from '../data/mokshaData';
import { CallbackInquiry, DestinationKey } from '../types/travel';

interface SupportAndFooterProps {
  onNavigate: (id: string) => void;
  onSelectDestination?: (dest: DestinationKey) => void;
  onSubmitInquiry: (inquiry: CallbackInquiry) => void;
  onOpenOwnerPanel?: () => void;
}

const DEST_KEYS = Object.keys(DESTINATIONS) as DestinationKey[];

export function SupportAndFooter({
  onNavigate,
  onSelectDestination,
  onSubmitInquiry,
  onOpenOwnerPanel,
}: SupportAndFooterProps) {
  const [openFaqId, setOpenFaqId] = useState<string>(DOMESTIC_FAQS[0].id);

  const [cbName, setCbName] = useState('');
  const [cbPhone, setCbPhone] = useState('');
  const [cbDestination, setCbDestination] = useState<string>('Uttarakhand');
  const [cbMonth, setCbMonth] = useState('Next Month');
  const [cbError, setCbError] = useState('');
  const [cbSuccess, setCbSuccess] = useState(false);

  const handleCallbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = cbPhone.replace(/\D/g, '');
    if (!cbName.trim() || digits.length < 10) {
      setCbError('Enter your name and a valid 10-digit Indian mobile number.');
      setCbSuccess(false);
      return;
    }

    onSubmitInquiry({
      id: `INQ-${Math.floor(100000 + Math.random() * 900000)}`,
      submittedAt: new Date().toISOString(),
      name: cbName.trim(),
      phone: cbPhone.trim(),
      destination: cbDestination,
      travelMonth: cbMonth,
      source: 'Callback Form',
    });

    setCbError('');
    setCbSuccess(true);
    setCbName('');
    setCbPhone('');
  };

  return (
    <>
      <section id="support" className="py-16 sm:py-20 bg-white">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: FAQs + Contact Info */}
          <div className="lg:col-span-6 space-y-8">
            <div className="space-y-2">
              <p className="text-sm font-medium text-saffron-700">
                Travel Desk &amp; Frequently Asked Questions
              </p>
              <h2
                className="font-display text-2xl sm:text-3xl font-semibold text-navy-900 tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Clear answers before you book
              </h2>
            </div>

            <div className="border border-slate-200 rounded-2xl divide-y divide-slate-200">
              {DOMESTIC_FAQS.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-semibold text-slate-900">
                        {faq.question}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Travel Desk + Callback Request */}
          <div className="lg:col-span-6 border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 bg-navy-50/50">
            <div className="space-y-2">
              <p className="text-sm font-medium text-saffron-700">
                Direct Domestic Travel Advisor
              </p>
              <h3 className="font-display text-2xl font-semibold text-navy-900">
                Speak with Moksha Gateways
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Planning a family holiday, honeymoon, senior-friendly yatra, or corporate
                group tour? Request an instant callback or reach our desk directly.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm pt-1">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-saffron-600 shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-navy-900">{COMPANY_INFO.addressLine1}</p>
                  <p className="text-xs text-slate-600">{COMPANY_INFO.addressLine2}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-saffron-600 shrink-0" aria-hidden="true" />
                  <a
                    href={`tel:${COMPANY_INFO.rawPhone}`}
                    className="font-semibold text-navy-900 hover:text-saffron-700 tabular-nums"
                  >
                    {COMPANY_INFO.phone}
                  </a>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Mail className="w-3.5 h-3.5 text-saffron-600 shrink-0" aria-hidden="true" />
                  <span>{COMPANY_INFO.email}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Clock className="w-3.5 h-3.5 text-saffron-600 shrink-0" aria-hidden="true" />
                  <span>{COMPANY_INFO.hours}</span>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleCallbackSubmit}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
            >
              <p className="text-xs font-semibold text-navy-900">
                Request a 15-minute callback
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={cbName}
                  onChange={(e) => setCbName(e.target.value)}
                  placeholder="Your full name"
                  className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                />
                <input
                  type="tel"
                  value={cbPhone}
                  onChange={(e) => setCbPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                />
                <select
                  value={cbDestination}
                  onChange={(e) => setCbDestination(e.target.value)}
                  className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                >
                  {DEST_KEYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                  <option value="Custom Multi-State Tour">Custom Multi-State Tour</option>
                </select>
                <select
                  value={cbMonth}
                  onChange={(e) => setCbMonth(e.target.value)}
                  className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                >
                  <option>This Month</option>
                  <option>Next Month</option>
                  <option>Within 3 Months</option>
                  <option>Flexible Dates</option>
                </select>
              </div>

              {cbError && <p className="text-xs font-medium text-red-700">{cbError}</p>}
              {cbSuccess && (
                <p className="text-xs font-medium text-saffron-700">
                  Callback scheduled! A Moksha Gateways destination specialist will reach
                  out shortly from {COMPANY_INFO.phone}.
                </p>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-saffron-600 rounded-lg hover:bg-saffron-700 transition-colors cursor-pointer"
                >
                  Request Callback
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Deep Navy Brand Footer */}
      <footer className="bg-navy-900 text-slate-300 border-t border-navy-800">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
          <div className="md:col-span-2 space-y-3">
            <div className="inline-flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white p-1 flex items-center justify-center shrink-0">
                <img
                  src={COMPANY_INFO.logoUrl}
                  alt="Moksha Gateways logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-display text-xl font-bold tracking-tight">
                <span className="text-white">MOKSHA</span>{' '}
                <span className="text-saffron-400">GATEWAYS</span>
              </span>
            </div>
            <p className="text-xs text-slate-300 max-w-sm leading-relaxed">
              Domestic &amp; international tour planners crafting transparent journeys
              across Himachal, Uttarakhand, Leh Ladakh, Rajasthan, Vietnam, Thailand,
              Bali &amp; Bhutan.
            </p>
            <p className="text-xs text-slate-400">
              {COMPANY_INFO.addressLine1}, {COMPANY_INFO.addressLine2}
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-white">Explore</p>
            <ul className="space-y-1.5 text-xs text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('destinations')}
                  className="hover:text-white cursor-pointer"
                >
                  Domestic Destinations
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('packages')}
                  className="hover:text-white cursor-pointer"
                >
                  Curated Packages
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('planner')}
                  className="hover:text-white cursor-pointer"
                >
                  Custom Trip Planner
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('reviews')}
                  className="hover:text-white cursor-pointer"
                >
                  Traveller Reviews
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('my-trips')}
                  className="hover:text-white cursor-pointer"
                >
                  My Trips Manager
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-white">Destinations &amp; Desk</p>
            {onSelectDestination && (
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-400 pb-2">
                {DEST_KEYS.map((destKey) => (
                  <button
                    key={destKey}
                    type="button"
                    onClick={() => onSelectDestination(destKey)}
                    className="hover:text-saffron-400 cursor-pointer"
                  >
                    {DESTINATIONS[destKey].shortLabel}
                  </button>
                ))}
              </div>
            )}
            <p className="text-xs text-slate-400">
              Phone:{' '}
              <a
                href={`tel:${COMPANY_INFO.rawPhone}`}
                className="text-white hover:underline tabular-nums"
              >
                {COMPANY_INFO.phone}
              </a>
            </p>
            <p className="text-xs text-slate-400">Email: {COMPANY_INFO.email}</p>
            <p className="text-xs text-slate-400">{COMPANY_INFO.hours}</p>
          </div>
        </div>

        <div className="border-t border-navy-800">
          <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>© 2026 {COMPANY_INFO.name}. All rights reserved.</span>
            <div className="flex items-center gap-4">
              <span>Domestic &amp; International Holidays · Verified Stays &amp; Transfers</span>
              {onOpenOwnerPanel && (
                <button
                  type="button"
                  onClick={onOpenOwnerPanel}
                  className="text-slate-500 hover:text-saffron-400 transition-colors cursor-pointer"
                >
                  Owner Panel
                </button>
              )}
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
