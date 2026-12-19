import { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BookingModal } from './components/BookingModal';
import { CustomTripPlanner } from './components/CustomTripPlanner';
import { DestinationExplorer } from './components/DestinationExplorer';
import { DestinationPage } from './components/DestinationPage';
import { FavoritesAndDifference } from './components/FavoritesAndDifference';
import { GoogleSheetsSyncPanel } from './components/GoogleSheetsSyncPanel';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MyTripsManager } from './components/MyTripsManager';
import { PackageDetailModal } from './components/PackageDetailModal';
import { PackagesCatalog } from './components/PackagesCatalog';
import { ReviewsSection } from './components/ReviewsSection';
import { SupportAndFooter } from './components/SupportAndFooter';
import {
  DEFAULT_PAYMENT_RECEIVER,
  DESTINATIONS,
  INITIAL_BOOKINGS,
  INITIAL_REVIEWS,
  STORY_CIRCLES,
} from './data/mokshaData';
import {
  buildTenDemoBookings,
  DEMO_SHEET_INQUIRIES,
} from './data/demoSheetRecords';
import {
  appendBookingToSheet,
  appendInquiryToSheet,
  SpreadsheetMetadata,
  upsertBookingToSheet,
} from './lib/googleSheets';
import {
  getEnvWebhookUrl,
  isValidAppsScriptUrl,
  postToAppsScriptWebhook,
} from './lib/sheetWebhook';
import {
  BookingTarget,
  CallbackInquiry,
  CustomTripDraft,
  DepartureMonth,
  DestinationKey,
  MegaCategory,
  MerchantPaymentConfig,
  StayTier,
  TourPackage,
  TransportMode,
  TravellerReview,
  TripBooking,
} from './types/travel';
import {
  calculateCustomDraft,
  getDestinationBySlug,
  getDestinationSlug,
} from './utils/formatters';

const STORAGE_KEYS = {
  bookings: 'moksha_gateways_bookings_v1',
  inquiries: 'moksha_gateways_inquiries_v1',
  reviews: 'moksha_gateways_reviews_v1',
  helpful: 'moksha_gateways_helpful_v1',
  sheetMeta: 'moksha_gateways_sheet_meta_v1',
  webhookUrl: 'moksha_gateways_webhook_v1',
  paymentConfig: 'moksha_gateways_payment_config_v1',
};

interface StoredSheetConfig {
  meta: SpreadsheetMetadata;
  bookingTab: string;
  inquiryTab: string;
}

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function parseDestinationFromHash(): DestinationKey | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash;
  const prefix = '#destination/';
  if (!hash.startsWith(prefix)) return null;
  return getDestinationBySlug(hash.slice(prefix.length));
}

