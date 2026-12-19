import { useState } from 'react';
import { Star, ThumbsUp, MessageSquarePlus } from 'lucide-react';
import { DESTINATIONS } from '../data/mokshaData';
import { DestinationKey, TravellerReview } from '../types/travel';

interface ReviewsSectionProps {
  reviews: TravellerReview[];
  helpfulVotedIds: string[];
  onToggleHelpful: (reviewId: string) => void;
  onAddReview: (review: TravellerReview) => void;
}

const DESTINATION_OPTIONS: Array<DestinationKey | 'All'> = [
  'All',
  ...(Object.keys(DESTINATIONS) as DestinationKey[]),
];

export function ReviewsSection({
  reviews,
  helpfulVotedIds,
  onToggleHelpful,
  onAddReview,
}: ReviewsSectionProps) {
  const [filterDest, setFilterDest] = useState<DestinationKey | 'All'>('All');
  const [formOpen, setFormOpen] = useState(false);

  const [authorName, setAuthorName] = useState('');
  const [authorCity, setAuthorCity] = useState('');
  const [destination, setDestination] = useState<DestinationKey>('Uttarakhand');
  const [packageTitle, setPackageTitle] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const visibleReviews =
    filterDest === 'All'
      ? reviews
      : reviews.filter((r) => r.destination === filterDest);

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !authorCity.trim() || !comment.trim()) {
      setErrorMsg('Please fill in your name, city, and trip review.');
      return;
    }

    onAddReview({
      id: `rev-${Date.now()}`,
      authorName: authorName.trim(),
      authorCity: authorCity.trim(),
      destination,
      packageTitle: packageTitle.trim() || `${destination} Domestic Circuit`,
      travelMonth: new Date().toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric',
      }),
      rating,
      comment: comment.trim(),
      helpfulCount: 0,
    });

    setAuthorName('');
    setAuthorCity('');
    setPackageTitle('');
    setComment('');
    setRating(5);
    setErrorMsg('');
    setFormOpen(false);
  };

  return (
    <section id="reviews" className="py-16 sm:py-20 bg-white border-b border-slate-200">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
        {/* Heading */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-sm font-medium text-saffron-700">
              Verified Traveller Stories
            </p>
            <h2
              className="font-display text-2xl sm:text-3xl font-semibold text-navy-900 tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Real feedback from recent domestic trips
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setFormOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-navy-900 bg-navy-50 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <MessageSquarePlus className="w-4 h-4 text-saffron-600" aria-hidden="true" />
            <span>{formOpen ? 'Close Review Form' : 'Write a Review'}</span>
          </button>
        </div>

        {/* Review Submission Drawer */}
        {formOpen && (
          <form
            onSubmit={handleSubmitReview}
            className="bg-navy-50/50 border border-slate-200 rounded-2xl p-6 space-y-4 max-w-3xl"
          >
            <h3 className="font-display text-lg font-semibold text-navy-900">
              Share your Moksha Gateways experience
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Your name (e.g. Priya Nair)"
                className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
              />
              <input
                type="text"
                value={authorCity}
                onChange={(e) => setAuthorCity(e.target.value)}
                placeholder="Your city (e.g. Mumbai)"
                className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
              />
              <select
                value={destination}
                onChange={(e) => setDestination(e.target.value as DestinationKey)}
                className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
              >
                {(Object.keys(DESTINATIONS) as DestinationKey[]).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
              >
                <option value={5}>5 Stars — Excellent</option>
                <option value={4}>4 Stars — Very Good</option>
                <option value={3}>3 Stars — Good</option>
              </select>
            </div>

            <input
              type="text"
              value={packageTitle}
              onChange={(e) => setPackageTitle(e.target.value)}
              placeholder="Package or route taken (optional)"
              className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
            />

            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="How were the stays, driver, and itinerary pacing?"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
            />

            {errorMsg && <p className="text-xs font-medium text-red-700">{errorMsg}</p>}

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-saffron-600 rounded-lg hover:bg-saffron-700 transition-colors cursor-pointer"
              >
                Publish Review
              </button>
            </div>
          </form>
        )}

        {/* Region Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {DESTINATION_OPTIONS.map((dest) => {
            const active = filterDest === dest;
            return (
              <button
                key={dest}
                type="button"
                onClick={() => setFilterDest(dest)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-navy-900 text-white border-navy-900'
                    : 'bg-white text-navy-900 border-slate-200 hover:border-saffron-500'
                }`}
              >
                {dest === 'All' ? 'All Regions' : dest}
              </button>
            );
          })}
        </div>

        {/* Review Cards */}
        {visibleReviews.length === 0 ? (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center">
            <p className="text-sm text-slate-600">
              No reviews added for {filterDest} yet. Be the first to share your journey!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleReviews.map((rev) => {
              const isVoted = helpfulVotedIds.includes(rev.id);
              return (
                <article
                  key={rev.id}
                  className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span>
                        {rev.destination} · {rev.travelMonth}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700 tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        {rev.rating}.0
                      </span>
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">
                      “{rev.comment}”
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {rev.authorName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {rev.authorCity} · {rev.packageTitle}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleHelpful(rev.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer shrink-0 tabular-nums ${
                        isVoted
                          ? 'border-saffron-600 bg-saffron-50 text-saffron-700'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Helpful ({rev.helpfulCount + (isVoted ? 1 : 0)})</span>
                    </button>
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
