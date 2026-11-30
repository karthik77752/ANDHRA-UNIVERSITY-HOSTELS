import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSkeleton from './LoadingSkeleton';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10">
        <LoadingSkeleton lines={5} />
      </div>
    );
  }

  if (!user) {
    const loginPath = allowedRoles?.includes('ADMIN')
      ? '/admin/login'
      : allowedRoles?.some((r) => ['HOSTEL_MANAGER', 'CASHIER'].includes(r))
      ? '/employee/login'
      : '/student/login';
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallback =
      user.role === 'STUDENT'
        ? '/student/dashboard'
        : user.role === 'HOSTEL_MANAGER'
        ? '/manager/dashboard'
        : user.role === 'CASHIER'
        ? '/cashier/dashboard'
        : '/admin/dashboard';
    return <Navigate to={fallback} replace />;
  }

  if (
    user.role === 'ADMIN' &&
    user.mustChangePassword &&
    location.pathname !== '/admin/change-password'
  ) {
    return <Navigate to="/admin/change-password" replace />;
  }

  return children;
}
