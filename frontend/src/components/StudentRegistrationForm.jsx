import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';
import LoadingSkeleton from './LoadingSkeleton';

const YEARS = [
  { value: '1', label: '1st Year' },
  { value: '2', label: '2nd Year' },
  { value: '3', label: '3rd Year' },
  { value: '4', label: '4th Year' },
  { value: 'PG-1', label: 'PG 1st Year' },
  { value: 'PG-2', label: 'PG 2nd Year' },
];

export default function StudentRegistrationForm({
  submitEndpoint,
  submitLabel = 'Create Student Account',
  onSuccess,
}) {
  const toast = useToast();
  const [meta, setMeta] = useState({ colleges: [], branches: [], degrees: [] });
  const [metaLoading, setMetaLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const [form, setForm] = useState({
    fullName: '',
    registrationNumber: '',
    collegeId: '',
    customCollegeName: '',
    mobileNumber: '',
    email: '',
    branchId: '',
    gender: '',
    yearOfStudy: '',
    degreeId: '',
    password: '',
  });

  useEffect(() => {
    api
      .get('/api/public/metadata')
      .then((res) => {
        setMeta(res);
        const defaultCollege = res.colleges?.find((c) =>
          c.name.toUpperCase().includes('ANDHRA UNIVERSITY COLLEGE OF ENGINEERING')
        );
        if (defaultCollege) {
          setForm((prev) => ({ ...prev, collegeId: defaultCollege.id }));
        }
      })
      .catch(() => toast.error('Could not load registration options. Please refresh.'))
      .finally(() => setMetaLoading(false));
  }, []);

  const selectedCollege = meta.colleges.find((c) => c.id === form.collegeId);
  const isOtherCollege = selectedCollege?.name?.toLowerCase() === 'other';

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  }

  function validate() {
    const next = {};
    if (form.fullName.trim().length < 2) next.fullName = 'Enter full name (at least 2 characters).';
    if (form.registrationNumber.trim().length < 4)
      next.registrationNumber = 'Enter a valid Registration Number.';
    if (!form.collegeId) next.collegeId = 'Please select your college.';
    if (isOtherCollege && form.customCollegeName.trim().length < 3)
      next.customCollegeName = 'Please enter your college name.';
    if (!/^[6-9]\d{9}$/.test(form.mobileNumber.trim()))
      next.mobileNumber = 'Enter a valid 10-digit mobile number.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      next.email = 'Enter a valid email address.';
    if (!form.degreeId) next.degreeId = 'Please select your degree.';
    if (!form.branchId) next.branchId = 'Please select your branch.';
    if (!form.gender) next.gender = 'Please select your gender.';
    if (!form.yearOfStudy) next.yearOfStudy = 'Please select your year of study.';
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
      const payload = {
        ...form,
        customCollegeName: isOtherCollege ? form.customCollegeName.trim() : null,
      };
      const res = await api.post(submitEndpoint, payload);
      toast.success(res.message || 'Student registered successfully!');
      if (onSuccess) onSuccess(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (metaLoading) {
    return <LoadingSkeleton lines={8} />;
  }

  const inputClass = (field) =>
    `w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white transition-colors ${
      errors[field]
        ? 'border-[#D64545] focus:border-[#D64545]'
        : 'border-slate-300 focus:border-[#1B2A4A]'
    }`;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="reg-fullName" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
            Student Full Name <span className="text-[#D64545]">*</span>
          </label>
          <input
            id="reg-fullName"
            type="text"
            value={form.fullName}
            onChange={(e) => updateField('fullName', e.target.value)}
            placeholder="Enter full name as per records"
            className={inputClass('fullName')}
          />
          {errors.fullName && <p className="text-xs text-[#D64545] mt-1">{errors.fullName}</p>}
        </div>

        <div>
          <label htmlFor="reg-regNo" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
            Registration Number <span className="text-[#D64545]">*</span>
          </label>
          <input
            id="reg-regNo"
            type="text"
            value={form.registrationNumber}
            onChange={(e) => updateField('registrationNumber', e.target.value.toUpperCase())}
            placeholder="University registration number"
            className={inputClass('registrationNumber')}
          />
          {errors.registrationNumber && (
            <p className="text-xs text-[#D64545] mt-1">{errors.registrationNumber}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="reg-college" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
            College Name <span className="text-[#D64545]">*</span>
          </label>
          <select
            id="reg-college"
            value={form.collegeId}
            onChange={(e) => updateField('collegeId', e.target.value)}
            className={inputClass('collegeId')}
          >
            <option value="">Select your college</option>
            {meta.colleges.map((col) => (
              <option key={col.id} value={col.id}>
                {col.name}
              </option>
            ))}
          </select>
          {errors.collegeId && <p className="text-xs text-[#D64545] mt-1">{errors.collegeId}</p>}
        </div>

        {isOtherCollege ? (
          <div>
            <label htmlFor="reg-customCollege" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
              Enter College Name <span className="text-[#D64545]">*</span>
            </label>
            <input
              id="reg-customCollege"
              type="text"
              value={form.customCollegeName}
              onChange={(e) => updateField('customCollegeName', e.target.value)}
              placeholder="Type your college name"
              className={inputClass('customCollegeName')}
            />
            {errors.customCollegeName && (
              <p className="text-xs text-[#D64545] mt-1">{errors.customCollegeName}</p>
            )}
          </div>
        ) : (
          <div>
            <label htmlFor="reg-mobile" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
              Mobile Number (10 digits) <span className="text-[#D64545]">*</span>
            </label>
            <input
              id="reg-mobile"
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
        )}
      </div>

      {isOtherCollege && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="reg-mobile2" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
              Mobile Number (10 digits) <span className="text-[#D64545]">*</span>
            </label>
            <input
              id="reg-mobile2"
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
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="reg-email" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
            Email Address <span className="text-[#D64545]">*</span>
          </label>
          <input
            id="reg-email"
            type="email"
            value={form.email}
            onChange={(e) => updateField('email', e.target.value)}
            placeholder="name@example.com"
            className={inputClass('email')}
          />
          {errors.email && <p className="text-xs text-[#D64545] mt-1">{errors.email}</p>}
        </div>

        <div>
          <label htmlFor="reg-degree" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
            Degree <span className="text-[#D64545]">*</span>
          </label>
          <select
            id="reg-degree"
            value={form.degreeId}
            onChange={(e) => updateField('degreeId', e.target.value)}
            className={inputClass('degreeId')}
          >
            <option value="">Select degree</option>
            {meta.degrees.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          {errors.degreeId && <p className="text-xs text-[#D64545] mt-1">{errors.degreeId}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="reg-branch" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
            Branch <span className="text-[#D64545]">*</span>
          </label>
          <select
            id="reg-branch"
            value={form.branchId}
            onChange={(e) => updateField('branchId', e.target.value)}
            className={inputClass('branchId')}
          >
            <option value="">Select branch</option>
            {meta.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          {errors.branchId && <p className="text-xs text-[#D64545] mt-1">{errors.branchId}</p>}
        </div>

        <div>
          <label htmlFor="reg-gender" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
            Gender <span className="text-[#D64545]">*</span>
          </label>
          <select
            id="reg-gender"
            value={form.gender}
            onChange={(e) => updateField('gender', e.target.value)}
            className={inputClass('gender')}
          >
            <option value="">Select gender</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
          </select>
          {errors.gender && <p className="text-xs text-[#D64545] mt-1">{errors.gender}</p>}
        </div>

        <div>
          <label htmlFor="reg-year" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
            Year of Study <span className="text-[#D64545]">*</span>
          </label>
          <select
            id="reg-year"
            value={form.yearOfStudy}
            onChange={(e) => updateField('yearOfStudy', e.target.value)}
            className={inputClass('yearOfStudy')}
          >
            <option value="">Select year</option>
            {YEARS.map((y) => (
              <option key={y.value} value={y.value}>
                {y.label}
              </option>
            ))}
          </select>
          {errors.yearOfStudy && (
            <p className="text-xs text-[#D64545] mt-1">{errors.yearOfStudy}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="reg-password" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
          Password <span className="text-[#D64545]">*</span>
        </label>
        <input
          id="reg-password"
          type="password"
          value={form.password}
          onChange={(e) => updateField('password', e.target.value)}
          placeholder="Minimum 6 characters"
          className={inputClass('password')}
        />
        {errors.password && <p className="text-xs text-[#D64545] mt-1">{errors.password}</p>}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-3 px-6 rounded-xl bg-[#1B2A4A] hover:bg-[#131E36] text-white font-medium text-sm sm:text-base transition-colors disabled:opacity-60 cursor-pointer shadow-sm"
      >
        {submitting ? 'Submitting...' : submitLabel}
      </button>
    </form>
  );
}
