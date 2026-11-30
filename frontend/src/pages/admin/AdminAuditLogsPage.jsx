import { useEffect, useState } from 'react';
import { Search, ShieldAlert } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import Breadcrumbs from '../../components/Breadcrumbs';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';

export default function AdminAuditLogsPage() {
  const toast = useToast();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (role) params.set('role', role);

    setLoading(true);
    api
      .get(`/api/admin/audit-logs?${params.toString()}`)
      .then((res) => setLogs(res.logs || []))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [search, role]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs
        items={[
          { label: 'Admin Dashboard', to: '/admin/dashboard' },
          { label: 'Audit Logs' },
        ]}
      />

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#1B2A4A]">System Audit Log</h1>
        <p className="text-sm text-slate-600 mt-1">
          Chronological record of security, payment, and administrative actions.
        </p>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs mb-6 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actor, action, or details..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Roles</option>
          <option value="ADMIN">ADMIN</option>
          <option value="HOSTEL_MANAGER">HOSTEL MANAGER</option>
          <option value="CASHIER">CASHIER</option>
          <option value="STUDENT">STUDENT</option>
          <option value="ANONYMOUS">ANONYMOUS</option>
        </select>
      </div>

      {loading ? (
        <LoadingSkeleton lines={6} />
      ) : logs.length === 0 ? (
        <EmptyState title="No audit events found" icon={ShieldAlert} />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#FAF7F2] text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(l.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4 font-medium">{l.actorName}</td>
                  <td className="py-3 px-4 text-xs font-semibold text-[#1B2A4A]">{l.actorRole}</td>
                  <td className="py-3 px-4 font-mono text-xs">{l.action}</td>
                  <td className="py-3 px-4 text-xs text-slate-600 max-w-md truncate">
                    {l.details || '—'}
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
