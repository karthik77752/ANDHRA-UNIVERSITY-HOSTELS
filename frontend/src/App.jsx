import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import MotionPoster from './components/MotionPoster';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import StudentLoginPage from './pages/StudentLoginPage';
import StudentRegisterPage from './pages/StudentRegisterPage';
import EmployeeLoginPage from './pages/EmployeeLoginPage';
import EmployeeRegisterPage from './pages/EmployeeRegisterPage';
import AdminLoginPage from './pages/AdminLoginPage';

import StudentDashboardPage from './pages/student/StudentDashboardPage';
import HostelAllocationPage from './pages/student/HostelAllocationPage';
import PaymentPage from './pages/student/PaymentPage';
import MessDuesPage from './pages/student/MessDuesPage';

import ManagerDashboardPage from './pages/manager/ManagerDashboardPage';
import ManagerRoomsPage from './pages/manager/ManagerRoomsPage';
import ManagerStudentsPage from './pages/manager/ManagerStudentsPage';
import ManagerPaymentsPage from './pages/manager/ManagerPaymentsPage';
import ManagerMessClearancePage from './pages/manager/ManagerMessClearancePage';
import ManagerMessUploadPage from './pages/manager/ManagerMessUploadPage';

import CashierDashboardPage from './pages/cashier/CashierDashboardPage';
import CashierRegisterStudentPage from './pages/cashier/CashierRegisterStudentPage';
import CashierCollectPaymentPage from './pages/cashier/CashierCollectPaymentPage';

import AdminChangePasswordPage from './pages/admin/AdminChangePasswordPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminEmployeesPage from './pages/admin/AdminEmployeesPage';
import AdminBlocksRoomsPage from './pages/admin/AdminBlocksRoomsPage';
import AdminBlockRulesPage from './pages/admin/AdminBlockRulesPage';
import AdminAcademicsFeesPage from './pages/admin/AdminAcademicsFeesPage';
import AdminAuditLogsPage from './pages/admin/AdminAuditLogsPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <MotionPoster />
          <div className="min-h-screen flex flex-col bg-[#F7F3EA]">
            <Navbar />
            <main className="flex-1">
              <Routes>
                {/* Public */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/student/login" element={<StudentLoginPage />} />
                <Route path="/student/register" element={<StudentRegisterPage />} />
                <Route path="/employee/login" element={<EmployeeLoginPage />} />
                <Route path="/employee/register" element={<EmployeeRegisterPage />} />
                <Route path="/admin/login" element={<AdminLoginPage />} />

                {/* Student Portal */}
                <Route
                  path="/student/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['STUDENT']}>
                      <StudentDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student/allocation"
                  element={
                    <ProtectedRoute allowedRoles={['STUDENT']}>
                      <HostelAllocationPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student/payment"
                  element={
                    <ProtectedRoute allowedRoles={['STUDENT']}>
                      <PaymentPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student/mess-dues"
                  element={
                    <ProtectedRoute allowedRoles={['STUDENT']}>
                      <MessDuesPage />
                    </ProtectedRoute>
                  }
                />

                {/* Hostel Manager Portal */}
                <Route
                  path="/manager/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['HOSTEL_MANAGER']}>
                      <ManagerDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/manager/rooms"
                  element={
                    <ProtectedRoute allowedRoles={['HOSTEL_MANAGER']}>
                      <ManagerRoomsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/manager/students"
                  element={
                    <ProtectedRoute allowedRoles={['HOSTEL_MANAGER']}>
                      <ManagerStudentsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/manager/payments"
                  element={
                    <ProtectedRoute allowedRoles={['HOSTEL_MANAGER']}>
                      <ManagerPaymentsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/manager/mess-clearance"
                  element={
                    <ProtectedRoute allowedRoles={['HOSTEL_MANAGER']}>
                      <ManagerMessClearancePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/manager/mess-upload"
                  element={
                    <ProtectedRoute allowedRoles={['HOSTEL_MANAGER']}>
                      <ManagerMessUploadPage />
                    </ProtectedRoute>
                  }
                />

                {/* Cashier Portal */}
                <Route
                  path="/cashier/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['CASHIER']}>
                      <CashierDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/cashier/register-student"
                  element={
                    <ProtectedRoute allowedRoles={['CASHIER']}>
                      <CashierRegisterStudentPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/cashier/collect-payment"
                  element={
                    <ProtectedRoute allowedRoles={['CASHIER']}>
                      <CashierCollectPaymentPage />
                    </ProtectedRoute>
                  }
                />

                {/* Admin Panel */}
                <Route
                  path="/admin/change-password"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AdminChangePasswordPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/employees"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AdminEmployeesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/blocks-rooms"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AdminBlocksRoomsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/block-rules"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AdminBlockRulesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/academics-fees"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AdminAcademicsFeesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/audit-logs"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AdminAuditLogsPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
