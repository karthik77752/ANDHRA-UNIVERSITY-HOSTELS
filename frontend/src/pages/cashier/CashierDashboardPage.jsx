import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Banknote, UserPlus, Download, Receipt } from 'lucide-react';
import { CashCounterIcon, PaymentLedgerIcon } from '../../components/RealisticIcons';
import { api, triggerFileDownload } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Breadcrumbs from '../../components/Breadcrumbs';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';

export default function CashierDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/api/cashier/dashboard')
      .then(setData)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <LoadingSkeleton lines={4} />
        <LoadingSkeleton lines={5} />
      </div>
    );
  }

  if (!data) return null;
  const { summary, transactions } = data;
  const name = user?.employee?.fullName || 'Cashier';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs items={[{ label: 'Cashier Desk' }]} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#C9A227]">
            Office Cashier Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1B2A4A] mt-0.5">
            Welcome, {name}
          </h1>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/cashier/collect-payment"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B2A4A] hover:bg-[#131E36] text-white text-sm font-medium"
          >
            <Banknote className="w-4 h-4 text-[#C9A227]" />
            Record Cash Payment
          </Link>
          <Link
            to="/cashier/register-student"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#1B2A4A]/25 bg-white hover:bg-[#FAF7F2] text-sm font-medium text-[#1B2A4A]"
          >
            <UserPlus className="w-4 h-4" />
            Register Walk-in Student
          </Link>
        </div>
      </div>

      {/* Daily Collection Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs uppercase font-medium text-slate-500">Today’s Cash</span>
            <CashCounterIcon className="w-8 h-8" />
          </div>
          <div className="text-2xl font-bold text-[#1B2A4A]">
            ₹{summary.todayCashInr.toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-slate-500 mt-1">{summary.todayCashCount} cash receipt(s)</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs uppercase font-medium text-slate-500">Today’s Online</span>
            <PaymentLedgerIcon className="w-8 h-8" />
          </div>
          <div className="text-2xl font-bold text-[#1B2A4A]">
            ₹{summary.todayOnlineInr.toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-slate-500 mt-1">{summary.todayOnlineCount} online receipt(s)</p>
        </div>

        <div className="bg-[#1B2A4A] text-white rounded-2xl p-5 shadow-xs">
          <span className="text-xs uppercase font-medium text-[#E6D59C] block mb-2">
            Today’s Combined Total
          </span>
          <div className="text-2xl font-bold">
            ₹{summary.todayTotalInr.toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-slate-300 mt-1">Cash + Razorpay verified</p>
        </div>
      </div>

      {/* Cashier's Own Transaction Log */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-[#1B2A4A]">Your Recent Cash Receipts</h2>
        </div>

        {transactions.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No cash transactions recorded yet"
              description="Cash payments you collect will appear here with printable PDF receipts."
              icon={Receipt}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF7F2] text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Receipt No.</th>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Purpose</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Date & Time</th>
                  <th className="py-3.5 px-4">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((t) => (
                  <tr key={t.id} className="hover:bg-[#FAF7F2]/50">
                    <td className="py-3.5 px-4 font-semibold text-[#1B2A4A]">{t.receiptNumber}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium">{t.student.fullName}</div>
                      <div className="text-xs text-slate-500">{t.student.registrationNumber}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium">
                      {t.paymentFor === 'ROOM_FEE' ? 'Room Fee' : 'Mess Dues'}
                    </td>
                    <td className="py-3.5 px-4 font-semibold">
                      ₹{t.amountInr.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {t.paidAt ? new Date(t.paidAt).toLocaleString('en-IN') : '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => triggerFileDownload(`/api/payments/${t.id}/receipt`)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B2A4A] hover:underline cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[#2E9E5B]" />
                        PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
