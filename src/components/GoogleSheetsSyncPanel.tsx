import { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  LogOut,
  Plus,
  RefreshCw,
  Send,
  Table2,
  Webhook,
} from 'lucide-react';
import {
  getSheetsAccessToken,
  initGoogleAuth,
  signInWithGoogleSheets,
  signOutGoogleSheets,
} from '../lib/googleAuth';
import {
  batchSyncPending,
  BOOKING_SHEET_HEADERS,
  createMokshaSpreadsheet,
  ensureMokshaTabsAndHeaders,
  extractSpreadsheetId,
  formatBookingRow,
  formatInquiryRow,
  getSpreadsheetMetadata,
  INQUIRY_SHEET_HEADERS,
  readSheetRows,
  SpreadsheetMetadata,
} from '../lib/googleSheets';
import {
  downloadCsvFile,
  isValidAppsScriptUrl,
  MOKSHA_APPS_SCRIPT_CODE,
  postToAppsScriptWebhook,
} from '../lib/sheetWebhook';
import {
  CallbackInquiry,
  MerchantPaymentConfig,
  TripBooking,
} from '../types/travel';

interface GoogleSheetsSyncPanelProps {
  connectedSheet: SpreadsheetMetadata | null;
  bookingSheetTab: string;
  inquirySheetTab: string;
  webhookUrl: string;
  onSaveWebhookUrl: (url: string) => void;
  onConnectSheet: (
    meta: SpreadsheetMetadata,
    bookingTab: string,
    inquiryTab: string,
  ) => void;
  onDisconnectSheet: () => void;
  onAuthChange: (token: string | null) => void;
  allBookings: TripBooking[];
  allInquiries: CallbackInquiry[];
  pendingBookings: TripBooking[];
  pendingInquiries: CallbackInquiry[];
  onMarkSynced: (bookingRefs: string[], inquiryIds: string[]) => void;
  onMergeDemoRecords: () => {
    demoBookings: TripBooking[];
    demoInquiries: CallbackInquiry[];
  };
  lastSyncNotice: string | null;
  lastSyncError?: string | null;
  syncRevision?: number;
  paymentConfig?: MerchantPaymentConfig;
  onUpdatePaymentConfig?: (next: MerchantPaymentConfig) => void;
}

type ConfirmAction =
  | { type: 'create' }
  | { type: 'sync'; syncAll: boolean }
  | { type: 'push-demo' }
  | {
      type: 'connect-existing';
      meta: SpreadsheetMetadata;
      bookingTab: string;
      inquiryTab: string;
    };

