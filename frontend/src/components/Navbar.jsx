import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X, User, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ROLE_LINKS = {
  STUDENT: [
    { to: '/student/dashboard', label: 'Dashboard' },
    { to: '/student/allocation', label: 'Room Selection' },
    { to: '/student/payment', label: 'Payments' },
    { to: '/student/mess-dues', label: 'Mess Dues' },
  ],
  HOSTEL_MANAGER: [
    { to: '/manager/dashboard', label: 'Overview' },
    { to: '/manager/rooms', label: 'Allocated Rooms' },
    { to: '/manager/students', label: 'Students' },
    { to: '/manager/payments', label: 'Payments' },
    { to: '/manager/mess-clearance', label: 'Mess Clearance' },
    { to: '/manager/mess-upload', label: 'Upload Bills' },
  ],
  CASHIER: [
    { to: '/cashier/dashboard', label: 'Cashier Desk' },
    { to: '/cashier/collect-payment', label: 'Collect Cash' },
    { to: '/cashier/register-student', label: 'Register Student' },
  ],
  ADMIN: [
    { to: '/admin/dashboard', label: 'Overview' },
    { to: '/admin/employees', label: 'Employees' },
    { to: '/admin/blocks-rooms', label: 'Blocks & Rooms' },
    { to: '/admin/block-rules', label: 'Block Rules' },
    { to: '/admin/academics-fees', label: 'Lists & Fees' },
    { to: '/admin/audit-logs', label: 'Audit Logs' },
  ],
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = user ? ROLE_LINKS[user.role] || [] : [];

  const homeTarget = user
    ? user.role === 'STUDENT'
      ? '/student/dashboard'
      : user.role === 'HOSTEL_MANAGER'
      ? '/manager/dashboard'
      : user.role === 'CASHIER'
      ? '/cashier/dashboard'
      : '/admin/dashboard'
    : '/';

  const displayName = user
    ? user.student?.fullName || user.employee?.fullName || user.username
    : null;

  async function handleLogout() {
    await logout();
    toast.info('Signed out safely.');
    setMobileOpen(false);
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-40 bg-[#162238]/95 backdrop-blur-md text-white shadow-md border-b border-[#C9A227]/35">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 sm:h-24 gap-3 py-2">
          <Link
            to={homeTarget}
            className="flex items-center group"
            onClick={() => setMobileOpen(false)}
          >
            <div className="bg-white rounded-xl px-3 py-1.5 shadow-sm shrink-0 flex items-center">
              <img
                src="/images/au-logo.png"
                alt="Andhra University"
                className="h-12 sm:h-16 w-auto object-contain"
              />
            </div>
          </Link>

          {/* Desktop Navigation (Only when signed in) */}
          {user && (
            <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
              {navItems.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#C9A227] text-[#1B2A4A]'
                        : 'text-slate-200 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          )}

          {/* Top-Right Home Option (when signed out) */}
          {!user && (
            <Link
              to="/"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors shrink-0 ${
                location.pathname === '/'
                  ? 'bg-[#C9A227] text-[#162238] font-semibold'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </Link>
          )}

          {/* Right User Area */}
          {user && (
            <div className="hidden lg:flex items-center gap-2.5">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-colors"
                title="Home"
              >
                <Home className="w-4 h-4 text-[#C9A227]" />
                <span>Home</span>
              </Link>
              <div className="flex items-center gap-2 text-xs bg-white/10 px-3 py-1.5 rounded-full">
                <User className="w-3.5 h-3.5 text-[#C9A227]" />
                <span className="font-medium max-w-[140px] truncate">{displayName}</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            </div>
          )}

          {/* Mobile Hamburger (Only when signed in) */}
          {user && (
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="lg:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          )}
        </div>

        {/* Mobile Drawer */}
        {user && mobileOpen && (
          <nav className="lg:hidden pb-4 pt-2 border-t border-white/10 space-y-1" aria-label="Mobile navigation">
            <div className="px-3 py-2 mb-2 text-xs text-[#E6D59C] bg-white/5 rounded-lg flex items-center justify-between">
              <span>Signed in as <strong>{displayName}</strong></span>
              <span className="uppercase tracking-wider text-[10px] bg-[#C9A227] text-[#1B2A4A] px-2 py-0.5 rounded font-semibold">
                {user.role.replace('_', ' ')}
              </span>
            </div>
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-100 hover:bg-white/10"
            >
              <Home className="w-4 h-4 text-[#C9A227]" />
              Home
            </Link>
            {navItems.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                    active
                      ? 'bg-[#C9A227] text-[#1B2A4A]'
                      : 'text-slate-100 hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="w-full text-left flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-red-200 hover:bg-white/10 mt-2"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}
