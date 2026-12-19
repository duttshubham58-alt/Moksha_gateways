import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Building2,
  Check,
  Copy,
  ExternalLink,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { COMPANY_INFO } from '../data/mokshaData';
import { MerchantPaymentConfig } from '../types/travel';
import { formatINR } from '../utils/formatters';

interface ExactPaymentCheckoutProps {
  bookingRef: string;
  tripTitle: string;
  customerName: string;
  exactAmount: number;
  totalAmount: number;
  balanceDue: number;
  paymentPlan: '25% Advance Reserve' | 'Full Payment';
  paymentConfig: MerchantPaymentConfig;
  onBack: () => void;
  onVerifyAndConfirm: (params: {
    transactionRef: string;
    paymentMethod: 'UPI' | 'Bank Transfer';
  }) => void;
}

export function ExactPaymentCheckout({
  bookingRef,
  tripTitle,
  customerName,
  exactAmount,
  totalAmount,
  balanceDue,
  paymentPlan,
  paymentConfig,
  onBack,
  onVerifyAndConfirm,
}: ExactPaymentCheckoutProps) {
  const [payChannel, setPayChannel] = useState<'upi' | 'bank'>('upi');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [utrInput, setUtrInput] = useState('');
  const [confirmedPaidCheck, setConfirmedPaidCheck] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const upiUri = useMemo(() => {
    const params = new URLSearchParams({
      pa: paymentConfig.upiId.trim(),
      pn: paymentConfig.payeeName.trim() || COMPANY_INFO.name,
      am: exactAmount.toFixed(2),
      cu: 'INR',
      tn: `${bookingRef} ${tripTitle.slice(0, 28)}`,
      tr: bookingRef,
    });
    return `upi://pay?${params.toString()}`;
  }, [bookingRef, exactAmount, paymentConfig.payeeName, paymentConfig.upiId, tripTitle]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 2,
      color: {
        dark: '#091B36',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [upiUri]);

  const copyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSubmitUtr = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedUtr = utrInput.trim().replace(/\s+/g, '');
    if (cleanedUtr.length < 8) {
      setErrorMsg(
        `Please complete the exact ${formatINR(exactAmount)} payment via UPI QR or Bank Transfer and enter your 12-digit UTR / Transaction Reference ID.`,
      );
      return;
    }
    if (!confirmedPaidCheck) {
      setErrorMsg(
        `Please confirm that you have paid the exact amount of ${formatINR(exactAmount)}.`,
      );
      return;
    }
    setErrorMsg('');
    onVerifyAndConfirm({
      transactionRef: cleanedUtr,
      paymentMethod: payChannel === 'upi' ? 'UPI' : 'Bank Transfer',
    });
  };

  const hasBankDetails =
    Boolean(paymentConfig.accountNumber.trim()) && Boolean(paymentConfig.ifscCode.trim());

  return (
    <div className="space-y-5">
      {/* Locked Exact Payment Banner */}
      <div className="bg-navy-900 text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-saffron-400 font-semibold">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>EXACT AMOUNT PAYMENT · REF {bookingRef}</span>
          </div>
          <p className="text-sm font-medium text-slate-200 line-clamp-1">
            {tripTitle} · {customerName}
          </p>
          <p className="text-xs text-slate-400">
            Plan: {paymentPlan} · Total Trip Value {formatINR(totalAmount)}
            {balanceDue > 0 ? ` · Balance ${formatINR(balanceDue)}` : ''}
          </p>
        </div>

        <div className="sm:text-right shrink-0">
          <span className="block text-[11px] uppercase tracking-wider text-slate-300">
            Pay Exact Amount
          </span>
          <span className="font-display text-3xl font-bold text-saffron-400 tabular-nums">
            {formatINR(exactAmount)}
          </span>
        </div>
      </div>

      {/* Payment Method Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-navy-50 border border-slate-200 rounded-xl">
          <button
            type="button"
            onClick={() => setPayChannel('upi')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              payChannel === 'upi'
                ? 'bg-navy-900 text-white'
                : 'text-navy-900 hover:text-saffron-700'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Scan UPI QR / UPI App</span>
          </button>
          <button
            type="button"
            onClick={() => setPayChannel('bank')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              payChannel === 'bank'
                ? 'bg-navy-900 text-white'
                : 'text-navy-900 hover:text-saffron-700'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>IMPS / NEFT Bank Transfer</span>
          </button>
        </div>

        <span className="text-xs text-slate-500 font-medium">
          Support: {COMPANY_INFO.phone}
        </span>
      </div>

      {/* Channel 1: Dynamic Exact-Amount UPI QR Code */}
      {payChannel === 'upi' ? (
        <div className="bg-navy-50/60 border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
          <div className="sm:col-span-5 flex flex-col items-center justify-center bg-white border border-slate-200 rounded-xl p-4">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Scan to pay exact ${formatINR(exactAmount)} to ${paymentConfig.payeeName}`}
                className="w-44 h-44 object-contain"
              />
            ) : (
              <div className="w-44 h-44 flex items-center justify-center text-xs text-slate-400">
                Generating UPI QR...
              </div>
            )}
            <p className="text-[11px] font-semibold text-navy-900 mt-2 text-center">
              Amount Locked: {formatINR(exactAmount)}
            </p>
            <p className="text-[10px] text-slate-500 text-center">
              GPay · PhonePe · Paytm · BHIM
            </p>
          </div>

          <div className="sm:col-span-7 space-y-3 text-xs">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-navy-900">
                Scan QR or Pay Directly via UPI App
              </p>
              <p className="text-slate-600 leading-relaxed">
                Scanning this QR auto-locks the exact payable amount of{' '}
                <strong className="text-navy-900">{formatINR(exactAmount)}</strong> to{' '}
                <strong className="text-navy-900">{paymentConfig.payeeName}</strong>.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                  Merchant UPI ID
                </span>
                <span className="font-mono text-xs font-semibold text-navy-900 truncate block">
                  {paymentConfig.upiId}
                </span>
              </div>
              <button
                type="button"
                onClick={() => copyValue('upi', paymentConfig.upiId)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-navy-50 hover:bg-saffron-50 text-navy-900 font-semibold cursor-pointer shrink-0"
              >
                {copiedField === 'upi' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-saffron-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy UPI</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={upiUri}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-saffron-600 hover:bg-saffron-700 text-white font-semibold transition-colors"
              >
                <Smartphone className="w-4 h-4" />
                <span>Open UPI App &amp; Pay {formatINR(exactAmount)}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                type="button"
                onClick={() => copyValue('amount', exactAmount.toFixed(2))}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-saffron-500 text-navy-900 font-semibold cursor-pointer"
              >
                {copiedField === 'amount' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-saffron-600" />
                    <span>Amount Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy {formatINR(exactAmount)}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Channel 2: Direct Bank Transfer */
        <div className="bg-navy-50/60 border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-navy-900">
              IMPS / NEFT / RTGS Bank Transfer
            </p>
            <span className="font-semibold text-saffron-700 tabular-nums">
              Transfer Exact: {formatINR(exactAmount)}
            </span>
          </div>

          {hasBankDetails ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-white border border-slate-200 rounded-xl p-3">
                <span className="text-[10px] uppercase text-slate-400 block">
                  Account Holder
                </span>
                <span className="font-semibold text-navy-900">
                  {paymentConfig.accountHolder}
                </span>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-3">
                <span className="text-[10px] uppercase text-slate-400 block">
                  Bank Name
                </span>
                <span className="font-semibold text-navy-900">
                  {paymentConfig.bankName || 'Partner Bank'}
                </span>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block">
                    Account Number
                  </span>
                  <span className="font-mono font-semibold text-navy-900">
                    {paymentConfig.accountNumber}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue('acc', paymentConfig.accountNumber)}
                  className="px-2 py-1 rounded bg-navy-50 text-navy-900 font-semibold cursor-pointer"
                >
                  {copiedField === 'acc' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block">
                    IFSC Code
                  </span>
                  <span className="font-mono font-semibold text-navy-900">
                    {paymentConfig.ifscCode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue('ifsc', paymentConfig.ifscCode)}
                  className="px-2 py-1 rounded bg-navy-50 text-navy-900 font-semibold cursor-pointer"
                >
                  {copiedField === 'ifsc' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <p className="text-slate-600">
                Use <strong>Scan UPI QR / UPI App</strong> above for instant payment to{' '}
                <span className="font-mono font-semibold text-navy-900">
                  {paymentConfig.upiId}
                </span>
                , or call/WhatsApp <strong>{COMPANY_INFO.phone}</strong> for bank
                transfer details.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Mandatory UTR / Transaction Reference Verification Form */}
      <form
        onSubmit={handleSubmitUtr}
        className="bg-white border-2 border-navy-900/15 rounded-2xl p-5 space-y-4"
      >
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-saffron-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-navy-900">
              Step 2: Enter Payment UTR / Transaction ID to Confirm
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              After paying <strong>{formatINR(exactAmount)}</strong>, paste your 12-digit
              UPI Ref / UTR number below to confirm your booking. Our team will verify and
              share your final digital voucher.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-navy-900 mb-1">
              12-Digit UTR / UPI Transaction Reference *
            </label>
            <input
              type="text"
              value={utrInput}
              onChange={(e) => {
                setUtrInput(e.target.value);
                setErrorMsg('');
              }}
              placeholder="e.g. 435218904512 or T261218052145"
              className="w-full h-11 px-3.5 font-mono text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-navy-900 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={confirmedPaidCheck}
              onChange={(e) => {
                setConfirmedPaidCheck(e.target.checked);
                setErrorMsg('');
              }}
              className="mt-0.5 accent-saffron-600 w-4 h-4 cursor-pointer"
            />
            <span>
              I confirm that I have transferred the exact amount of{' '}
              <strong>{formatINR(exactAmount)}</strong> to {paymentConfig.payeeName} (
              {paymentConfig.upiId}).
            </span>
          </label>
        </div>

        {errorMsg && <p className="text-xs font-medium text-red-700">{errorMsg}</p>}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <button
            type="submit"
            className="px-6 py-2.5 text-sm font-semibold text-white bg-saffron-600 hover:bg-saffron-700 rounded-xl transition-colors cursor-pointer"
          >
            Verify UTR &amp; Confirm Booking
          </button>
        </div>
      </form>
    </div>
  );
}
