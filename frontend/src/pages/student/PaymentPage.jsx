import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ShieldCheck,
  QrCode,
  Smartphone,
} from 'lucide-react';
import { api, triggerFileDownload } from '../../lib/api';
import { formatFloor } from '../../lib/formatFloor';
import { useToast } from '../../context/ToastContext';
import Breadcrumbs from '../../components/Breadcrumbs';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';

export default function PaymentPage() {
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const mode = searchParams.get('mode') === 'mess' ? 'MESS_DUES' : 'ROOM_FEE';
  const billIdsParam = searchParams.get('billIds');
  const messBillIds = billIdsParam ? billIdsParam.split(',').filter(Boolean) : [];

  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);
  const [feeOptions, setFeeOptions] = useState([]);
  const [selectedFeeKey, setSelectedFeeKey] = useState('ROOM_FEE_STANDARD');
  const [messBillsToPay, setMessBillsToPay] = useState([]);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const [paying, setPaying] = useState(false);
  const [simOrder, setSimOrder] = useState(null);
  const [upiQrDataUrl, setUpiQrDataUrl] = useState('');
  const [checkoutTab, setCheckoutTab] = useState('upi');
  const [upiIdInput, setUpiIdInput] = useState('');
  const [successPayment, setSuccessPayment] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const dash = await api.get('/api/student/dashboard');
        setDashboard(dash);

        if (mode === 'ROOM_FEE') {
          const feeRes = await api.get('/api/payments/room-fee-options');
          setFeeOptions(feeRes.options || []);
          setSelectedFeeKey(feeRes.recommendedKey || 'ROOM_FEE_STANDARD');
          if (dash.activeLock?.expiresAt) {
            const diff = Math.max(
              0,
              Math.floor((new Date(dash.activeLock.expiresAt).getTime() - Date.now()) / 1000)
            );
            setSecondsLeft(diff);
          }
        } else {
          const messRes = await api.get('/api/student/mess-dues');
          const matched = (messRes.pending || []).filter((b) => messBillIds.includes(b.id));
          setMessBillsToPay(matched);
        }
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [mode, billIdsParam]);

  // Live countdown timer for room lock
  useEffect(() => {
    if (mode !== 'ROOM_FEE' || !dashboard?.activeLock || successPayment) return;
    const timer = setInterval(() => {
      const diff = Math.max(
        0,
        Math.floor((new Date(dashboard.activeLock.expiresAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
      if (diff === 0) {
        clearInterval(timer);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [mode, dashboard, successPayment]);

  async function handleStartPayment() {
    setPaying(true);
    try {
      const payload =
        mode === 'ROOM_FEE'
          ? {
              paymentFor: 'ROOM_FEE',
              feeTierKey: selectedFeeKey,
              lockId: dashboard.activeLock.id,
            }
          : {
              paymentFor: 'MESS_DUES',
              messBillIds: messBillsToPay.map((b) => b.id),
            };

      const order = await api.post('/api/payments/create-order', payload);

      // If live Razorpay Test keys are present, launch Razorpay Checkout widget
      if (!order.simulated && window.Razorpay) {
        const rzp = new window.Razorpay({
          key: order.gatewayKeyId,
          amount: order.amountPaise,
          currency: order.currency,
          name: 'ANDHRA UNIVERSITY HOSTELS',
          image: `${window.location.origin}/images/au-logo.png`,
          description:
            mode === 'ROOM_FEE' ? 'Hostel Room Allotment Fee' : 'Monthly Mess Dues',
          order_id: order.orderId,
          prefill: {
            name: order.student.fullName,
            email: order.student.email,
            contact: order.student.mobileNumber,
          },
          theme: { color: '#1B2A4A' },
          handler: async (response) => {
            try {
              const verified = await api.post('/api/payments/verify', {
                paymentId: order.paymentId,
                ...response,
              });
              setSuccessPayment(verified.payment);
              toast.success('Payment successful!');
            } catch (err) {
              toast.error(err.message);
            } finally {
              setPaying(false);
            }
          },
          modal: {
            ondismiss: async () => {
              await api.post('/api/payments/fail', { paymentId: order.paymentId });
              toast.info('Payment cancelled. Any room lock has been released.');
              setPaying(false);
            },
          },
        });
        rzp.open();
      } else {
        // Free Razorpay-style UPI QR & Test Checkout Interface (zero-cost sandbox)
        const upiUri = `upi://pay?pa=auhostels@sbi&pn=${encodeURIComponent(
          'Andhra University Hostels'
        )}&tr=${encodeURIComponent(order.orderId)}&am=${order.amountInr}&cu=INR`;
        try {
          const qrUrl = await QRCode.toDataURL(upiUri, { width: 200, margin: 1 });
          setUpiQrDataUrl(qrUrl);
        } catch {
          setUpiQrDataUrl('');
        }
        setSimOrder({ ...order, upiUri });
        setCheckoutTab('upi');
        setPaying(false);
      }
    } catch (err) {
      toast.error(err.message);
      setPaying(false);
    }
  }

  async function handleSimulatedComplete(methodLabel) {
    if (!simOrder) return;
    setPaying(true);
    try {
      const sigRes = await api.post('/api/payments/simulate-test-signature', {
        orderId: simOrder.orderId,
      });
      const verified = await api.post('/api/payments/verify', {
        paymentId: simOrder.paymentId,
        ...sigRes,
      });
      setSimOrder(null);
      setSuccessPayment(verified.payment);
      toast.success(`Test payment (${methodLabel}) confirmed!`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPaying(false);
    }
  }

  async function handleSimulatedFail() {
    if (!simOrder) return;
    setPaying(true);
    try {
      await api.post('/api/payments/fail', { paymentId: simOrder.paymentId });
      setSimOrder(null);
      toast.error('Payment failed/cancelled. Room reservation has been released.');
      const dash = await api.get('/api/student/dashboard');
      setDashboard(dash);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPaying(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <LoadingSkeleton lines={7} />
      </div>
    );
  }

  if (successPayment) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10">
        <div className="bg-white rounded-2xl shadow-md border border-[#2E9E5B]/40 p-6 sm:p-8 text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-[#FAF7F2] px-4 py-2 rounded-xl border border-slate-200 inline-flex items-center">
              <img
                src="/images/au-logo.png"
                alt="Andhra University Logo"
                className="h-12 sm:h-14 w-auto object-contain"
              />
            </div>
          </div>
          <div className="w-16 h-16 rounded-full bg-[#2E9E5B]/15 text-[#2E9E5B] flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-bold text-[#1B2A4A]">Payment Successful!</h1>
          <p className="text-sm text-slate-600 mt-1.5">
            Your receipt has been issued and saved to your account.
          </p>

          <div className="mt-6 bg-[#FAF7F2] rounded-xl p-5 text-left space-y-2.5 text-sm border border-slate-200">
            <div className="flex justify-between">
              <span className="text-slate-500">Receipt Number</span>
              <strong className="text-[#1B2A4A]">{successPayment.receiptNumber}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Amount Paid</span>
              <strong className="text-[#1B2A4A]">
                ₹{successPayment.amountInr.toLocaleString('en-IN')}
              </strong>
            </div>
            {successPayment.allocation?.room && (
              <div className="flex justify-between">
                <span className="text-slate-500">Allotted Room</span>
                <strong className="text-[#2E9E5B]">
                  {successPayment.allocation.room.block.name} — Room{' '}
                  {successPayment.allocation.room.roomNumber}
                </strong>
              </div>
            )}
            {successPayment.messBills?.length > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-500">Mess Months Cleared</span>
                <strong className="text-[#1B2A4A]">
                  {successPayment.messBills.map((b) => b.month).join(', ')}
                </strong>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => triggerFileDownload(`/api/payments/${successPayment.id}/receipt`)}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1B2A4A] hover:bg-[#131E36] text-white font-medium text-sm cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download PDF Receipt
            </button>
            <Link
              to="/student/dashboard"
              className="inline-flex items-center justify-center px-6 py-3 rounded-xl border border-slate-300 text-sm font-medium text-[#1B2A4A] hover:bg-slate-50"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const student = dashboard?.student;

  // Guards for missing lock or missing mess bills
  if (mode === 'ROOM_FEE' && (!dashboard?.activeLock || secondsLeft === 0)) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Breadcrumbs
          items={[
            { label: 'Dashboard', to: '/student/dashboard' },
            { label: 'Payment' },
          ]}
        />
        <EmptyState
          title={
            dashboard?.allocation
              ? 'Your hostel room is already allocated'
              : 'No active room reservation'
          }
          description={
            dashboard?.allocation
              ? `You already paid for Room ${dashboard.allocation.room.roomNumber}. You can view or download your receipt from Hostel Allocation.`
              : 'Please select an available room first. Once selected, it stays reserved for 10 minutes while you pay.'
          }
          action={
            <Link
              to="/student/allocation"
              className="inline-flex px-5 py-2.5 rounded-xl bg-[#1B2A4A] text-white text-sm font-medium"
            >
              Go to Hostel Allocation
            </Link>
          }
        />
      </div>
    );
  }

  if (mode === 'MESS_DUES' && messBillsToPay.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Breadcrumbs
          items={[
            { label: 'Dashboard', to: '/student/dashboard' },
            { label: 'Mess Dues', to: '/student/mess-dues' },
            { label: 'Payment' },
          ]}
        />
        <EmptyState
          title="No pending mess bills selected"
          description="Choose one or more pending mess bills from your Mess Dues page to pay."
          action={
            <Link
              to="/student/mess-dues"
              className="inline-flex px-5 py-2.5 rounded-xl bg-[#1B2A4A] text-white text-sm font-medium"
            >
              View Mess Dues
            </Link>
          }
        />
      </div>
    );
  }

  const selectedFeeObj = feeOptions.find((f) => f.key === selectedFeeKey);
  const payableAmount =
    mode === 'ROOM_FEE'
      ? selectedFeeObj?.amountInr || 0
      : messBillsToPay.reduce((sum, b) => sum + b.amountInr, 0);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/student/dashboard' },
          mode === 'ROOM_FEE'
            ? { label: 'Allocation', to: '/student/allocation' }
            : { label: 'Mess Dues', to: '/student/mess-dues' },
          { label: 'Payment' },
        ]}
      />

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-5">
          <div className="flex items-center gap-3.5">
            <div className="bg-[#FAF7F2] px-3 py-1.5 rounded-xl border border-slate-200 shrink-0">
              <img
                src="/images/au-logo.png"
                alt="Andhra University Logo"
                className="h-12 sm:h-14 w-auto object-contain"
              />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#1B2A4A]">
                {mode === 'ROOM_FEE' ? 'Room Allotment Payment' : 'Mess Dues Payment'}
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                Review your details and complete payment securely via Razorpay.
              </p>
            </div>
          </div>
          {mode === 'ROOM_FEE' && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F7F0D8] border border-[#C9A227] text-sm font-semibold text-[#1B2A4A]">
              <Clock className="w-4 h-4" />
              Lock expires in {mins}:{secs}
            </div>
          )}
        </div>

        {/* Auto-filled Read-Only Student Details */}
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            Student Details (Auto-filled)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#FAF7F2] p-4 rounded-xl border border-slate-200/80 text-sm">
            <div>
              <span className="text-xs text-slate-500 block">Student Name</span>
              <strong className="text-[#1B2A4A]">{student.fullName}</strong>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Registration Number</span>
              <strong className="text-[#1B2A4A]">{student.registrationNumber}</strong>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Branch & Year</span>
              <strong className="text-[#1B2A4A]">
                {student.branch?.name} (Year {student.yearOfStudy})
              </strong>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Contact</span>
              <strong className="text-[#1B2A4A]">
                {student.mobileNumber} • {student.email}
              </strong>
            </div>
          </div>
        </div>

        {/* Room Fee Selector OR Mess Bills Breakdown */}
        {mode === 'ROOM_FEE' ? (
          <div>
            <div className="mb-4 p-4 rounded-xl bg-[#2E9E5B]/10 border border-[#2E9E5B]/30 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold uppercase text-[#2E9E5B] block">
                  Reserved Room
                </span>
                <strong className="text-base text-[#1B2A4A]">
                  {dashboard.activeLock.room.block.name} — Room {dashboard.activeLock.room.roomNumber}{' '}
                  ({formatFloor(dashboard.activeLock.room.floor)})
                </strong>
              </div>
            </div>

            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Select Applicable Hostel Fee Category
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {feeOptions.map((opt) => {
                const selected = opt.key === selectedFeeKey;
                return (
                  <label
                    key={opt.key}
                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                      selected
                        ? 'border-[#1B2A4A] bg-[#FAF7F2]'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="feeTier"
                      value={opt.key}
                      checked={selected}
                      onChange={() => setSelectedFeeKey(opt.key)}
                      className="mt-1 accent-[#1B2A4A]"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-[#1B2A4A]">{opt.label}</span>
                      </div>
                      <span className="text-lg font-bold text-[#1B2A4A] block mt-1">
                        ₹{opt.amountInr.toLocaleString('en-IN')}
                      </span>
                      {opt.description && (
                        <span className="text-xs text-slate-500 block mt-0.5">
                          {opt.description}
                        </span>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        ) : (
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Selected Mess Bills
            </h2>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
              {messBillsToPay.map((bill) => (
                <div key={bill.id} className="flex items-center justify-between p-4 bg-white text-sm">
                  <div>
                    <strong className="text-[#1B2A4A] block">Month: {bill.month}</strong>
                    <span className="text-xs text-slate-500">
                      Due {new Date(bill.dueDate).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  <strong className="text-[#1B2A4A]">
                    ₹{bill.amountInr.toLocaleString('en-IN')}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Payable Total + CTA */}
        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs text-slate-500 block">Total Payable</span>
            <span className="text-2xl font-bold text-[#1B2A4A]">
              ₹{payableAmount.toLocaleString('en-IN')}
            </span>
          </div>
          <button
            type="button"
            disabled={paying || payableAmount <= 0}
            onClick={handleStartPayment}
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#1B2A4A] hover:bg-[#131E36] text-white font-semibold text-sm sm:text-base transition-colors disabled:opacity-60 cursor-pointer shadow-sm"
          >
            <CreditCard className="w-5 h-5 text-[#C9A227]" />
            {paying ? 'Initializing Payment...' : 'Pay with Razorpay (UPI / Card / Netbanking)'}
          </button>
        </div>

        <p className="text-xs text-slate-500 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#2E9E5B]" />
          Amounts and payment signatures are verified server-side.
        </p>
      </div>

      {/* Free Razorpay-Style UPI QR & Sandbox Checkout Modal */}
      {simOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
            {/* Header */}
            <div className="bg-[#1B2A4A] text-white p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-white rounded-lg p-1">
                  <img src="/images/au-logo.png" alt="AU" className="h-7 w-auto object-contain" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#C9A227] block">
                    Razorpay Free Sandbox / UPI
                  </span>
                  <h3 className="text-sm font-bold">ANDHRA UNIVERSITY HOSTELS</h3>
                </div>
              </div>
              <span className="text-xl font-bold text-[#C9A227]">
                ₹{simOrder.amountInr.toLocaleString('en-IN')}
              </span>
            </div>

            {/* Method Tabs */}
            <div className="grid grid-cols-2 border-b border-slate-200 bg-[#FAF7F2]">
              <button
                type="button"
                onClick={() => setCheckoutTab('upi')}
                className={`py-3 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer border-b-2 ${
                  checkoutTab === 'upi'
                    ? 'border-[#1B2A4A] text-[#1B2A4A] bg-white'
                    : 'border-transparent text-slate-500'
                }`}
              >
                <QrCode className="w-4 h-4" />
                UPI QR / UPI ID
              </button>
              <button
                type="button"
                onClick={() => setCheckoutTab('card')}
                className={`py-3 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer border-b-2 ${
                  checkoutTab === 'card'
                    ? 'border-[#1B2A4A] text-[#1B2A4A] bg-white'
                    : 'border-transparent text-slate-500'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                Card / Netbanking
              </button>
            </div>

            <div className="p-6 space-y-4">
              {checkoutTab === 'upi' ? (
                <div className="text-center space-y-3">
                  {upiQrDataUrl && (
                    <div className="inline-block p-3 rounded-2xl border border-slate-200 bg-white shadow-xs">
                      <img
                        src={upiQrDataUrl}
                        alt="UPI Payment QR Code"
                        className="w-40 h-40 mx-auto"
                      />
                    </div>
                  )}
                  <p className="text-xs text-slate-600">
                    Scan with any UPI app (GPay, PhonePe, Paytm, BHIM) or open directly on mobile:
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={upiIdInput}
                      onChange={(e) => setUpiIdInput(e.target.value)}
                      placeholder="Optional UPI ID (e.g. name@okaxis)"
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                    <a
                      href={simOrder.upiUri}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#1B2A4A]/25 text-xs font-semibold text-[#1B2A4A] hover:bg-[#FAF7F2]"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      UPI App
                    </a>
                  </div>
                  <button
                    type="button"
                    disabled={paying}
                    onClick={() => handleSimulatedComplete(upiIdInput ? `UPI (${upiIdInput})` : 'UPI QR')}
                    className="w-full py-3 rounded-xl bg-[#2E9E5B] hover:bg-[#25834a] text-white font-semibold text-sm cursor-pointer"
                  >
                    {paying ? 'Verifying...' : 'Confirm & Verify UPI Payment'}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600">
                    Complete sandbox payment using test Card or Netbanking (verified server-side via HMAC-SHA256):
                  </p>
                  <button
                    type="button"
                    disabled={paying}
                    onClick={() => handleSimulatedComplete('Debit/Credit Card')}
                    className="w-full py-3 rounded-xl bg-[#1B2A4A] hover:bg-[#131E36] text-white font-semibold text-sm cursor-pointer"
                  >
                    {paying ? 'Verifying...' : 'Pay via Test Card'}
                  </button>
                  <button
                    type="button"
                    disabled={paying}
                    onClick={() => handleSimulatedComplete('Netbanking')}
                    className="w-full py-3 rounded-xl bg-[#2E9E5B] hover:bg-[#25834a] text-white font-semibold text-sm cursor-pointer"
                  >
                    {paying ? 'Verifying...' : 'Pay via Test Netbanking'}
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={paying}
                onClick={handleSimulatedFail}
                className="w-full py-2.5 rounded-xl border border-[#D64545]/40 text-[#D64545] hover:bg-red-50 font-medium text-xs cursor-pointer"
              >
                Cancel / Release Room Lock
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