export default function App() {
  const [activeDestinationPage, setActiveDestinationPage] =
    useState<DestinationKey | null>(() => parseDestinationFromHash());
  const [heroDestination, setHeroDestination] =
    useState<DestinationKey>(() => parseDestinationFromHash() ?? 'Himachal Pradesh');
  const [selectedStoryId, setSelectedStoryId] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<DepartureMonth>('All');
  const [selectedMegaCategory, setSelectedMegaCategory] = useState<
    MegaCategory | 'All'
  >('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [detailPkg, setDetailPkg] = useState<TourPackage | null>(null);
  const [bookingTarget, setBookingTarget] = useState<BookingTarget | null>(null);

  const [customDraft, setCustomDraft] = useState<CustomTripDraft>(() =>
    calculateCustomDraft({
      destination: 'Himachal Pradesh',
      days: 5,
      travellers: 2,
      stayTier: '4-Star Heritage & Resort',
      transport: 'Private AC Innova Crysta',
      pickupCity: 'Delhi NCR',
      selectedActivityIds: DESTINATIONS['Himachal Pradesh'].popularActivities
        .slice(0, 2)
        .map((a) => a.id),
    }),
  );

  const [bookings, setBookings] = useState<TripBooking[]>(() =>
    loadFromStorage(STORAGE_KEYS.bookings, INITIAL_BOOKINGS),
  );
  const [inquiries, setInquiries] = useState<CallbackInquiry[]>(() =>
    loadFromStorage(STORAGE_KEYS.inquiries, []),
  );
  const [reviews, setReviews] = useState<TravellerReview[]>(() =>
    loadFromStorage(STORAGE_KEYS.reviews, INITIAL_REVIEWS),
  );
  const [helpfulIds, setHelpfulIds] = useState<string[]>(() =>
    loadFromStorage(STORAGE_KEYS.helpful, []),
  );

  // Google Sheets metadata (no tokens stored in localStorage)
  const [sheetConfig, setSheetConfig] = useState<StoredSheetConfig | null>(() =>
    loadFromStorage<StoredSheetConfig | null>(STORAGE_KEYS.sheetMeta, null),
  );
  const [webhookUrl, setWebhookUrl] = useState<string>(() => {
    const stored = loadFromStorage<string>(STORAGE_KEYS.webhookUrl, '');
    return isValidAppsScriptUrl(stored) ? stored : getEnvWebhookUrl();
  });
  const [ownerPanelOpen, setOwnerPanelOpen] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.hash === '#owner',
  );
  const [paymentConfig, setPaymentConfig] = useState<MerchantPaymentConfig>(() =>
    loadFromStorage<MerchantPaymentConfig>(
      STORAGE_KEYS.paymentConfig,
      DEFAULT_PAYMENT_RECEIVER,
    ),
  );
  const [sheetsAccessToken, setSheetsAccessToken] = useState<string | null>(null);
  const [lastSyncNotice, setLastSyncNotice] = useState<string | null>(null);
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);
  const [syncRevision, setSyncRevision] = useState<number>(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(bookings));
    } catch {
      // Ignore storage quota issues
    }
  }, [bookings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.inquiries, JSON.stringify(inquiries));
    } catch {
      // Ignore storage quota issues
    }
  }, [inquiries]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.reviews, JSON.stringify(reviews));
    } catch {
      // Ignore storage quota issues
    }
  }, [reviews]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.helpful, JSON.stringify(helpfulIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [helpfulIds]);

  useEffect(() => {
    try {
      if (sheetConfig) {
        window.localStorage.setItem(STORAGE_KEYS.sheetMeta, JSON.stringify(sheetConfig));
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.sheetMeta);
      }
    } catch {
      // Ignore storage quota issues
    }
  }, [sheetConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.paymentConfig,
        JSON.stringify(paymentConfig),
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [paymentConfig]);

  useEffect(() => {
    try {
      if (webhookUrl) {
        window.localStorage.setItem(STORAGE_KEYS.webhookUrl, JSON.stringify(webhookUrl));
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.webhookUrl);
      }
    } catch {
      // Ignore storage quota issues
    }
  }, [webhookUrl]);

  const handleAuthChange = useCallback((token: string | null) => {
    setSheetsAccessToken(token);
  }, []);

  const handleConnectSheet = useCallback(
    (meta: SpreadsheetMetadata, bookingTab: string, inquiryTab: string) => {
      setSheetConfig({ meta, bookingTab, inquiryTab });
    },
    [],
  );

  const handleDisconnectSheet = useCallback(() => {
    setSheetConfig(null);
    setLastSyncNotice(null);
  }, []);

  const handleMarkSynced = useCallback(
    (bookingRefs: string[], inquiryIds: string[]) => {
      if (bookingRefs.length > 0) {
        setBookings((prev) =>
          prev.map((b) =>
            bookingRefs.includes(b.bookingRef) ? { ...b, syncedToSheet: true } : b,
          ),
        );
      }
      if (inquiryIds.length > 0) {
        setInquiries((prev) =>
          prev.map((inq) =>
            inquiryIds.includes(inq.id) ? { ...inq, syncedToSheet: true } : inq,
          ),
        );
      }
    },
    [],
  );

  const handleMergeDemoRecords = useCallback((): {
    demoBookings: TripBooking[];
    demoInquiries: CallbackInquiry[];
  } => {
    const demoBookings = buildTenDemoBookings();
    const demoInquiries = DEMO_SHEET_INQUIRIES;

    setBookings((prev) => {
      const demoRefs = new Set(demoBookings.map((b) => b.bookingRef));
      const kept = prev.filter((b) => !demoRefs.has(b.bookingRef));
      return [...demoBookings, ...kept];
    });
    setInquiries((prev) => {
      const demoIds = new Set(demoInquiries.map((i) => i.id));
      const kept = prev.filter((i) => !demoIds.has(i.id));
      return [...demoInquiries, ...kept];
    });
    return { demoBookings, demoInquiries };
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#owner') {
        setOwnerPanelOpen(true);
        return;
      }
      const next = parseDestinationFromHash();
      setActiveDestinationPage(next);
      if (next) {
        setHeroDestination(next);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openDestinationPage = useCallback((dest: DestinationKey) => {
    setHeroDestination(dest);
    setActiveDestinationPage(dest);
    const targetHash = `#destination/${getDestinationSlug(dest)}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const scrollToSection = (sectionId: string) => {
    if (sectionId === 'sheets-sync' || sectionId === 'owner') {
      setOwnerPanelOpen(true);
      return;
    }

    const staysOnCurrentPage =
      activeDestinationPage !== null && sectionId === 'support';

    if (activeDestinationPage !== null && !staysOnCurrentPage) {
      setActiveDestinationPage(null);
      if (window.location.hash.startsWith('#destination/')) {
        window.history.pushState(
          null,
          '',
          window.location.pathname + window.location.search,
        );
      }
      if (sectionId === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
      return;
    }

    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectStory = (
    storyId: string,
    dest: DestinationKey | 'All',
  ) => {
    setSelectedStoryId(storyId);
    setSelectedMegaCategory('All');
    if (dest !== 'All') {
      setHeroDestination(dest);
    }
  };

  const handleSelectDestinationFromMega = (dest: DestinationKey) => {
    openDestinationPage(dest);
  };

  const handleSelectMegaCategory = (cat: MegaCategory) => {
    setSelectedMegaCategory(cat);
    setSelectedStoryId('all');
    setSelectedMonth('All');
    scrollToSection('packages');
  };

  const handleToggleWinterFilter = () => {
    if (selectedMonth === 'Dec') {
      setSelectedMonth('All');
    } else {
      setSelectedMonth('Dec');
      setSelectedStoryId('all');
      setSelectedMegaCategory('All');
    }
    scrollToSection('packages');
  };

  const handleSearchSubmit = (query: string) => {
    setSearchQuery(query);
    setSelectedStoryId('all');
    scrollToSection('packages');
  };

  const handleUpdateCustomDraft = (params: {
    destination: DestinationKey;
    days: number;
    travellers: number;
    stayTier: StayTier;
    transport: TransportMode;
    pickupCity: string;
    selectedActivityIds: string[];
  }) => {
    setCustomDraft(calculateCustomDraft(params));
  };

  const handleCustomizeDestination = (dest: DestinationKey) => {
    setCustomDraft(
      calculateCustomDraft({
        destination: dest,
        days: 5,
        travellers: customDraft.travellers,
        stayTier: customDraft.stayTier,
        transport: customDraft.transport,
        pickupCity: customDraft.pickupCity,
        selectedActivityIds: DESTINATIONS[dest].popularActivities
          .slice(0, 2)
          .map((a) => a.id),
      }),
    );
    scrollToSection('planner');
  };

  const handleCustomizePackage = (pkg: TourPackage) => {
    setDetailPkg(null);
    setCustomDraft(
      calculateCustomDraft({
        destination: pkg.destination,
        days: pkg.durationDays,
        travellers: 2,
        stayTier: '4-Star Heritage & Resort',
        transport: 'Private AC Innova Crysta',
        pickupCity: 'Delhi NCR',
        selectedActivityIds: DESTINATIONS[pkg.destination].popularActivities
          .slice(0, 2)
          .map((a) => a.id),
      }),
    );
    scrollToSection('planner');
  };

  const handleConfirmBooking = (newBooking: TripBooking) => {
    const bookingWithFlag: TripBooking = { ...newBooking, syncedToSheet: false };
    setBookings((prev) => [bookingWithFlag, ...prev]);

    if (sheetsAccessToken && sheetConfig) {
      const targetSheet = sheetConfig;
      void appendBookingToSheet(
        sheetsAccessToken,
        targetSheet.meta.spreadsheetId,
        targetSheet.bookingTab,
        bookingWithFlag,
      )
        .then(() => {
          setBookings((prev) =>
            prev.map((b) =>
              b.bookingRef === bookingWithFlag.bookingRef
                ? { ...b, syncedToSheet: true }
                : b,
            ),
          );
          setLastSyncError(null);
          setLastSyncNotice(
            `Booking ${bookingWithFlag.bookingRef} auto-saved to "${targetSheet.meta.title}".`,
          );
          setSyncRevision((r) => r + 1);
        })
        .catch((err) => {
          const msg = err instanceof Error ? err.message : 'Google Sheets write error';
          if (msg === 'UNAUTHORIZED') {
            setSheetsAccessToken(null);
            setLastSyncError('Google session expired. Sign in again to sync queued bookings.');
          } else {
            setLastSyncError(`Auto-sync failed: ${msg}`);
          }
          setLastSyncNotice(
            `Booking ${bookingWithFlag.bookingRef} saved locally & queued for Google Sheets sync.`,
          );
        });
    }

    if (isValidAppsScriptUrl(webhookUrl)) {
      void postToAppsScriptWebhook(webhookUrl, {
        bookings: [bookingWithFlag],
      })
        .then(() => {
          setBookings((prev) =>
            prev.map((b) =>
              b.bookingRef === bookingWithFlag.bookingRef
                ? { ...b, syncedToSheet: true }
                : b,
            ),
          );
          setLastSyncError(null);
          setLastSyncNotice(
            `Booking ${bookingWithFlag.bookingRef} synced to Google Sheet via Webhook.`,
          );
        })
        .catch(() => {
          // Leave queued if offline
        });
    }
  };

  const handleSubmitInquiry = (inquiry: CallbackInquiry) => {
    const inquiryWithFlag: CallbackInquiry = { ...inquiry, syncedToSheet: false };
    setInquiries((prev) => [inquiryWithFlag, ...prev]);

    if (sheetsAccessToken && sheetConfig) {
      const targetSheet = sheetConfig;
      void appendInquiryToSheet(
        sheetsAccessToken,
        targetSheet.meta.spreadsheetId,
        targetSheet.inquiryTab,
        inquiryWithFlag,
      )
        .then(() => {
          setInquiries((prev) =>
            prev.map((inq) =>
              inq.id === inquiryWithFlag.id ? { ...inq, syncedToSheet: true } : inq,
            ),
          );
          setLastSyncError(null);
          setLastSyncNotice(
            `Callback lead ${inquiryWithFlag.name} auto-saved to "${targetSheet.meta.title}".`,
          );
          setSyncRevision((r) => r + 1);
        })
        .catch((err) => {
          const msg = err instanceof Error ? err.message : 'Google Sheets write error';
          if (msg === 'UNAUTHORIZED') {
            setSheetsAccessToken(null);
            setLastSyncError('Google session expired. Sign in again to sync callback inquiries.');
          } else {
            setLastSyncError(`Auto-sync failed: ${msg}`);
          }
          setLastSyncNotice(
            `Callback lead ${inquiryWithFlag.name} saved locally & queued for Google Sheets sync.`,
          );
        });
    }

    if (isValidAppsScriptUrl(webhookUrl)) {
      void postToAppsScriptWebhook(webhookUrl, {
        inquiries: [inquiryWithFlag],
      })
        .then(() => {
          setInquiries((prev) =>
            prev.map((inq) =>
              inq.id === inquiryWithFlag.id ? { ...inq, syncedToSheet: true } : inq,
            ),
          );
          setLastSyncError(null);
          setLastSyncNotice(
            `Callback lead ${inquiryWithFlag.name} synced to Google Sheet via Webhook.`,
          );
        })
        .catch(() => {
          // Leave queued if offline
        });
    }
  };

  const handleToggleChecklistItem = (bookingRef: string, itemId: string) => {
    setBookings((prev) =>
      prev.map((b) =>
        b.bookingRef === bookingRef
          ? {
              ...b,
              checklist: b.checklist.map((item) =>
                item.id === itemId ? { ...item, checked: !item.checked } : item,
              ),
            }
          : b,
      ),
    );
  };

  const handleAddChecklistItem = (bookingRef: string, label: string) => {
    setBookings((prev) =>
      prev.map((b) =>
        b.bookingRef === bookingRef
          ? {
              ...b,
              checklist: [
                ...b.checklist,
                { id: `chk-${Date.now()}`, label, checked: false },
              ],
            }
          : b,
      ),
    );
  };

  const handlePayRemainingBalance = (
    bookingRef: string,
    transactionRef: string,
    paymentMethod: 'UPI' | 'Bank Transfer',
    paymentScreenshotName?: string,
    paymentScreenshotDataUrl?: string,
  ) => {
    const existingBooking = bookings.find((b) => b.bookingRef === bookingRef);
    const updatedBooking: TripBooking | null = existingBooking
      ? {
          ...existingBooking,
          paidAmount: existingBooking.totalAmount,
          balanceDue: 0,
          paymentMethod,
          paymentStatus: 'Paid in Full',
          transactionRef: existingBooking.transactionRef
            ? `${existingBooking.transactionRef} | BAL:${transactionRef}`
            : transactionRef,
          paymentScreenshotName:
            paymentScreenshotName || existingBooking.paymentScreenshotName,
          paymentScreenshotDataUrl:
            paymentScreenshotDataUrl || existingBooking.paymentScreenshotDataUrl,
          paymentVerification: 'Screenshot Uploaded',
          syncedToSheet: false,
        }
      : null;

    setBookings((prev) =>
      prev.map((b) => (b.bookingRef === bookingRef && updatedBooking ? updatedBooking : b)),
    );

    if (updatedBooking && sheetsAccessToken && sheetConfig) {
      const targetSheet = sheetConfig;
      void upsertBookingToSheet(
        sheetsAccessToken,
        targetSheet.meta.spreadsheetId,
        targetSheet.bookingTab,
        updatedBooking,
      )
        .then(() => {
          setBookings((prev) =>
            prev.map((b) =>
              b.bookingRef === bookingRef ? { ...b, syncedToSheet: true } : b,
            ),
          );
          setLastSyncError(null);
          setLastSyncNotice(
            `Balance payment for ${bookingRef} updated in "${targetSheet.meta.title}".`,
          );
          setSyncRevision((r) => r + 1);
        })
        .catch((err) => {
          const msg = err instanceof Error ? err.message : 'Google Sheets update error';
          if (msg === 'UNAUTHORIZED') {
            setSheetsAccessToken(null);
            setLastSyncError('Google session expired. Sign in again to push balance update.');
          } else {
            setLastSyncError(`Balance sync failed: ${msg}`);
          }
        });
    }

    if (updatedBooking && isValidAppsScriptUrl(webhookUrl)) {
      void postToAppsScriptWebhook(webhookUrl, { bookings: [updatedBooking] })
        .then(() => {
          setBookings((prev) =>
            prev.map((b) =>
              b.bookingRef === bookingRef ? { ...b, syncedToSheet: true } : b,
            ),
          );
        })
        .catch(() => {
          // Ignore offline error
        });
    }
  };

  const handleRescheduleDate = (bookingRef: string, newDate: string) => {
    if (!newDate) return;
    const existing = bookings.find((b) => b.bookingRef === bookingRef);
    const updatedBooking = existing
      ? { ...existing, startDate: newDate, syncedToSheet: false }
      : null;

    setBookings((prev) =>
      prev.map((b) => (b.bookingRef === bookingRef && updatedBooking ? updatedBooking : b)),
    );

    if (updatedBooking && sheetsAccessToken && sheetConfig) {
      const targetSheet = sheetConfig;
      void upsertBookingToSheet(
        sheetsAccessToken,
        targetSheet.meta.spreadsheetId,
        targetSheet.bookingTab,
        updatedBooking,
      )
        .then(() => {
          setBookings((prev) =>
            prev.map((b) =>
              b.bookingRef === bookingRef ? { ...b, syncedToSheet: true } : b,
            ),
          );
          setLastSyncError(null);
          setLastSyncNotice(
            `New date (${newDate}) for ${bookingRef} updated in "${targetSheet.meta.title}".`,
          );
          setSyncRevision((r) => r + 1);
        })
        .catch(() => {
          // Leave queued with syncedToSheet: false
        });
    }

    if (updatedBooking && isValidAppsScriptUrl(webhookUrl)) {
      void postToAppsScriptWebhook(webhookUrl, { bookings: [updatedBooking] })
        .then(() => {
          setBookings((prev) =>
            prev.map((b) =>
              b.bookingRef === bookingRef ? { ...b, syncedToSheet: true } : b,
            ),
          );
        })
        .catch(() => {
          // Ignore offline error
        });
    }
  };

  const handleToggleHelpful = (reviewId: string) => {
    setHelpfulIds((prev) =>
      prev.includes(reviewId)
        ? prev.filter((id) => id !== reviewId)
        : [...prev, reviewId],
    );
  };

  const pendingBookings = bookings.filter((b) => !b.syncedToSheet);
  const pendingInquiries = inquiries.filter((inq) => !inq.syncedToSheet);

  return (
    <div className="min-h-screen flex flex-col bg-white text-navy-900">
      <Header
        activeTripsCount={bookings.length}
        winterModeActive={selectedMonth === 'Dec' || selectedMonth === 'Jan'}
        onNavigate={scrollToSection}
        onSelectDestination={handleSelectDestinationFromMega}
        onSelectMegaCategory={handleSelectMegaCategory}
        onToggleWinterFilter={handleToggleWinterFilter}
        onSearchSubmit={handleSearchSubmit}
        onViewPackage={(pkg) => setDetailPkg(pkg)}
      />

      <main className="flex-1">
        {activeDestinationPage ? (
          <DestinationPage
            destination={activeDestinationPage}
            reviews={reviews}
            paymentConfig={paymentConfig}
            onBackHome={() => scrollToSection('top')}
            onSwitchDestination={openDestinationPage}
            onViewPackage={(pkg) => setDetailPkg(pkg)}
            onConfirmBooking={handleConfirmBooking}
            onSubmitInquiry={handleSubmitInquiry}
            onGoToMyTrips={() => scrollToSection('my-trips')}
          />
        ) : (
          <>
            <HeroSection
              activeDestination={heroDestination}
              onOpenDepartures={() => scrollToSection('departures')}
              onOpenPlanner={() => handleCustomizeDestination(heroDestination)}
              onExplorePackages={() => {
                const matchingStory = STORY_CIRCLES.find(
                  (s) => s.destination === heroDestination,
                );
                setSelectedStoryId(matchingStory ? matchingStory.id : 'all');
                scrollToSection('packages');
              }}
              onOpenDestinationPage={openDestinationPage}
            />

            <PackagesCatalog
              selectedStoryId={selectedStoryId}
              onSelectStory={(storyId, dest) => handleSelectStory(storyId, dest)}
              selectedMonth={selectedMonth}
              onMonthChange={setSelectedMonth}
              selectedMegaCategory={selectedMegaCategory}
              onMegaCategoryChange={setSelectedMegaCategory}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              onViewPackage={(pkg) => setDetailPkg(pkg)}
              onBookPackage={(pkg) => setBookingTarget({ type: 'package', pkg })}
              onActivateWinterBanner={() => {
                setSelectedStoryId('all');
                setSelectedMegaCategory('All');
                setSelectedMonth('Dec');
                scrollToSection('packages');
              }}
              onOpenDestinationPage={openDestinationPage}
            />

            <FavoritesAndDifference
              onViewPackage={(pkg) => setDetailPkg(pkg)}
              onBookPackage={(pkg) => setBookingTarget({ type: 'package', pkg })}
              onOpenPlanner={() => scrollToSection('planner')}
            />

            <DestinationExplorer
              activeDest={heroDestination}
              onReserveBatch={(pkg, batchDate) =>
                setBookingTarget({ type: 'package', pkg, preselectedBatchDate: batchDate })
              }
              onCustomizeDestination={handleCustomizeDestination}
            />

            <CustomTripPlanner
              draft={customDraft}
              onUpdateDraft={handleUpdateCustomDraft}
              onProceedToBooking={(draft) => setBookingTarget({ type: 'custom', draft })}
            />

            <ReviewsSection
              reviews={reviews}
              helpfulVotedIds={helpfulIds}
              onToggleHelpful={handleToggleHelpful}
              onAddReview={(rev) => setReviews((prev) => [rev, ...prev])}
            />

            <MyTripsManager
              bookings={bookings}
              paymentConfig={paymentConfig}
              onToggleChecklistItem={handleToggleChecklistItem}
              onAddChecklistItem={handleAddChecklistItem}
              onPayRemainingBalance={handlePayRemainingBalance}
              onRescheduleDate={handleRescheduleDate}
              onScrollToPackages={() => scrollToSection('packages')}
            />
          </>
        )}

        <SupportAndFooter
          onNavigate={scrollToSection}
          onSelectDestination={openDestinationPage}
          onSubmitInquiry={handleSubmitInquiry}
          onOpenOwnerPanel={() => setOwnerPanelOpen(true)}
        />
      </main>

      <PackageDetailModal
        pkg={detailPkg}
        reviews={
          detailPkg
            ? reviews.filter((r) => r.destination === detailPkg.destination)
            : []
        }
        onClose={() => setDetailPkg(null)}
        onBookPackage={(pkg) => {
          setDetailPkg(null);
          setBookingTarget({ type: 'package', pkg });
        }}
        onCustomizePackage={handleCustomizePackage}
      />

      <BookingModal
        key={
          bookingTarget
            ? bookingTarget.type === 'package'
              ? `${bookingTarget.pkg.id}-${bookingTarget.preselectedBatchDate ?? ''}`
              : `${bookingTarget.draft.id}-${bookingTarget.draft.totalPrice}`
            : 'closed'
        }
        target={bookingTarget}
        paymentConfig={paymentConfig}
        onClose={() => setBookingTarget(null)}
        onConfirmBooking={handleConfirmBooking}
        onGoToMyTrips={() => scrollToSection('my-trips')}
      />

      {ownerPanelOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Owner Google Sheets and Payment Settings"
          className="fixed inset-0 z-50 bg-navy-950/70 backdrop-blur-xs overflow-y-auto p-3 sm:p-6"
          onClick={() => setOwnerPanelOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[1200px] mx-auto bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-4"
          >
            <div className="px-5 py-3.5 bg-navy-900 text-white flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-saffron-400">
                  Private Owner Panel
                </p>
                <p className="text-sm font-medium truncate">
                  Google Sheets Auto-Sync (duttshubham58@gmail.com) &amp; Payment Receiver
                </p>
              </div>
              <button
                type="button"
                aria-label="Close Owner Panel"
                onClick={() => setOwnerPanelOpen(false)}
                className="w-9 h-9 rounded-lg bg-navy-800 hover:bg-navy-700 text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <GoogleSheetsSyncPanel
              connectedSheet={sheetConfig?.meta ?? null}
              bookingSheetTab={sheetConfig?.bookingTab ?? 'Bookings'}
              inquirySheetTab={sheetConfig?.inquiryTab ?? 'Inquiries'}
              webhookUrl={webhookUrl}
              onSaveWebhookUrl={setWebhookUrl}
              onConnectSheet={handleConnectSheet}
              onDisconnectSheet={handleDisconnectSheet}
              onAuthChange={handleAuthChange}
              allBookings={bookings}
              allInquiries={inquiries}
              pendingBookings={pendingBookings}
              pendingInquiries={pendingInquiries}
              onMarkSynced={handleMarkSynced}
              onMergeDemoRecords={handleMergeDemoRecords}
              lastSyncNotice={lastSyncNotice}
              lastSyncError={lastSyncError}
              syncRevision={syncRevision}
              paymentConfig={paymentConfig}
              onUpdatePaymentConfig={setPaymentConfig}
            />
          </div>
        </div>
      )}
    </div>
  );
}
