import { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import Breadcrumbs from '../../components/Breadcrumbs';
import LoadingSkeleton from '../../components/LoadingSkeleton';

export default function AdminEmployeesPage() {
  const toast = useToast();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    employeeCode: '',
    email: '',
    mobileNumber: '',
    subRole: 'CASHIER',
    password: '',
  });

  async function loadEmployees() {
    try {
      const res = await api.get('/api/admin/employees');
      setEmployees(res.employees || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEmployees();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/api/admin/employees', form);
      toast.success(res.message);
      setForm({
        fullName: '',
        employeeCode: '',
        email: '',
        mobileNumber: '',
        subRole: 'CASHIER',
        password: '',
      });
      loadEmployees();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleStatus(emp) {
    try {
      const next = !emp.user.isActive;
      const res = await api.patch(`/api/admin/employees/${emp.id}/status`, { isActive: next });
      toast.success(res.message);
      loadEmployees();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs
        items={[
          { label: 'Admin Dashboard', to: '/admin/dashboard' },
          { label: 'Manage Employees' },
        ]}
      />

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#1B2A4A]">Manage Employee Accounts</h1>
        <p className="text-sm text-slate-600 mt-1">
          Create Hostel Manager and Cashier accounts or disable access anytime.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Create Form */}
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4 h-fit"
        >
          <h2 className="text-lg font-semibold text-[#1B2A4A] flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#C9A227]" />
            New Employee
          </h2>

          <div>
            <label className="block text-xs font-medium text-[#1B2A4A] mb-1">Full Name</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1B2A4A] mb-1">Employee Code</label>
            <input
              type="text"
              required
              value={form.employeeCode}
              onChange={(e) => setForm({ ...form, employeeCode: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1B2A4A] mb-1">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1B2A4A] mb-1">Mobile (10 digits)</label>
            <input
              type="tel"
              required
              maxLength={10}
              value={form.mobileNumber}
              onChange={(e) => setForm({ ...form, mobileNumber: e.target.value.replace(/\D/g, '') })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1B2A4A] mb-1">Role</label>
            <select
              value={form.subRole}
              onChange={(e) => setForm({ ...form, subRole: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="HOSTEL_MANAGER">Hostel Manager</option>
              <option value="CASHIER">Cashier</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1B2A4A] mb-1">Initial Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-[#1B2A4A] hover:bg-[#131E36] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Creating...' : 'Create Employee Account'}
          </button>
        </form>

        {/* Employee Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto">
          {loading ? (
            <div className="p-6">
              <LoadingSkeleton lines={5} />
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF7F2] text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Code</th>
                  <th className="py-3.5 px-4">Name</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((emp) => (
                  <tr key={emp.id}>
                    <td className="py-3.5 px-4 font-semibold text-[#1B2A4A]">{emp.employeeCode}</td>
                    <td className="py-3.5 px-4 font-medium">{emp.fullName}</td>
                    <td className="py-3.5 px-4 text-xs font-semibold">
                      {emp.subRole.replace('_', ' ')}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <div>{emp.email}</div>
                      <div>{emp.mobileNumber}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          emp.user.isActive
                            ? 'bg-[#2E9E5B]/15 text-[#2E9E5B]'
                            : 'bg-[#D64545]/15 text-[#D64545]'
                        }`}
                      >
                        {emp.user.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => toggleStatus(emp)}
                        className="text-xs font-semibold text-[#1B2A4A] hover:underline cursor-pointer"
                      >
                        {emp.user.isActive ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
