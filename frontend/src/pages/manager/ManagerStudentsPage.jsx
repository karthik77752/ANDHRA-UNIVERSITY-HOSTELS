import { useEffect, useState } from 'react';
import { Search, Users } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import Breadcrumbs from '../../components/Breadcrumbs';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';

export default function ManagerStudentsPage() {
  const toast = useToast();
  const [students, setStudents] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', branchId: '', yearOfStudy: '' });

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
      .get(`/api/manager/students?${params.toString()}`)
      .then((res) => setStudents(res.students || []))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [filters]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs
        items={[
          { label: 'Overview', to: '/manager/dashboard' },
          { label: 'Student Directory' },
        ]}
      />

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#1B2A4A]">Student Directory</h1>
        <p className="text-sm text-slate-600 mt-1">
          Complete directory of registered hostel students and their allotted rooms.
        </p>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs mb-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Name, reg no, mobile, email..."
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
            aria-label="Search students"
          />
        </div>
        <select
          value={filters.branchId}
          onChange={(e) => setFilters((f) => ({ ...f, branchId: e.target.value }))}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          aria-label="Filter by branch"
        >
          <option value="">All Branches</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <select
          value={filters.yearOfStudy}
          onChange={(e) => setFilters((f) => ({ ...f, yearOfStudy: e.target.value }))}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          aria-label="Filter by year"
        >
          <option value="">All Years</option>
          {['1', '2', '3', '4', 'PG-1', 'PG-2'].map((y) => (
            <option key={y} value={y}>
              Year {y}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSkeleton lines={6} />
      ) : students.length === 0 ? (
        <EmptyState title="No students found" description="Adjust your search or filters." icon={Users} />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF7F2] text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Reg. Number</th>
                <th className="py-3.5 px-4">Student Name</th>
                <th className="py-3.5 px-4">Course & Branch</th>
                <th className="py-3.5 px-4">Gender</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Allotted Room</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <tr key={s.id} className="hover:bg-[#FAF7F2]/50">
                  <td className="py-3.5 px-4 font-semibold text-[#1B2A4A]">
                    {s.registrationNumber}
                  </td>
                  <td className="py-3.5 px-4 font-medium">{s.fullName}</td>
                  <td className="py-3.5 px-4 text-slate-600">
                    {s.degree?.name} • {s.branch?.name} (Yr {s.yearOfStudy})
                  </td>
                  <td className="py-3.5 px-4">{s.gender}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">
                    <div>{s.mobileNumber}</div>
                    <div>{s.email}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    {s.allocation?.room ? (
                      <span className="px-2.5 py-1 rounded-full bg-[#2E9E5B]/15 text-[#2E9E5B] text-xs font-semibold">
                        {s.allocation.room.block.name} — {s.allocation.room.roomNumber}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Not allotted</span>
                    )}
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
