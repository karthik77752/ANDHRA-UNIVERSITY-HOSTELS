import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import Breadcrumbs from '../../components/Breadcrumbs';
import StudentRegistrationForm from '../../components/StudentRegistrationForm';

export default function CashierRegisterStudentPage() {
  const navigate = useNavigate();
  const [createdInfo, setCreatedInfo] = useState(null);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs
        items={[
          { label: 'Cashier Desk', to: '/cashier/dashboard' },
          { label: 'Walk-in Student Registration' },
        ]}
      />

      {createdInfo ? (
        <div className="bg-white rounded-2xl shadow-sm border border-[#2E9E5B]/40 p-6 sm:p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-[#2E9E5B]/15 text-[#2E9E5B] flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-[#1B2A4A]">Student Registered!</h1>
          <p className="text-sm text-slate-600 mt-1">
            <strong>{createdInfo.student.fullName}</strong> ({createdInfo.student.registrationNumber}) has been assigned to{' '}
            <strong>{createdInfo.assignedBlock?.name || 'Pending Block'}</strong>.
          </p>

          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() =>
                navigate(
                  `/cashier/collect-payment?regNo=${encodeURIComponent(
                    createdInfo.student.registrationNumber
                  )}`
                )
              }
              className="px-6 py-3 rounded-xl bg-[#1B2A4A] hover:bg-[#131E36] text-white text-sm font-medium cursor-pointer"
            >
              Collect Cash Payment Now
            </button>
            <button
              type="button"
              onClick={() => setCreatedInfo(null)}
              className="px-6 py-3 rounded-xl border border-slate-300 text-sm font-medium text-[#1B2A4A] hover:bg-slate-50 cursor-pointer"
            >
              Register Another Student
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[#1B2A4A]">Walk-in Student Registration</h1>
            <p className="text-sm text-slate-600 mt-1">
              Create a student account at the cash counter so they can select a room or pay cash fees immediately.
            </p>
          </div>

          <StudentRegistrationForm
            submitEndpoint="/api/cashier/students/register"
            submitLabel="Register Walk-in Student"
            onSuccess={(res) => setCreatedInfo(res)}
          />
        </div>
      )}
    </div>
  );
}
