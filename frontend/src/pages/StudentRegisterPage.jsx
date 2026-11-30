import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import StudentRegistrationForm from '../components/StudentRegistrationForm';

export default function StudentRegisterPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 sm:py-10">
      <div className="text-center mb-5">
        <h2 className="inline-block px-5 py-2 rounded-2xl bg-[#FCFBF7]/92 backdrop-blur-sm border border-[#C9A227]/40 shadow-sm text-base sm:text-lg font-bold tracking-wide text-[#162238]">
          ANDHRA UNIVERSITY HOSTELS
        </h2>
      </div>

      <div className="bg-white/95 backdrop-blur-xs rounded-2xl shadow-md border border-slate-200/80 p-6 sm:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-[#1B2A4A]">Student Hostel Registration</h1>
          <p className="text-sm text-slate-600 mt-1">
            Fill in your details carefully once. We’ll pre-fill them across room allocation, payments, and official receipts.
          </p>
        </div>

        <StudentRegistrationForm
          submitEndpoint="/api/auth/student/register"
          submitLabel="Complete Registration"
          onSuccess={(res) => {
            setUser(res.user);
            navigate('/student/dashboard');
          }}
        />

        <p className="text-center text-sm text-slate-600 mt-6">
          Already registered?{' '}
          <Link to="/student/login" className="font-semibold text-[#1B2A4A] hover:underline">
            Sign in instead
          </Link>
        </p>
      </div>
    </div>
  );
}
