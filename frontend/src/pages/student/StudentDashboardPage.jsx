import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Download,
  ArrowRight,
} from 'lucide-react';
import {
  HostelRoomIcon,
  PaymentLedgerIcon,
  MessDiningIcon,
  BlockBuildingIcon,
} from '../../components/RealisticIcons';
import { api, triggerFileDownload } from '../../lib/api';
import { formatFloor } from '../../lib/formatFloor';
import { useToast } from '../../context/ToastContext';
import Breadcrumbs from '../../components/Breadcrumbs';
import LoadingSkeleton from '../../components/LoadingSkeleton';

export default function StudentDashboardPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/api/student/dashboard')
      .then(setData)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <LoadingSkeleton lines={4} />
        <LoadingSkeleton lines={4} />
      </div>
    );
  }

  if (!data) return null;

  const { student, assignedBlock, allocation, activeLock, pendingMessCount, pendingMessTotal } = data;
  const firstName = student.fullName.split(' ')[0];
  const collegeDisplay = student.customCollegeName || student.college?.name;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs items={[{ label: 'Student Dashboard' }]} />

      {/* Welcome Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-6 sm:p-8 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#C9A227] bg-[#FAF7F2] px-3 py-1 rounded-full border border-[#C9A227]/30 mb-2">
              Student Resident Portal
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1B2A4A]">
              Welcome back, {firstName} 👋
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {student.registrationNumber} • {student.degree?.name} — {student.branch?.name} (Year {student.yearOfStudy})
            </p>
            <p className="text-xs text-slate-500 mt-0.5">{collegeDisplay}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0">
            <div className="bg-[#FAF7F2] rounded-xl p-3.5 border border-slate-200/80 min-w-[155px]">
              <span className="text-[11px] uppercase tracking-wider text-slate-500 font-medium block">
                Allotted Block
              </span>
              <span className="text-base font-semibold text-[#1B2A4A] mt-0.5 flex items-center gap-1.5">
                <BlockBuildingIcon className="w-5 h-5" />
                {assignedBlock?.name || 'Pending'}
              </span>
            </div>

            <div className="bg-[#FAF7F2] rounded-xl p-3.5 border border-slate-200/80 min-w-[155px]">
              <span className="text-[11px] uppercase tracking-wider text-slate-500 font-medium block">
                Room Status
              </span>
              {allocation ? (
                <span className="text-base font-semibold text-[#2E9E5B] mt-0.5 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Room {allocation.room.roomNumber}
                </span>
              ) : activeLock ? (
                <span className="text-base font-semibold text-[#C9A227] mt-0.5 flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  Locked {activeLock.room.roomNumber}
                </span>
              ) : (
                <span className="text-base font-semibold text-slate-700 mt-0.5 block">
                  Not Selected
                </span>
              )}
            </div>

            <div className="bg-[#FAF7F2] rounded-xl p-3.5 border border-slate-200/80 min-w-[155px]">
              <span className="text-[11px] uppercase tracking-wider text-slate-500 font-medium block">
                Room Fee Status
              </span>
              {allocation ? (
                <span className="text-base font-semibold text-[#2E9E5B] mt-0.5 block">
                  Paid (₹{allocation.payment.amountInr.toLocaleString('en-IN')})
                </span>
              ) : (
                <span className="text-base font-semibold text-[#D64545] mt-0.5 block">
                  Unpaid
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Three Big Action Tiles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Tile 1: Hostel Allocation */}
        <Link
          to="/student/allocation"
          className="group bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 hover:border-[#1B2A4A]/40 hover:shadow-md transition-all flex flex-col justify-between"
        >
          <div>
            <div className="w-14 h-14 rounded-2xl bg-[#FAF7F2] border border-[#2E9E5B]/30 flex items-center justify-center mb-4 shadow-xs">
              <HostelRoomIcon className="w-11 h-11" />
            </div>
            <h2 className="text-lg font-semibold text-[#1B2A4A]">Hostel Allocation</h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              {allocation
                ? `You are staying in ${allocation.room.block.name}, Room ${allocation.room.roomNumber} (${formatFloor(allocation.room.floor)}).`
                : `Browse available rooms in ${assignedBlock?.name || 'your block'} and pick the room that feels right for you.`}
            </p>
          </div>
          <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#1B2A4A] group-hover:translate-x-1 transition-transform">
            {allocation ? 'View Room & Receipt' : 'Explore Rooms'}
            <ArrowRight className="w-4 h-4 text-[#C9A227]" />
          </div>
        </Link>

        {/* Tile 2: Room Payment */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 flex flex-col justify-between">
          <div>
            <div className="w-14 h-14 rounded-2xl bg-[#FAF7F2] border border-[#C9A227]/40 flex items-center justify-center mb-4 shadow-xs">
              <PaymentLedgerIcon className="w-11 h-11" />
            </div>
            <h2 className="text-lg font-semibold text-[#1B2A4A]">Room Fee Payment</h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              {allocation
                ? `Paid via ${allocation.payment.mode} (Receipt ${allocation.payment.receiptNumber}).`
                : activeLock
                ? `Room ${activeLock.room.roomNumber} is currently held for you. Complete payment to confirm your allotment.`
                : 'Select an available room first to lock it for 10 minutes, then proceed to payment.'}
            </p>
          </div>
          <div className="mt-6">
            {allocation ? (
              <button
                type="button"
                onClick={() => triggerFileDownload(`/api/payments/${allocation.payment.id}/receipt`)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B2A4A] hover:underline cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#2E9E5B]" />
                Download Room Receipt (PDF)
              </button>
            ) : (
              <Link
                to={activeLock ? '/student/payment' : '/student/allocation'}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B2A4A] hover:underline"
              >
                {activeLock ? 'Complete Room Payment' : 'Pick a Room First'}
                <ArrowRight className="w-4 h-4 text-[#C9A227]" />
              </Link>
            )}
          </div>
        </div>

        {/* Tile 3: Mess Dues */}
        <Link
          to="/student/mess-dues"
          className="group bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 hover:border-[#1B2A4A]/40 hover:shadow-md transition-all flex flex-col justify-between"
        >
          <div>
            <div className="w-14 h-14 rounded-2xl bg-[#FAF7F2] border border-[#1B2A4A]/20 flex items-center justify-center mb-4 shadow-xs">
              <MessDiningIcon className="w-11 h-11" />
            </div>
            <h2 className="text-lg font-semibold text-[#1B2A4A]">Mess Dues</h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              {pendingMessCount > 0
                ? `You have ${pendingMessCount} pending mess bill(s) totaling ₹${pendingMessTotal.toLocaleString('en-IN')}.`
                : 'All mess bills are cleared! View your past mess payment receipts anytime.'}
            </p>
          </div>
          <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#1B2A4A] group-hover:translate-x-1 transition-transform">
            {pendingMessCount > 0 ? 'Pay Mess Dues' : 'View Mess History'}
            <ArrowRight className="w-4 h-4 text-[#C9A227]" />
          </div>
        </Link>
      </div>
    </div>
  );
}
