import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-[#162238]/95 backdrop-blur-md text-slate-300 mt-auto border-t border-[#C9A227]/35">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm">
        <div className="text-center sm:text-left">
          <p className="font-medium text-white">ANDHRA UNIVERSITY HOSTELS</p>
          <p className="text-slate-400 text-xs mt-0.5">
            Visakhapatnam, Andhra Pradesh • Hostel Office Support (Mon–Sat, 9:30 AM – 5:30 PM)
          </p>
        </div>
        <div className="flex items-center gap-5">
          <Link to="/student/login" className="hover:text-[#C9A227] transition-colors">
            Student Portal
          </Link>
          <Link to="/employee/login" className="hover:text-[#C9A227] transition-colors">
            Employee Portal
          </Link>
          <Link
            to="/admin/login"
            className="text-slate-400 hover:text-[#C9A227] transition-colors text-xs"
          >
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
