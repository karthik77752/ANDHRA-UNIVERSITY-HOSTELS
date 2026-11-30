import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UtensilsCrossed, Download, CheckCircle2, CreditCard } from 'lucide-react';
import { api, triggerFileDownload } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import Breadcrumbs from '../../components/Breadcrumbs';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';

export default function MessDuesPage() {
  const toast = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('pending');
  const [data, setData] = useState({ pending: [], paid: [] });
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/api/student/mess-dues')
      .then((res) => {
        setData(res);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  function toggleSelect(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function payBills(ids) {
    navigate(`/student/payment?mode=mess&billIds=${ids.join(',')}`);
  }

  const selectedTotal = data.pending
    .filter((b) => selectedIds.includes(b.id))
    .reduce((acc, b) => acc + b.amountInr, 0);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <LoadingSkeleton lines={5} />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/student/dashboard' },
          { label: 'Mess Dues' },
        ]}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1B2A4A]">Mess Dues & History</h1>
          <p className="text-sm text-slate-600 mt-1">
            Pay monthly mess bills individually or select multiple months together.
          </p>
        </div>

        <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 shadow-xs">
          <button
            type="button"
            onClick={() => setTab('pending')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              tab === 'pending'
                ? 'bg-[#1B2A4A] text-white'
                : 'text-slate-600 hover:text-[#1B2A4A]'
            }`}
          >
            Pending ({data.pending.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('paid')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              tab === 'paid'
                ? 'bg-[#1B2A4A] text-white'
                : 'text-slate-600 hover:text-[#1B2A4A]'
            }`}
          >
            Paid ({data.paid.length})
          </button>
        </div>
      </div>

      {tab === 'pending' ? (
        data.pending.length === 0 ? (
          <EmptyState
            title="No pending mess bills"
            description="You have cleared all your hostel mess dues. Enjoy your meals!"
            icon={CheckCircle2}
          />
        ) : (
          <div className="space-y-4">
            {selectedIds.length > 0 && (
              <div className="bg-[#F7F0D8] border border-[#C9A227] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-sm text-[#1B2A4A]">
                  <strong>{selectedIds.length}</strong> bill(s) selected — Total:{' '}
                  <strong>₹{selectedTotal.toLocaleString('en-IN')}</strong>
                </div>
                <button
                  type="button"
                  onClick={() => payBills(selectedIds)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B2A4A] hover:bg-[#131E36] text-white text-sm font-medium cursor-pointer"
                >
                  <CreditCard className="w-4 h-4 text-[#C9A227]" />
                  Pay Selected (₹{selectedTotal.toLocaleString('en-IN')})
                </button>
              </div>
            )}

            <div className="space-y-3">
              {data.pending.map((bill) => {
                const checked = selectedIds.includes(bill.id);
                return (
                  <div
                    key={bill.id}
                    className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <label className="flex items-start gap-3.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelect(bill.id)}
                        className="mt-1 w-4 h-4 accent-[#1B2A4A]"
                      />
                      <div>
                        <span className="text-base font-semibold text-[#1B2A4A] block">
                          Mess Bill — {bill.month}
                        </span>
                        <span className="text-xs text-slate-500">
                          Due Date:{' '}
                          {new Date(bill.dueDate).toLocaleDateString('en-IN', {
                            dateStyle: 'medium',
                          })}{' '}
                          • <span className="text-[#D64545] font-medium">Pending</span>
                        </span>
                      </div>
                    </label>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <span className="text-lg font-bold text-[#1B2A4A]">
                        ₹{bill.amountInr.toLocaleString('en-IN')}
                      </span>
                      <button
                        type="button"
                        onClick={() => payBills([bill.id])}
                        className="px-4 py-2 rounded-xl bg-[#1B2A4A] hover:bg-[#131E36] text-white text-sm font-medium cursor-pointer"
                      >
                        Pay now
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      ) : data.paid.length === 0 ? (
        <EmptyState
          title="No paid mess bills yet"
          description="Receipts for paid mess bills will appear here."
          icon={UtensilsCrossed}
        />
      ) : (
        <div className="space-y-3">
          {data.paid.map((bill) => (
            <div
              key={bill.id}
              className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-semibold text-[#1B2A4A]">
                    Mess Bill — {bill.month}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#2E9E5B]/15 text-[#2E9E5B]">
                    Paid
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {bill.payment?.receiptNumber ? `Receipt: ${bill.payment.receiptNumber}` : ''}
                  {bill.payment?.paidAt
                    ? ` • Paid on ${new Date(bill.payment.paidAt).toLocaleDateString('en-IN', {
                        dateStyle: 'medium',
                      })}`
                    : ''}
                  {bill.payment?.mode ? ` • ${bill.payment.mode}` : ''}
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4">
                <span className="text-lg font-bold text-[#1B2A4A]">
                  ₹{bill.amountInr.toLocaleString('en-IN')}
                </span>
                {bill.payment?.id && (
                  <button
                    type="button"
                    onClick={() => triggerFileDownload(`/api/payments/${bill.payment.id}/receipt`)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#1B2A4A]/25 hover:bg-[#FAF7F2] text-sm font-medium text-[#1B2A4A] cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-[#2E9E5B]" />
                    Receipt
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
