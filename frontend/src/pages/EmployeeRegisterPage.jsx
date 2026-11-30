import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EmployeeIcon } from '../components/RealisticIcons';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function EmployeeRegisterPage() {
  const { setUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    employeeCode: '',
    email: '',
    mobileNumber: '',
    subRole: 'HOSTEL_MANAGER',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  }

  function validate() {
    const next = {};
    if (form.fullName.trim().length < 2) next.fullName = 'Please enter your full name.';
    if (form.employeeCode.trim().length < 2) next.employeeCode = 'Please enter your Employee ID.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      next.email = 'Please enter a valid email address.';
    if (!/^[6-9]\d{9}$/.test(form.mobileNumber.trim()))
      next.mobileNumber = 'Please enter a valid 10-digit mobile number.';
    if (!['HOSTEL_MANAGER', 'CASHIER'].includes(form.subRole))
      next.subRole = 'Please select your role.';
    if (form.password.length < 6) next.password = 'Password must be at least 6 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) {
      toast.error('Please fix the highlighted fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/api/auth/employee/register', form);
      setUser(res.user);
      toast.success(res.message);
      if (res.user.role === 'HOSTEL_MANAGER') {
        navigate('/manager/dashboard');
      } else {
        navigate('/cashier/dashboard');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass = (field) =>
    `w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white transition-colors ${
      errors[field]
        ? 'border-[#D64545] focus:border-[#D64545]'
        : 'border-slate-300 focus:border-[#1B2A4A]'
    }`;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 sm:py-10">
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
            <h1 className="text-xl sm:text-2xl font-semibold text-[#1B2A4A]">
              Employee Registration
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Register with your official Employee ID for Hostel Manager or Cashier access
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="emp-reg-name" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
                Full Name <span className="text-[#D64545]">*</span>
              </label>
              <input
                id="emp-reg-name"
                type="text"
                value={form.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                placeholder="Enter full name"
                className={inputClass('fullName')}
              />
              {errors.fullName && <p className="text-xs text-[#D64545] mt-1">{errors.fullName}</p>}
            </div>

            <div>
              <label htmlFor="emp-reg-id" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
                Employee ID <span className="text-[#D64545]">*</span>
              </label>
              <input
                id="emp-reg-id"
                type="text"
                value={form.employeeCode}
                onChange={(e) => updateField('employeeCode', e.target.value.toUpperCase())}
                placeholder="Enter your Employee ID"
                className={inputClass('employeeCode')}
              />
              {errors.employeeCode && (
                <p className="text-xs text-[#D64545] mt-1">{errors.employeeCode}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="emp-reg-email" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
                Email Address <span className="text-[#D64545]">*</span>
              </label>
              <input
                id="emp-reg-email"
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="staff@example.com"
                className={inputClass('email')}
              />
              {errors.email && <p className="text-xs text-[#D64545] mt-1">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="emp-reg-mobile" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
                Mobile Number (10 digits) <span className="text-[#D64545]">*</span>
              </label>
              <input
                id="emp-reg-mobile"
                type="tel"
                maxLength={10}
                value={form.mobileNumber}
                onChange={(e) => updateField('mobileNumber', e.target.value.replace(/\D/g, ''))}
                placeholder="10-digit mobile number"
                className={inputClass('mobileNumber')}
              />
              {errors.mobileNumber && (
                <p className="text-xs text-[#D64545] mt-1">{errors.mobileNumber}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="emp-reg-role" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
                Staff Role <span className="text-[#D64545]">*</span>
              </label>
              <select
                id="emp-reg-role"
                value={form.subRole}
                onChange={(e) => updateField('subRole', e.target.value)}
                className={inputClass('subRole')}
              >
                <option value="HOSTEL_MANAGER">Hostel Manager</option>
                <option value="CASHIER">Cashier</option>
              </select>
              {errors.subRole && <p className="text-xs text-[#D64545] mt-1">{errors.subRole}</p>}
            </div>

            <div>
              <label htmlFor="emp-reg-pass" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
                Password <span className="text-[#D64545]">*</span>
              </label>
              <input
                id="emp-reg-pass"
                type="password"
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                placeholder="Minimum 6 characters"
                className={inputClass('password')}
              />
              {errors.password && <p className="text-xs text-[#D64545] mt-1">{errors.password}</p>}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#C9A227] hover:bg-[#b8921f] text-[#1B2A4A] font-semibold text-sm sm:text-base transition-colors disabled:opacity-60 cursor-pointer mt-2"
          >
            {submitting ? 'Creating Account...' : 'Complete Employee Registration'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600 mt-6">
          Already have an employee account?{' '}
          <Link to="/employee/login" className="font-semibold text-[#1B2A4A] hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
