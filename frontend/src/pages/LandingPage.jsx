import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { StudentIcon, EmployeeIcon } from '../components/RealisticIcons';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user } = useAuth();

  const portalLink = user
    ? user.role === 'STUDENT'
      ? '/student/dashboard'
      : user.role === 'HOSTEL_MANAGER'
      ? '/manager/dashboard'
      : user.role === 'CASHIER'
      ? '/cashier/dashboard'
      : '/admin/dashboard'
    : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="text-center mb-8">
        <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#162238]">
          ANDHRA UNIVERSITY HOSTELS
        </h1>
        {portalLink && (
          <div className="mt-5">
            <Link
              to={portalLink}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C9A227] hover:bg-[#b8921f] text-[#1B2A4A] font-semibold text-sm sm:text-base transition-colors shadow-sm"
            >
              Continue to Your Dashboard
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>

      {/* Main Login Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Student Card */}
        <div className="bg-[#FCFBF7] rounded-2xl p-6 sm:p-8 shadow-md border border-[#E2D9C5] flex flex-col justify-between">
          <div>
            <div className="w-14 h-14 rounded-2xl bg-[#FAF7F2] border border-[#C9A227]/40 flex items-center justify-center mb-5 shadow-xs">
              <StudentIcon className="w-11 h-11" />
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#1B2A4A]">Student Login</h2>
          </div>
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <Link
              to="/student/login"
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1B2A4A] hover:bg-[#131E36] text-white font-medium text-sm transition-colors"
            >
              Student Sign In
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/student/register"
              className="flex-1 inline-flex items-center justify-center px-5 py-3 rounded-xl border border-[#1B2A4A]/25 hover:bg-[#FAF7F2] text-[#1B2A4A] font-medium text-sm transition-colors"
            >
              New Registration
            </Link>
          </div>
        </div>

        {/* Employee Card */}
        <div className="bg-[#FCFBF7] rounded-2xl p-6 sm:p-8 shadow-md border border-[#E2D9C5] flex flex-col justify-between">
          <div>
            <div className="w-14 h-14 rounded-2xl bg-[#FAF7F2] border border-[#1B2A4A]/20 flex items-center justify-center mb-5 shadow-xs">
              <EmployeeIcon className="w-11 h-11" />
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#1B2A4A]">Employee Login</h2>
          </div>
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <Link
              to="/employee/login"
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#C9A227] hover:bg-[#b8921f] text-[#1B2A4A] font-semibold text-sm transition-colors"
            >
              Staff Sign In
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/employee/register"
              className="flex-1 inline-flex items-center justify-center px-5 py-3 rounded-xl border border-[#1B2A4A]/25 hover:bg-[#FAF7F2] text-[#1B2A4A] font-medium text-sm transition-colors"
            >
              Employee Registration
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
