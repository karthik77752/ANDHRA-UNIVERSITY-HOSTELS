import { useEffect, useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import Breadcrumbs from '../../components/Breadcrumbs';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';

export default function ManagerMessClearancePage() {
  const toast = useToast();
  const [bills, setBills] = useState([]);
  const [months, setMonths] = useState([]);
  const [month, setMonth] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (month) params.set('month', month);
    if (status) params.set('status', status);
    setLoading(true);
    api
      .get(`/api/manager/mess-clearance?${params.toString()}`)
      .then((res) => {
        setBills(res.bills || []);
        setMonths(res.months || []);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [month, status]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs
        items={[
          { label: 'Overview', to: '/manager/dashboard' },
          { label: 'Mess Clearance' },
        ]}
      />

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#1B2A4A]">Mess Clearance Status</h1>
        <p className="text-sm text-slate-600 mt-1">
          Check which residents have cleared vs pending monthly mess bills.
        </p>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs mb-6 flex flex-wrap gap-3">
        <select
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          aria-label="Filter by month"
        >
          <option value="">All Months</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          aria-label="Filter by clearance status"
        >
          <option value="">All Statuses</option>
          <option value="PAID">Cleared (Paid)</option>
          <option value="PENDING">Not Cleared (Pending)</option>
        </select>
      </div>

      {loading ? (
        <LoadingSkeleton lines={6} />
      ) : bills.length === 0 ? (
        <EmptyState
          title="No mess billing records found"
          description="Upload mess bills first or adjust your month/status filter."
          icon={UtensilsCrossed}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF7F2] text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Reg. Number</th>
                <th className="py-3.5 px-4">Student Name</th>
                <th className="py-3.5 px-4">Month</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Due Date</th>
                <th className="py-3.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bills.map((b) => (
                <tr key={b.id} className="hover:bg-[#FAF7F2]/50">
                  <td className="py-3.5 px-4 font-semibold text-[#1B2A4A]">
                    {b.student.registrationNumber}
                  </td>
                  <td className="py-3.5 px-4">{b.student.fullName}</td>
                  <td className="py-3.5 px-4 font-medium">{b.month}</td>
                  <td className="py-3.5 px-4 font-semibold">
                    ₹{b.amountInr.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-500">
                    {new Date(b.dueDate).toLocaleDateString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        b.status === 'PAID'
                          ? 'bg-[#2E9E5B]/15 text-[#2E9E5B]'
                          : 'bg-[#D64545]/15 text-[#D64545]'
                      }`}
                    >
                      {b.status === 'PAID' ? 'Cleared' : 'Pending'}
                    </span>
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
