import { ChangeEvent, useRef, useState } from 'react';
import {
  ArrowLeft,
  ImagePlus,
  Lock,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { formatINR } from '../utils/formatters';

interface ExactPaymentCheckoutProps {
  bookingRef: string;
  tripTitle: string;
  customerName: string;
  exactAmount: number;
  totalAmount: number;
  balanceDue: number;
  paymentPlan: '30% Advance Reserve' | 'Full Payment';
  onBack: () => void;
  onVerifyAndConfirm: (params: {
    paidAmount: number;
    transactionRef: string;
    paymentMethod: 'UPI';
    paymentScreenshotName: string;
    paymentScreenshotDataUrl: string;
  }) => void;
}

const PAYMENT_QR_IMAGE = '/assets/aistudio/payment_qr_only.png';

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Invalid image file.'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(src);
      img.onload = () => {
        const maxWidth = 900;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function ExactPaymentCheckout({
  bookingRef,
  tripTitle,
  customerName,
  exactAmount,
  totalAmount,
  balanceDue,
  paymentPlan,
  onBack,
  onVerifyAndConfirm,
}: ExactPaymentCheckoutProps) {
  const [paidAmountInput, setPaidAmountInput] = useState<string>(String(exactAmount));
  const [utrInput, setUtrInput] = useState('');
  const [screenshotName, setScreenshotName] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState('');
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [confirmedPaidCheck, setConfirmedPaidCheck] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please upload an image screenshot (JPG, PNG, or WEBP).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Screenshot file must be smaller than 10 MB.');
      return;
    }

    setErrorMsg('');
    setIsReadingFile(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setScreenshotName(file.name);
      setScreenshotDataUrl(dataUrl);
    } catch {
      setErrorMsg('Could not load screenshot. Please try another image.');
    } finally {
      setIsReadingFile(false);
    }
  };

  const clearScreenshot = () => {
    setScreenshotName('');
    setScreenshotDataUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPaid = Math.round(Number(paidAmountInput.replace(/[^\d.]/g, '')));
    if (!Number.isFinite(numericPaid) || numericPaid <= 0) {
      setErrorMsg('Please enter the payment amount you transferred.');
      return;
    }
    if (numericPaid < exactAmount) {
      setErrorMsg(
        `Minimum ${formatINR(exactAmount)} (${paymentPlan === 'Full Payment' ? 'full amount' : '30% advance'}) is required to confirm this booking.`,
      );
      return;
    }
    if (!screenshotDataUrl) {
      setErrorMsg('Please upload your payment screenshot to confirm your booking.');
      return;
    }
    if (!confirmedPaidCheck) {
      setErrorMsg(
        `Please confirm that you have paid ${formatINR(numericPaid)} by scanning the QR code.`,
      );
      return;
    }

    setErrorMsg('');
    onVerifyAndConfirm({
      paidAmount: Math.min(numericPaid, totalAmount),
      transactionRef: utrInput.trim().replace(/\s+/g, '') || 'SCREENSHOT-ATTACHED',
      paymentMethod: 'UPI',
      paymentScreenshotName: screenshotName || 'payment-screenshot.jpg',
      paymentScreenshotDataUrl: screenshotDataUrl,
    });
  };

  return (
    <div className="space-y-5">
      {/* Locked Payable Amount Header */}
      <div className="bg-navy-900 text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-saffron-400 font-semibold">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {paymentPlan === 'Full Payment'
                ? 'FULL PAYMENT'
                : '30% ADVANCE FOR CONFIRMATION'}{' '}
              · REF {bookingRef}
            </span>
          </div>
          <p className="text-sm font-medium text-slate-200 line-clamp-1">
            {tripTitle} · {customerName}
          </p>
          <p className="text-xs text-slate-400">
            Total Trip Value {formatINR(totalAmount)}
            {balanceDue > 0 ? ` · Balance after advance ${formatINR(balanceDue)}` : ''}
          </p>
        </div>

        <div className="sm:text-right shrink-0">
          <span className="block text-[11px] uppercase tracking-wider text-slate-300">
            {paymentPlan === 'Full Payment' ? 'Payable Amount' : '30% Advance Amount'}
          </span>
          <span className="font-display text-3xl font-bold text-saffron-400 tabular-nums">
            {formatINR(exactAmount)}
          </span>
        </div>
      </div>

      {/* QR-Only Scanner Display (No Name, No UPI ID) */}
      <div className="bg-navy-50/60 border border-slate-200 rounded-2xl p-5 flex flex-col items-center justify-center text-center space-y-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-xs">
          <img
            src={PAYMENT_QR_IMAGE}
            alt="Scan QR code to pay"
            className="w-56 h-56 sm:w-64 sm:h-64 object-contain"
          />
        </div>
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-navy-900">
            Scan QR Code &amp; Pay {formatINR(exactAmount)}
          </p>
          <p className="text-xs text-slate-500">
            Pay using any UPI app (GPay · PhonePe · Paytm · BHIM)
          </p>
        </div>
      </div>

      {/* Paid Amount + Screenshot Upload Form */}
      <form
        onSubmit={handleSubmitPayment}
        className="bg-white border-2 border-navy-900/15 rounded-2xl p-5 space-y-4"
      >
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-saffron-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-navy-900">
              Enter Payment Amount &amp; Upload Screenshot
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Payment karne ke baad niche paid amount daalein aur payment ka screenshot
              upload karke booking confirm karein.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-navy-900 mb-1">
              Paid Amount (₹) *
            </label>
            <input
              type="number"
              min={1}
              step="1"
              required
              value={paidAmountInput}
              onChange={(e) => {
                setPaidAmountInput(e.target.value);
                setErrorMsg('');
              }}
              placeholder={String(exactAmount)}
              className="w-full h-11 px-3.5 text-sm font-semibold text-navy-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500 tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-navy-900 mb-1">
              UTR / Transaction ID (Optional)
            </label>
            <input
              type="text"
              value={utrInput}
              onChange={(e) => {
                setUtrInput(e.target.value);
                setErrorMsg('');
              }}
              placeholder="e.g. 435218904512"
              className="w-full h-11 px-3.5 font-mono text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-saffron-500"
            />
          </div>
        </div>

        {/* Screenshot Upload Field */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-navy-900">
            Upload Payment Screenshot *
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />

          {screenshotDataUrl ? (
            <div className="border border-emerald-200 bg-emerald-50/50 rounded-xl p-3 flex items-center gap-3.5">
              <img
                src={screenshotDataUrl}
                alt="Uploaded payment screenshot preview"
                className="w-16 h-16 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-navy-900 truncate">
                  {screenshotName || 'Payment Screenshot'}
                </p>
                <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                  Screenshot attached successfully
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[11px] font-semibold text-saffron-700 hover:underline mt-1 cursor-pointer"
                >
                  Change Screenshot
                </button>
              </div>
              <button
                type="button"
                aria-label="Remove screenshot"
                onClick={clearScreenshot}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-red-600 flex items-center justify-center cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isReadingFile}
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-5 px-4 border-2 border-dashed border-slate-300 hover:border-saffron-500 bg-slate-50 hover:bg-saffron-50/40 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ImagePlus className="w-6 h-6 text-saffron-600" />
              <span className="text-xs font-semibold text-navy-900">
                {isReadingFile
                  ? 'Uploading screenshot...'
                  : 'Click to Add Payment Screenshot'}
              </span>
              <span className="text-[11px] text-slate-500">
                JPG, PNG or WEBP · Max 10 MB
              </span>
            </button>
          )}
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
            I confirm that I have paid at least{' '}
            <strong>{formatINR(exactAmount)}</strong> by scanning the QR code above and
            uploaded the genuine payment screenshot.
          </span>
        </label>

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
            Submit Screenshot &amp; Confirm Booking
          </button>
        </div>
      </form>
    </div>
  );
}
