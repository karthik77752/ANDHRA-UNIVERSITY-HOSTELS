import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EmployeeIcon } from '../components/RealisticIcons';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function EmployeeLoginPage() {
  const { setUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');
    if (!identifier.trim() || !password) {
      setErrorMsg('Please enter your employee code/email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/api/auth/employee/login', { identifier, password });
      setUser(res.user);
      toast.success(res.message);
      if (res.user.role === 'HOSTEL_MANAGER') {
        navigate('/manager/dashboard');
      } else {
        navigate('/cashier/dashboard');
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="text-center mb-5">
        <h2 className="inline-block px-5 py-2 rounded-2xl bg-[#FCFBF7]/92 backdrop-blur-sm border border-[#C9A227]/40 shadow-sm text-base sm:text-lg font-bold tracking-wide text-[#162238]">
          ANDHRA UNIVERSITY HOSTELS
        </h2>
      </div>

      <div className="bg-white/95 backdrop-blur-xs rounded-2xl shadow-md border border-slate-200/80 p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-14 h-14 rounded-2xl bg-[#FAF7F2] border border-[#1B2A4A]/20 flex items-center justify-center shadow-xs">
            <EmployeeIcon className="w-10 h-10" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-[#1B2A4A]">Employee Sign In</h1>
            <p className="text-xs text-slate-500">Hostel Managers & Office Cashiers</p>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 p-3.5 rounded-xl bg-red-50 border border-[#D64545]/30 text-sm text-[#D64545]"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="emp-id" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
              Employee Code or Email
            </label>
            <input
              id="emp-id"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Enter employee code or email"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-[#1B2A4A]"
            />
          </div>

          <div>
            <label htmlFor="emp-pass" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
              Password
            </label>
            <input
              id="emp-pass"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-[#1B2A4A]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#C9A227] hover:bg-[#b8921f] text-[#1B2A4A] font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Signing in...' : 'Sign In to Staff Portal'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600 mt-6">
          New staff member?{' '}
          <Link to="/employee/register" className="font-semibold text-[#1B2A4A] hover:underline">
            Register with Employee ID
          </Link>
        </p>
      </div>
    </div>
  );
}
