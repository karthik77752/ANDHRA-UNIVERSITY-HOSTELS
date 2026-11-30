import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  HostelRoomIcon,
  DirectoryPeopleIcon,
  PaymentLedgerIcon,
  ClearanceStampIcon,
  UploadFileIcon,
} from '../../components/RealisticIcons';
import { useAuth } from '../../context/AuthContext';
import Breadcrumbs from '../../components/Breadcrumbs';

export default function ManagerDashboardPage() {
  const { user } = useAuth();
  const name = user?.employee?.fullName || 'Hostel Manager';

  const links = [
    {
      to: '/manager/rooms',
      title: 'Allocated Rooms',
      desc: 'Filter occupancy by block, floor, branch, and year.',
      icon: HostelRoomIcon,
    },
    {
      to: '/manager/students',
      title: 'Student Directory',
      desc: 'Search resident details and assigned room numbers.',
      icon: DirectoryPeopleIcon,
    },
    {
      to: '/manager/payments',
      title: 'Payments & Exports',
      desc: 'Filter online/cash payments and export to Excel or CSV.',
      icon: PaymentLedgerIcon,
    },
    {
      to: '/manager/mess-clearance',
      title: 'Mess Clearance',
      desc: 'Track cleared vs pending mess bills by month.',
      icon: ClearanceStampIcon,
    },
    {
      to: '/manager/mess-upload',
      title: 'Upload Mess Bills',
      desc: 'Import monthly Excel/CSV bills with validation preview.',
      icon: UploadFileIcon,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs items={[{ label: 'Hostel Manager Dashboard' }]} />

      <div className="mb-6">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#C9A227]">
          Hostel Manager Portal
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1B2A4A] mt-0.5">
          Welcome, {name}
        </h1>
      </div>

      {/* Quick Navigation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="group bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md hover:border-[#1B2A4A]/30 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-13 h-13 rounded-2xl bg-[#FAF7F2] border border-slate-200/80 flex items-center justify-center mb-4 shadow-xs">
                  <Icon className="w-10 h-10" />
                </div>
                <h2 className="text-lg font-semibold text-[#1B2A4A]">{item.title}</h2>
                <p className="text-sm text-slate-600 mt-1">{item.desc}</p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B2A4A]">
                Open <ArrowRight className="w-4 h-4 text-[#C9A227] group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
