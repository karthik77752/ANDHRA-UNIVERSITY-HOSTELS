import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { api, triggerFileDownload } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import Breadcrumbs from '../../components/Breadcrumbs';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';

export default function ManagerPaymentsPage() {
  const toast = useToast();
  const [payments, setPayments] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    from: '',
    to: '',
    mode: '',
    branchId: '',
  });

  useEffect(() => {
    api.get('/api/public/metadata').then((m) => setBranches(m.branches || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    setLoading(true);
    api
      .get(`/api/manager/payments?${params.toString()}`)
      .then((res) => setPayments(res.payments || []))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [filters]);

  function handleExport(format) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    params.set('format', format);
    triggerFileDownload(`/api/manager/payments/export?${params.toString()}`);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs
        items={[
          { label: 'Overview', to: '/manager/dashboard' },
          { label: 'Payments Data' },
        ]}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#1B2A4A]">Payments Ledger</h1>
          <p className="text-sm text-slate-600 mt-1">
            View all online and cash payments for room allotments and mess dues.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1B2A4A] hover:bg-[#131E36] text-white text-sm font-medium cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#C9A227]" />
            Export Excel
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-[#1B2A4A] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] uppercase text-slate-500 mb-1">From Date</label>
          <input
            type="date"
            value={filters.from}
            onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase text-slate-500 mb-1">To Date</label>
          <input
            type="date"
            value={filters.to}
            onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase text-slate-500 mb-1">Mode</label>
          <select
            value={filters.mode}
            onChange={(e) => setFilters((f) => ({ ...f, mode: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">All Modes</option>
            <option value="ONLINE">Online (Razorpay)</option>
            <option value="CASH">Cash (Counter)</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] uppercase text-slate-500 mb-1">Branch</label>
          <select
            value={filters.branchId}
            onChange={(e) => setFilters((f) => ({ ...f, branchId: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton lines={6} />
      ) : payments.length === 0 ? (
        <EmptyState title="No payment records found" description="Try widening your date or mode filters." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF7F2] text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Receipt No.</th>
                <th className="py-3.5 px-4">Student</th>
                <th className="py-3.5 px-4">Branch</th>
                <th className="py-3.5 px-4">Purpose</th>
                <th className="py-3.5 px-4">Mode</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-[#FAF7F2]/50">
                  <td className="py-3.5 px-4 font-semibold text-[#1B2A4A]">{p.receiptNumber}</td>
                  <td className="py-3.5 px-4">
                    <div className="font-medium">{p.student.fullName}</div>
                    <div className="text-xs text-slate-500">{p.student.registrationNumber}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">{p.student.branch?.name}</td>
                  <td className="py-3.5 px-4 text-xs font-medium">
                    {p.paymentFor === 'ROOM_FEE' ? 'Room Fee' : 'Mess Dues'}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-[#1B2A4A]">
                      {p.mode}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-semibold">
                    ₹{p.amountInr.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-500">
                    {p.paidAt ? new Date(p.paidAt).toLocaleDateString('en-IN') : '—'}
                  </td>
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => triggerFileDownload(`/api/payments/${p.id}/receipt`)}
                      className="text-xs font-semibold text-[#1B2A4A] hover:underline cursor-pointer"
                    >
                      Receipt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