export function GoogleSheetsSyncPanel({
  connectedSheet,
  bookingSheetTab,
  inquirySheetTab,
  webhookUrl,
  onSaveWebhookUrl,
  onConnectSheet,
  onDisconnectSheet,
  onAuthChange,
  allBookings,
  allInquiries,
  pendingBookings,
  pendingInquiries,
  onMarkSynced,
  onMergeDemoRecords,
  lastSyncNotice,
  lastSyncError,
  syncRevision = 0,
  paymentConfig,
  onUpdatePaymentConfig,
}: GoogleSheetsSyncPanelProps) {
  const [panelMode, setPanelMode] = useState<'webhook' | 'oauth' | 'records'>(
    'webhook',
  );
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [editingPaymentReceiver, setEditingPaymentReceiver] = useState(false);
  const [paymentDraft, setPaymentDraft] = useState<MerchantPaymentConfig | null>(
    paymentConfig ?? null,
  );
  const [paymentSavedMsg, setPaymentSavedMsg] = useState<string | null>(null);

  const [sheetUrlInput, setSheetUrlInput] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Permanent Webhook State
  const [webhookDraft, setWebhookDraft] = useState(webhookUrl);
  const [webhookBusy, setWebhookBusy] = useState(false);
  const [webhookStatus, setWebhookStatus] = useState<string | null>(null);
  const [webhookError, setWebhookError] = useState<string | null>(null);
  const [copiedScript, setCopiedScript] = useState(false);

  const [liveRows, setLiveRows] = useState<string[][]>([]);
  const [isLoadingRows, setIsLoadingRows] = useState(false);
  const [activePreviewTab, setActivePreviewTab] = useState<'bookings' | 'inquiries'>(
    'bookings',
  );

  // Confirmation modal state for mutating operations
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);

  useEffect(() => {
    setWebhookDraft(webhookUrl);
  }, [webhookUrl]);

  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (signedInUser, accessToken) => {
        setGoogleUser(signedInUser);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        onAuthChange(accessToken);
      },
      () => {
        setGoogleUser(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
        onAuthChange(null);
      },
    );
    return unsubscribe;
  }, [onAuthChange]);

  const fetchLivePreview = async (
    sheetMeta: SpreadsheetMetadata,
    tabName: string,
  ) => {
    const token = getSheetsAccessToken();
    if (!token) return;
    setIsLoadingRows(true);
    setActionError(null);
    try {
      const rows = await readSheetRows(token, sheetMeta.spreadsheetId, tabName);
      setLiveRows(rows);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to read sheet rows.';
      if (msg === 'UNAUTHORIZED') {
        setNeedsAuth(true);
        onAuthChange(null);
        setActionError('Google session expired. Please sign in with Google again.');
      } else {
        setActionError(msg);
      }
    } finally {
      setIsLoadingRows(false);
    }
  };

  useEffect(() => {
    if (!needsAuth && connectedSheet) {
      const targetTab =
        activePreviewTab === 'bookings' ? bookingSheetTab : inquirySheetTab;
      if (targetTab) {
        void fetchLivePreview(connectedSheet, targetTab);
      }
    } else {
      setLiveRows([]);
    }
  }, [
    needsAuth,
    connectedSheet,
    activePreviewTab,
    bookingSheetTab,
    inquirySheetTab,
    syncRevision,
  ]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    setActionError(null);
    try {
      const res = await signInWithGoogleSheets();
      if (res) {
        setGoogleUser(res.user);
        setNeedsAuth(false);
        onAuthChange(res.accessToken);
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Google sign-in was cancelled or blocked. Please allow pop-ups and try again.';
      setAuthError(msg);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutGoogleSheets();
    setGoogleUser(null);
    setNeedsAuth(true);
    setLiveRows([]);
    onAuthChange(null);
  };

  const handleConnectExisting = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getSheetsAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    const id = extractSpreadsheetId(sheetUrlInput);
    if (!id || id.length < 15) {
      setActionError('Paste a valid Google Sheets URL or Spreadsheet ID.');
      return;
    }
    setIsBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const meta = await getSpreadsheetMetadata(token, id);
      const bookingsTab =
        meta.sheetNames.find((n) => n.toLowerCase().includes('book')) || 'Bookings';
      const inquiriesTab =
        meta.sheetNames.find((n) => n.toLowerCase().includes('inquir')) || 'Inquiries';

      setConfirmAction({
        type: 'connect-existing',
        meta,
        bookingTab: bookingsTab,
        inquiryTab: inquiriesTab,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not access that Google Sheet.';
      if (msg === 'UNAUTHORIZED') {
        setNeedsAuth(true);
        onAuthChange(null);
      }
      setActionError(msg);
    } finally {
      setIsBusy(false);
    }
  };

  const executeConfirmedConnectExisting = async (
    action: Extract<ConfirmAction, { type: 'connect-existing' }>,
  ) => {
    setConfirmAction(null);
    const token = getSheetsAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setIsBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const prepared = await ensureMokshaTabsAndHeaders(
        token,
        action.meta,
        action.bookingTab,
        action.inquiryTab,
      );

      await batchSyncPending(
        token,
        prepared.meta.spreadsheetId,
        prepared.bookingTab,
        prepared.inquiryTab,
        allBookings,
        allInquiries,
      );

      onMarkSynced(
        allBookings.map((b) => b.bookingRef),
        allInquiries.map((i) => i.id),
      );
      onConnectSheet(prepared.meta, prepared.bookingTab, prepared.inquiryTab);
      setSheetUrlInput('');
      setActionSuccess(
        `Linked "${prepared.meta.title}" and synced ${allBookings.length} booking(s) & ${allInquiries.length} inquiry(ies).`,
      );
      const targetTab =
        activePreviewTab === 'bookings' ? prepared.bookingTab : prepared.inquiryTab;
      await fetchLivePreview(prepared.meta, targetTab);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to initialize linked sheet.';
      if (msg === 'UNAUTHORIZED') {
        setNeedsAuth(true);
        onAuthChange(null);
      }
      setActionError(msg);
    } finally {
      setIsBusy(false);
    }
  };

  const executeConfirmedCreate = async () => {
    setConfirmAction(null);
    const token = getSheetsAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setIsBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const meta = await createMokshaSpreadsheet(token);
      if (allBookings.length > 0 || allInquiries.length > 0) {
        await batchSyncPending(
          token,
          meta.spreadsheetId,
          'Bookings',
          'Inquiries',
          allBookings,
          allInquiries,
        );
        onMarkSynced(
          allBookings.map((b) => b.bookingRef),
          allInquiries.map((i) => i.id),
        );
      }
      onConnectSheet(meta, 'Bookings', 'Inquiries');
      setActionSuccess(
        `Created "${meta.title}" and synced ${allBookings.length} booking(s) & ${allInquiries.length} inquiry(ies).`,
      );
      await fetchLivePreview(meta, 'Bookings');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to create spreadsheet.';
      if (msg === 'UNAUTHORIZED') {
        setNeedsAuth(true);
        onAuthChange(null);
      }
      setActionError(msg);
    } finally {
      setIsBusy(false);
    }
  };

  const executeConfirmedSync = async (syncAll: boolean) => {
    setConfirmAction(null);
    const token = getSheetsAccessToken();
    if (!token || !connectedSheet) return;
    const bookingsToPush = syncAll ? allBookings : pendingBookings;
    const inquiriesToPush = syncAll ? allInquiries : pendingInquiries;

    setIsBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await batchSyncPending(
        token,
        connectedSheet.spreadsheetId,
        bookingSheetTab,
        inquirySheetTab,
        bookingsToPush,
        inquiriesToPush,
      );
      onMarkSynced(
        bookingsToPush.map((b) => b.bookingRef),
        inquiriesToPush.map((i) => i.id),
      );
      setActionSuccess(
        `Updated ${bookingsToPush.length} booking(s) and ${inquiriesToPush.length} inquiry(ies) in Google Sheets.`,
      );
      const targetTab =
        activePreviewTab === 'bookings' ? bookingSheetTab : inquirySheetTab;
      await fetchLivePreview(connectedSheet, targetTab);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sync failed.';
      if (msg === 'UNAUTHORIZED') {
        setNeedsAuth(true);
        onAuthChange(null);
      }
      setActionError(msg);
    } finally {
      setIsBusy(false);
    }
  };

  const handleSaveAndSyncWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = webhookDraft.trim();
    if (!isValidAppsScriptUrl(cleaned)) {
      setWebhookError(
        'Paste a valid Google Apps Script Web App URL (https://script.google.com/macros/s/.../exec).',
      );
      setWebhookStatus(null);
      return;
    }

    setWebhookBusy(true);
    setWebhookError(null);
    setWebhookStatus(null);
    try {
      onSaveWebhookUrl(cleaned);
      await postToAppsScriptWebhook(cleaned, {
        bookings: allBookings,
        inquiries: allInquiries,
      });
      onMarkSynced(
        allBookings.map((b) => b.bookingRef),
        allInquiries.map((i) => i.id),
      );
      setWebhookStatus(
        `Webhook saved & ${allBookings.length} booking(s) + ${allInquiries.length} inquiry(ies) sent to your Google Sheet! Every future booking will auto-update 24/7 without sign-in.`,
      );
    } catch (err) {
      setWebhookError(
        err instanceof Error ? err.message : 'Unable to send data to webhook URL.',
      );
    } finally {
      setWebhookBusy(false);
    }
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(MOKSHA_APPS_SCRIPT_CODE);
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 2500);
    } catch {
      setCopiedScript(false);
    }
  };

  const handlePushDemoRecords = async (confirmedOAuth = false) => {
    const token = getSheetsAccessToken();
    const hasOAuthSheet = Boolean(token && connectedSheet);
    const trimmedDraft = webhookDraft.trim();
    const effectiveWebhookUrl = isValidAppsScriptUrl(webhookUrl)
      ? webhookUrl
      : isValidAppsScriptUrl(trimmedDraft)
        ? trimmedDraft
        : '';
    const hasValidWebhook = Boolean(effectiveWebhookUrl);

    if (hasOAuthSheet && !confirmedOAuth) {
      setConfirmAction({ type: 'push-demo' });
      return;
    }

    setConfirmAction(null);
    const { demoBookings, demoInquiries } = onMergeDemoRecords();
    setActionError(null);
    setActionSuccess(null);
    setWebhookError(null);
    setWebhookStatus(null);

    if (!hasOAuthSheet && !hasValidWebhook) {
      setActionSuccess(
        'Added 10 demo bookings & 2 inquiries to the Master Table. Link your Google Sheet (OAuth or Webhook) to push all 10 rows live.',
      );
      setWebhookStatus(
        'Added 10 demo bookings & 2 inquiries locally. Paste your Apps Script Web App URL above to send all 10 rows to your Google Sheet.',
      );
      return;
    }

    setIsBusy(true);
    setWebhookBusy(true);
    try {
      const messages: string[] = [];

      if (hasOAuthSheet && token && connectedSheet) {
        await batchSyncPending(
          token,
          connectedSheet.spreadsheetId,
          bookingSheetTab,
          inquirySheetTab,
          demoBookings,
          demoInquiries,
        );
        messages.push(
          `Synced 10 demo bookings & 2 inquiries to "${connectedSheet.title}".`,
        );
        const targetTab =
          activePreviewTab === 'bookings' ? bookingSheetTab : inquirySheetTab;
        await fetchLivePreview(connectedSheet, targetTab);
      }

      if (hasValidWebhook) {
        if (effectiveWebhookUrl !== webhookUrl) {
          onSaveWebhookUrl(effectiveWebhookUrl);
        }
        await postToAppsScriptWebhook(effectiveWebhookUrl, {
          bookings: demoBookings,
          inquiries: demoInquiries,
        });
        messages.push('Sent 10 demo bookings & 2 inquiries via Sheet Webhook.');
      }

      onMarkSynced(
        demoBookings.map((b) => b.bookingRef),
        demoInquiries.map((i) => i.id),
      );
      const summary = messages.join(' ');
      setActionSuccess(summary);
      setWebhookStatus(summary);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to push 10 demo entries.';
      if (msg === 'UNAUTHORIZED') {
        setNeedsAuth(true);
        onAuthChange(null);
      }
      setActionError(msg);
      setWebhookError(msg);
    } finally {
      setIsBusy(false);
      setWebhookBusy(false);
    }
  };

  const pendingTotal = pendingBookings.length + pendingInquiries.length;
  const isSheetActive = (!needsAuth && Boolean(connectedSheet)) || isValidAppsScriptUrl(webhookUrl);

  return (
    <section
      id="sheets-sync"
      className="py-12 sm:py-16 bg-navy-50/50 border-t border-b border-slate-200"
    >
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-saffron-700">
              Private Owner Panel · duttshubham58@gmail.com
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-navy-900 tracking-tight">
              Automatic Google Sheet Sync &amp; Payment Receiver
            </h2>
            <p className="text-sm text-slate-600">
              This panel is hidden from customers. Connect your Google Sheet once below
              so every booking form submitted on the site automatically arrives in{' '}
              <strong>duttshubham58@gmail.com</strong>&apos;s Google Sheet 24/7.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            {isSheetActive ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {connectedSheet && !needsAuth
                    ? `Linked: ${connectedSheet.title}`
                    : 'Permanent Sheet Webhook Active'}
                </span>
              </span>
            ) : connectedSheet && needsAuth ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Sheet Saved — Sign in to resume live sync</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 px-3 py-1.5 rounded-lg">
                <FileSpreadsheet className="w-3.5 h-3.5 text-saffron-600" />
                <span>Choose a Sync Method Below</span>
              </span>
            )}

            {pendingTotal > 0 && (
              <span className="text-xs font-semibold text-saffron-700 bg-saffron-50 border border-saffron-200 px-3 py-1.5 rounded-lg tabular-nums">
                {pendingTotal} unsynced record{pendingTotal === 1 ? '' : 's'} queued
              </span>
            )}
          </div>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPanelMode('webhook')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border cursor-pointer transition-colors ${
              panelMode === 'webhook'
                ? 'bg-navy-900 text-white border-navy-900'
                : 'bg-white text-navy-900 border-slate-200 hover:border-saffron-400'
            }`}
          >
            <Webhook className="w-3.5 h-3.5" />
            <span>1. 24/7 Auto-Sync Webhook (Recommended)</span>
          </button>

          <button
            type="button"
            onClick={() => setPanelMode('oauth')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border cursor-pointer transition-colors ${
              panelMode === 'oauth'
                ? 'bg-navy-900 text-white border-navy-900'
                : 'bg-white text-navy-900 border-slate-200 hover:border-saffron-400'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>2. Google Account Link</span>
          </button>

          <button
            type="button"
            onClick={() => setPanelMode('records')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border cursor-pointer transition-colors ${
              panelMode === 'records'
                ? 'bg-navy-900 text-white border-navy-900'
                : 'bg-white text-navy-900 border-slate-200 hover:border-saffron-400'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>
              3. Live Master Table &amp; CSV ({allBookings.length + allInquiries.length})
            </span>
          </button>
        </div>

        {/* PANEL 1: Google OAuth + Sheets API */}
        {panelMode === 'oauth' && (
          <>
            {isCheckingAuth ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 flex items-center gap-3 text-sm text-slate-600">
                <RefreshCw className="w-4 h-4 animate-spin text-saffron-600" />
                <span>Checking Google Sheets connection...</span>
              </div>
            ) : needsAuth ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                  <div className="space-y-2 max-w-xl">
                    <div className="flex items-center gap-2.5 text-slate-900">
                      <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                      <h3 className="font-display text-lg font-semibold">
                        {connectedSheet
                          ? `Reconnect Google to sync with "${connectedSheet.title}"`
                          : 'Sign in with Google to create or link your spreadsheet'}
                      </h3>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {connectedSheet
                        ? 'Your spreadsheet link is saved. Sign in with Google to refresh your session token and push queued updates.'
                        : 'Click "Sign in with Google", tick the Google Sheets permission checkbox, and then create a new sheet or paste your existing Sheet link.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleSignIn}
                    disabled={isSigningIn}
                    className="inline-flex items-center gap-3 px-4 py-2.5 bg-white border border-slate-300 rounded-lg shadow-xs hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer shrink-0 disabled:opacity-60"
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 48 48"
                      aria-hidden="true"
                      className="shrink-0"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                    <span className="text-sm font-medium text-slate-800">
                      {isSigningIn ? 'Signing in...' : 'Sign in with Google'}
                    </span>
                  </button>
                </div>

                {(authError || actionError) && (
                  <div className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-xl p-4 space-y-2.5">
                    <p className="font-semibold">{authError || actionError}</p>
                    <div className="flex flex-wrap items-center gap-3">
                      <a
                        href={typeof window !== 'undefined' ? window.location.href : '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-red-300 rounded-lg font-semibold text-navy-900 hover:bg-slate-50"
                      >
                        <span>Open App in New Full Tab</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => setPanelMode('webhook')}
                        className="px-3 py-1.5 bg-saffron-600 text-white rounded-lg font-semibold hover:bg-saffron-700 cursor-pointer"
                      >
                        Use Zero-Login Sheet Webhook Instead
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Signed-In Google Sheets Workspace */
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-semibold text-sm">
                      {(googleUser?.displayName || googleUser?.email || 'G')[0].toUpperCase()}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Connected as {googleUser?.displayName || 'Google User'}
                      </p>
                      <p className="text-xs text-slate-500">{googleUser?.email}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Disconnect Google</span>
                  </button>
                </div>

                {!connectedSheet ? (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                      <p className="text-sm font-semibold text-slate-900">
                        Option 1: Create &amp; link a new Google Sheet (Recommended)
                      </p>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Creates{' '}
                        <strong>Moksha Gateways - Bookings &amp; Client Leads</strong> in
                        your Google Drive with <strong>Bookings</strong> &amp;{' '}
                        <strong>Inquiries</strong> tabs and pushes your{' '}
                        {allBookings.length} booking(s) immediately.
                      </p>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmAction({ type: 'create' })}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-saffron-600 rounded-lg hover:bg-saffron-700 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{isBusy ? 'Creating...' : 'Create & Link New Sheet'}</span>
                      </button>
                    </div>

                    <form
                      onSubmit={handleConnectExisting}
                      className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3"
                    >
                      <p className="text-sm font-semibold text-navy-900">
                        Option 2: Link your existing Google Sheet URL
                      </p>
                      <p className="text-xs text-slate-600">
                        Paste your Google Sheet link or Spreadsheet ID below. We will add
                        Bookings &amp; Inquiries tabs with headers if missing and sync all
                        data.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <input
                          type="text"
                          value={sheetUrlInput}
                          onChange={(e) => setSheetUrlInput(e.target.value)}
                          placeholder="https://docs.google.com/spreadsheets/d/..."
                          className="flex-1 h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
                        />
                        <button
                          type="submit"
                          disabled={isBusy}
                          className="inline-flex items-center justify-center gap-1.5 h-10 px-4 text-xs font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer shrink-0 disabled:opacity-60"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>{isBusy ? 'Checking...' : 'Link Sheet'}</span>
                        </button>
                      </div>
                    </form>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Live Auto-Sync Enabled</span>
                        </div>
                        <p className="text-sm font-semibold text-navy-900">
                          {connectedSheet.title}
                        </p>
                        <p className="text-xs text-slate-600">
                          Bookings Tab: <strong>{bookingSheetTab}</strong> · Inquiries
                          Tab: <strong>{inquirySheetTab}</strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handlePushDemoRecords(false)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer disabled:opacity-60"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Add &amp; Sync 10 Demo Rows</span>
                        </button>

                        {pendingTotal > 0 ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              setConfirmAction({ type: 'sync', syncAll: false })
                            }
                            className="px-4 py-2 text-xs font-semibold text-white bg-saffron-600 rounded-lg hover:bg-saffron-700 cursor-pointer disabled:opacity-60"
                          >
                            Sync {pendingTotal} Queued Record
                            {pendingTotal === 1 ? '' : 's'}
                          </button>
                        ) : (
                          (allBookings.length > 0 || allInquiries.length > 0) && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                setConfirmAction({ type: 'sync', syncAll: true })
                              }
                              className="px-3.5 py-2 text-xs font-semibold text-saffron-700 bg-saffron-50 border border-saffron-200 rounded-lg hover:bg-saffron-100 cursor-pointer disabled:opacity-60"
                            >
                              Sync All ({allBookings.length + allInquiries.length})
                            </button>
                          )
                        )}

                        <a
                          href={connectedSheet.spreadsheetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                        >
                          <span>Open Google Sheet</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>

                        <button
                          type="button"
                          onClick={() => {
                            const tab =
                              activePreviewTab === 'bookings'
                                ? bookingSheetTab
                                : inquirySheetTab;
                            void fetchLivePreview(connectedSheet, tab);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Refresh</span>
                        </button>

                        <button
                          type="button"
                          onClick={onDisconnectSheet}
                          className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          Switch Sheet
                        </button>
                      </div>
                    </div>

                    {connectedSheet.sheetNames.length > 1 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div className="flex items-center gap-2">
                          <label className="font-semibold text-slate-700 whitespace-nowrap">
                            Bookings Tab:
                          </label>
                          <select
                            value={bookingSheetTab}
                            onChange={(e) =>
                              onConnectSheet(
                                connectedSheet,
                                e.target.value,
                                inquirySheetTab,
                              )
                            }
                            className="h-9 px-2.5 bg-white border border-slate-300 rounded-lg"
                          >
                            {connectedSheet.sheetNames.map((n) => (
                              <option key={n} value={n}>
                                {n}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="font-semibold text-slate-700 whitespace-nowrap">
                            Inquiries Tab:
                          </label>
                          <select
                            value={inquirySheetTab}
                            onChange={(e) =>
                              onConnectSheet(
                                connectedSheet,
                                bookingSheetTab,
                                e.target.value,
                              )
                            }
                            className="h-9 px-2.5 bg-white border border-slate-300 rounded-lg"
                          >
                            {connectedSheet.sheetNames.map((n) => (
                              <option key={n} value={n}>
                                {n}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}

                    {/* Live Google Sheet Preview */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex gap-1 p-1 bg-slate-100 rounded-lg">
                          <button
                            type="button"
                            onClick={() => setActivePreviewTab('bookings')}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                              activePreviewTab === 'bookings'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600'
                            }`}
                          >
                            {bookingSheetTab}
                          </button>
                          <button
                            type="button"
                            onClick={() => setActivePreviewTab('inquiries')}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                              activePreviewTab === 'inquiries'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600'
                            }`}
                          >
                            {inquirySheetTab}
                          </button>
                        </div>
                        <span className="text-xs text-slate-500 tabular-nums">
                          Live spreadsheet preview ({Math.max(0, liveRows.length - 1)}{' '}
                          data rows)
                        </span>
                      </div>

                      {isLoadingRows ? (
                        <div className="border border-slate-200 rounded-xl p-6 text-xs text-slate-500">
                          Loading live spreadsheet rows...
                        </div>
                      ) : liveRows.length === 0 ? (
                        <div className="border border-slate-200 rounded-xl p-6 text-xs text-slate-500">
                          No rows found in this tab yet. New client bookings or
                          inquiries will appear here automatically.
                        </div>
                      ) : (
                        <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-64">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead className="bg-slate-50 border-b border-slate-200">
                              <tr>
                                {liveRows[0].map((col, idx) => (
                                  <th
                                    key={`${col}-${idx}`}
                                    className="px-3 py-2 font-semibold text-slate-700 whitespace-nowrap"
                                  >
                                    {col}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {liveRows.slice(1).map((row, rIdx) => (
                                <tr key={rIdx} className="hover:bg-slate-50">
                                  {liveRows[0].map((_, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className="px-3 py-2 text-slate-600 whitespace-nowrap max-w-[220px] truncate"
                                    >
                                      {row[cIdx] ?? '—'}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {(actionError || lastSyncError) && (
                  <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {actionError || lastSyncError}
                  </p>
                )}
                {(actionSuccess || lastSyncNotice) && (
                  <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                    {actionSuccess || lastSyncNotice}
                  </p>
                )}
              </div>
            )}
          </>
        )}

        {/* PANEL 2: Permanent Zero-Login Google Apps Script Webhook */}
        {panelMode === 'webhook' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-semibold text-navy-900">
                Permanent Zero-Login Google Sheet Webhook (Recommended for Live Customers)
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Works even if Google Sign-In popup is blocked AND automatically logs every
                customer&apos;s booking &amp; callback lead to your Google Sheet 24/7
                without requiring login.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleSaveAndSyncWebhook}
                className="lg:col-span-6 bg-navy-50/70 border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-saffron-700">
                  Step 2: Paste your Google Apps Script Web App URL
                </p>
                <input
                  type="url"
                  value={webhookDraft}
                  onChange={(e) => setWebhookDraft(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full h-10 px-3 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500 font-mono"
                />
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="submit"
                    disabled={webhookBusy}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-saffron-600 hover:bg-saffron-700 rounded-lg cursor-pointer disabled:opacity-60"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>
                      {webhookBusy
                        ? 'Syncing...'
                        : 'Save Webhook & Push All Data Now'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={webhookBusy}
                    onClick={() => void handlePushDemoRecords(false)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Add &amp; Push 10 Demo Rows</span>
                  </button>

                  {webhookUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        onSaveWebhookUrl('');
                        setWebhookDraft('');
                        setWebhookStatus('Webhook cleared.');
                      }}
                      className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-700 cursor-pointer"
                    >
                      Remove Webhook
                    </button>
                  )}
                </div>

                {webhookError && (
                  <p className="text-xs font-medium text-red-700">{webhookError}</p>
                )}
                {webhookStatus && (
                  <p className="text-xs font-medium text-emerald-700">{webhookStatus}</p>
                )}
              </form>

              <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-navy-900">
                    Step 1: One-Time Sheet Setup (30 Seconds)
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyScript}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer text-navy-900"
                  >
                    {copiedScript ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Apps Script Code</span>
                      </>
                    )}
                  </button>
                </div>
                <ol className="text-xs text-slate-600 space-y-1.5 list-decimal pl-4">
                  <li>
                    Sign in to Google as <strong>duttshubham58@gmail.com</strong>, open
                    your Google Sheet → click{' '}
                    <strong>Extensions → Apps Script</strong>.
                  </li>
                  <li>
                    Delete existing code, paste the copied Moksha Gateways script, and
                    click <strong>Save</strong>.
                  </li>
                  <li>
                    Click <strong>Deploy → New deployment → Web app</strong>. Set{' '}
                    <em>Execute as: Me</em> and <em>Who has access: Anyone</em>.
                  </li>
                  <li>
                    Copy the <code className="font-mono">/exec</code> URL and paste it on
                    the left.
                  </li>
                </ol>
              </div>
            </div>
          </div>
        )}

        {/* PANEL 3: Always-Available Live Master Sheet Table + CSV Export */}
        {panelMode === 'records' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-navy-900">
                  Live Master Records &amp; Instant Google Sheets / Excel CSV Export
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  All bookings, UTR references, and callback leads stored live in this
                  workspace.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isBusy || webhookBusy}
                  onClick={() => void handlePushDemoRecords(false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Load &amp; Sync 10 Demo Rows</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsvFile(
                      `moksha-bookings-${new Date().toISOString().slice(0, 10)}.csv`,
                      BOOKING_SHEET_HEADERS,
                      allBookings.map(formatBookingRow),
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-saffron-600 hover:bg-saffron-700 rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Bookings CSV ({allBookings.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsvFile(
                      `moksha-inquiries-${new Date().toISOString().slice(0, 10)}.csv`,
                      INQUIRY_SHEET_HEADERS,
                      allInquiries.map(formatInquiryRow),
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-navy-900 bg-navy-50 border border-slate-200 hover:border-saffron-500 rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Inquiries CSV ({allInquiries.length})</span>
                </button>
              </div>
            </div>

            {actionSuccess && (
              <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                {actionSuccess}
              </p>
            )}
            {actionError && (
              <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {actionError}
              </p>
            )}

            <div className="flex gap-1 p-1 bg-slate-100 rounded-lg w-fit">
              <button
                type="button"
                onClick={() => setActivePreviewTab('bookings')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  activePreviewTab === 'bookings'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Bookings ({allBookings.length})
              </button>
              <button
                type="button"
                onClick={() => setActivePreviewTab('inquiries')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  activePreviewTab === 'inquiries'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Inquiries ({allInquiries.length})
              </button>
            </div>

            {activePreviewTab === 'bookings' ? (
              <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-72">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      {BOOKING_SHEET_HEADERS.map((col) => (
                        <th
                          key={col}
                          className="px-3 py-2 font-semibold text-slate-700 whitespace-nowrap"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allBookings.map((b) => (
                      <tr key={b.bookingRef} className="hover:bg-slate-50">
                        {formatBookingRow(b).map((val, idx) => (
                          <td
                            key={idx}
                            className="px-3 py-2 text-slate-700 whitespace-nowrap max-w-[220px] truncate"
                          >
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : allInquiries.length === 0 ? (
              <div className="border border-slate-200 rounded-xl p-6 text-xs text-slate-500">
                No callback inquiries submitted yet.
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-72">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      {INQUIRY_SHEET_HEADERS.map((col) => (
                        <th
                          key={col}
                          className="px-3 py-2 font-semibold text-slate-700 whitespace-nowrap"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allInquiries.map((inq) => (
                      <tr key={inq.id} className="hover:bg-slate-50">
                        {formatInquiryRow(inq).map((val, idx) => (
                          <td
                            key={idx}
                            className="px-3 py-2 text-slate-700 whitespace-nowrap max-w-[220px] truncate"
                          >
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Receiving UPI & Bank Details Setup for Exact Payments */}
        {paymentConfig && onUpdatePaymentConfig && (
          <div className="bg-navy-50/70 border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-saffron-700">
                  Direct Payment Receiver (UPI QR &amp; Bank)
                </p>
                <p className="text-sm font-semibold text-navy-900 mt-0.5">
                  Receiving exact booking payments on:{' '}
                  <span className="font-mono text-saffron-700">
                    {paymentConfig.upiId}
                  </span>
                  {paymentConfig.accountNumber
                    ? ` · A/C ${paymentConfig.accountNumber}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPaymentDraft(paymentConfig);
                  setPaymentSavedMsg(null);
                  setEditingPaymentReceiver((prev) => !prev);
                }}
                className="px-4 py-2 text-xs font-semibold text-navy-900 bg-white border border-slate-200 hover:border-saffron-500 rounded-lg cursor-pointer whitespace-nowrap"
              >
                {editingPaymentReceiver ? 'Close Settings' : 'Edit UPI / Bank Account'}
              </button>
            </div>

            {editingPaymentReceiver && paymentDraft && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!paymentDraft.upiId.includes('@')) return;
                  onUpdatePaymentConfig(paymentDraft);
                  setPaymentSavedMsg(
                    `Updated payment receiver to ${paymentDraft.upiId}. All QR codes and UPI payment links will now collect exact payments here.`,
                  );
                  setEditingPaymentReceiver(false);
                }}
                className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 text-xs"
              >
                <input
                  type="text"
                  required
                  value={paymentDraft.upiId}
                  onChange={(e) =>
                    setPaymentDraft({ ...paymentDraft, upiId: e.target.value })
                  }
                  placeholder="Your active UPI ID (e.g. 7352883580@ybl)"
                  className="h-10 px-3 bg-white border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={paymentDraft.bankName}
                  onChange={(e) =>
                    setPaymentDraft({ ...paymentDraft, bankName: e.target.value })
                  }
                  placeholder="Bank Name (optional)"
                  className="h-10 px-3 bg-white border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={paymentDraft.accountNumber}
                  onChange={(e) =>
                    setPaymentDraft({ ...paymentDraft, accountNumber: e.target.value })
                  }
                  placeholder="Bank Account Number (optional)"
                  className="h-10 px-3 bg-white border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={paymentDraft.ifscCode}
                  onChange={(e) =>
                    setPaymentDraft({
                      ...paymentDraft,
                      ifscCode: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="IFSC Code (optional)"
                  className="h-10 px-3 bg-white border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={paymentDraft.payeeName}
                  onChange={(e) =>
                    setPaymentDraft({ ...paymentDraft, payeeName: e.target.value })
                  }
                  placeholder="Account / Business Name"
                  className="h-10 px-3 bg-white border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="h-10 px-4 bg-saffron-600 hover:bg-saffron-700 text-white font-semibold rounded-lg cursor-pointer"
                >
                  Save Payment Receiver
                </button>
              </form>
            )}

            {paymentSavedMsg && (
              <p className="text-xs font-medium text-saffron-700">{paymentSavedMsg}</p>
            )}
          </div>
        )}
      </div>

      {/* Explicit Confirmation Dialog for Mutating Google Sheet Actions */}
      {confirmAction && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-navy-950/60 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-lg font-semibold text-navy-900">
              {confirmAction.type === 'create'
                ? 'Create Moksha Gateways Google Sheet?'
                : confirmAction.type === 'connect-existing'
                  ? `Link "${confirmAction.meta.title}"?`
                  : confirmAction.type === 'push-demo'
                    ? 'Add & sync 10 demo bookings to Google Sheet?'
                    : 'Update Google Sheet with client data?'}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {confirmAction.type === 'create'
                ? `This will create "Moksha Gateways - Bookings & Client Leads" in your Google Drive with Bookings & Inquiries headers and sync ${allBookings.length} booking(s) and ${allInquiries.length} inquiry(ies).`
                : confirmAction.type === 'connect-existing'
                  ? `This will ensure "${confirmAction.bookingTab}" & "${confirmAction.inquiryTab}" tabs with column headers exist in "${confirmAction.meta.title}" and sync ${allBookings.length} booking(s) and ${allInquiries.length} inquiry(ies).`
                  : confirmAction.type === 'push-demo'
                    ? `This will insert 10 demo booking rows (MG-DEMO-01 to MG-DEMO-10) and 2 demo callback inquiries into "${connectedSheet?.title}" so you can verify live Google Sheets sync.`
                    : confirmAction.syncAll
                      ? `This will upsert all ${allBookings.length} booking(s) and ${allInquiries.length} callback inquiry(ies) into "${connectedSheet?.title}".`
                      : `This will upsert ${pendingBookings.length} queued booking(s) and ${pendingInquiries.length} callback inquiry(ies) into "${connectedSheet?.title}".`}
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmAction.type === 'create') {
                    void executeConfirmedCreate();
                  } else if (confirmAction.type === 'connect-existing') {
                    void executeConfirmedConnectExisting(confirmAction);
                  } else if (confirmAction.type === 'push-demo') {
                    void handlePushDemoRecords(true);
                  } else {
                    void executeConfirmedSync(confirmAction.syncAll);
                  }
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-saffron-600 rounded-lg hover:bg-saffron-700 cursor-pointer"
              >
                Confirm &amp; Sync
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
