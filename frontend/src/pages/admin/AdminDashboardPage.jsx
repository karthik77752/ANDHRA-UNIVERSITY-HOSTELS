import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  DirectoryPeopleIcon,
  BlockBuildingIcon,
  RulesBranchIcon,
  StudentIcon,
  AuditScrollIcon,
  AdminShieldIcon,
} from '../../components/RealisticIcons';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import Breadcrumbs from '../../components/Breadcrumbs';
import LoadingSkeleton from '../../components/LoadingSkeleton';

export default function AdminDashboardPage() {
  const toast = useToast();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/api/admin/overview')
      .then((res) => setOverview(res.overview))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <LoadingSkeleton lines={6} />
      </div>
    );
  }

  const cards = [
    {
      to: '/admin/employees',
      title: 'Employees',
      count: `${overview?.employees ?? 0} staff`,
      desc: 'Create or disable Hostel Manager and Cashier accounts.',
      icon: DirectoryPeopleIcon,
    },
    {
      to: '/admin/blocks-rooms',
      title: 'Blocks & Rooms',
      count: `${overview?.blocks ?? 0} blocks • ${overview?.rooms ?? 0} rooms`,
      desc: 'Rename blocks, manage rooms, or bulk import via CSV.',
      icon: BlockBuildingIcon,
    },
    {
      to: '/admin/block-rules',
      title: 'Block Assignment Rules',
      count: `${overview?.blockRules ?? 0} rules`,
      desc: 'Configure priority-based gender, branch, degree, and year rules.',
      icon: RulesBranchIcon,
    },
    {
      to: '/admin/academics-fees',
      title: 'Lists & Fee Amounts',
      count: 'Colleges, Branches, Fees',
      desc: 'Edit dropdown options for colleges, branches, degrees, and fees.',
      icon: StudentIcon,
    },
    {
      to: '/admin/audit-logs',
      title: 'Audit Logs',
      count: `${overview?.auditCount ?? 0} events`,
      desc: 'Review who did what across logins, payments, and configuration.',
      icon: AuditScrollIcon,
    },
    {
      to: '/admin/change-password',
      title: 'Admin Security',
      count: 'Password settings',
      desc: 'Update your administrator login password anytime.',
      icon: AdminShieldIcon,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs items={[{ label: 'Admin Dashboard' }]} />

      <div className="mb-6">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#C9A227]">
          System Administration
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1B2A4A] mt-0.5">
          Hostel Office Control Panel
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {overview?.students ?? 0} student(s) currently registered in the system.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.to}
              to={c.to}
              className="group bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md hover:border-[#1B2A4A]/30 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-13 h-13 rounded-2xl bg-[#FAF7F2] border border-slate-200/80 flex items-center justify-center shadow-xs">
                    <Icon className="w-10 h-10" />
                  </div>
                  <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                    {c.count}
                  </span>
                </div>
                <h2 className="text-lg font-semibold text-[#1B2A4A]">{c.title}</h2>
                <p className="text-sm text-slate-600 mt-1">{c.desc}</p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B2A4A]">
                Manage <ArrowRight className="w-4 h-4 text-[#C9A227] group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
