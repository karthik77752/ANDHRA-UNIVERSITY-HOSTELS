import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Download, CheckCircle2, Banknote } from 'lucide-react';
import { api, triggerFileDownload } from '../../lib/api';
import { formatFloor } from '../../lib/formatFloor';
import { useToast } from '../../context/ToastContext';
import Breadcrumbs from '../../components/Breadcrumbs';
import EmptyState from '../../components/EmptyState';

export default function CashierCollectPaymentPage() {
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const [regNo, setRegNo] = useState(searchParams.get('regNo') || '');
  const [searching, setSearching] = useState(false);
  const [studentData, setStudentData] = useState(null);

  const [paymentFor, setPaymentFor] = useState('ROOM_FEE');
  const [feeTierKey, setFeeTierKey] = useState('ROOM_FEE_STANDARD');
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [selectedMessIds, setSelectedMessIds] = useState([]);
  const [amountReceived, setAmountReceived] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [receiptPayment, setReceiptPayment] = useState(null);

  async function lookupStudent(targetReg) {
    const query = (targetReg || regNo).trim().toUpperCase();
    if (!query) {
      toast.error('Please enter a Registration Number.');
      return;
    }

    setSearching(true);
    setReceiptPayment(null);
    try {
      const res = await api.get(`/api/cashier/students/search?regNo=${encodeURIComponent(query)}`);
      setStudentData(res);

      const recKey = res.recommendedFeeKey || 'ROOM_FEE_STANDARD';
      setFeeTierKey(recKey);
      setSelectedRoomId(res.activeLock?.roomId || res.availableRooms?.[0]?.id || '');

      const pendingBills = (res.student.messBills || []).filter((b) => b.status === 'PENDING');
      const hasRoom = Boolean(res.student.allocation);

      if (hasRoom && pendingBills.length > 0) {
        setPaymentFor('MESS_DUES');
        setSelectedMessIds([pendingBills[0].id]);
        setAmountReceived(String(pendingBills[0].amountInr));
      } else {
        setPaymentFor('ROOM_FEE');
        const feeObj = res.feeOptions.find((f) => f.key === recKey);
        setAmountReceived(feeObj ? String(feeObj.amountInr) : '');
      }
    } catch (err) {
      setStudentData(null);
      toast.error(err.message);
    } finally {
      setSearching(false);
    }
  }

  useEffect(() => {
    const initial = searchParams.get('regNo');
    if (initial) {
      lookupStudent(initial);
    }
  }, []);

  // Auto-update suggested exact amount when toggling fee tier or mess bills
  useEffect(() => {
    if (!studentData) return;
    if (paymentFor === 'ROOM_FEE') {
      const feeObj = studentData.feeOptions.find((f) => f.key === feeTierKey);
      setAmountReceived(feeObj ? String(feeObj.amountInr) : '');
    } else {
      const pendingBills = (studentData.student.messBills || []).filter(
        (b) => b.status === 'PENDING'
      );
      const sum = pendingBills
        .filter((b) => selectedMessIds.includes(b.id))
        .reduce((acc, b) => acc + b.amountInr, 0);
      setAmountReceived(sum > 0 ? String(sum) : '');
    }
  }, [paymentFor, feeTierKey, selectedMessIds, studentData]);

  function toggleMessId(id) {
    setSelectedMessIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleConfirmCash(e) {
    e.preventDefault();
    if (!studentData) return;

    const amt = Number(amountReceived);
    if (!Number.isInteger(amt) || amt <= 0) {
      toast.error('Please enter a valid cash amount.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        studentId: studentData.student.id,
        paymentFor,
        amountReceived: amt,
        ...(paymentFor === 'ROOM_FEE'
          ? { feeTierKey, roomId: selectedRoomId }
          : { messBillIds: selectedMessIds }),
      };

      const res = await api.post('/api/cashier/payments/cash', payload);
      toast.success(res.message);
      setReceiptPayment(res.payment);
      await lookupStudent(studentData.student.registrationNumber);
      setReceiptPayment(res.payment);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const pendingMess = (studentData?.student?.messBills || []).filter(
    (b) => b.status === 'PENDING'
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs
        items={[
          { label: 'Cashier Desk', to: '/cashier/dashboard' },
          { label: 'Search & Record Cash Payment' },
        ]}
      />

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#1B2A4A]">Record Cash Payment</h1>
        <p className="text-sm text-slate-600 mt-1">
          Search a student by Registration Number to view dues, record cash payment, and print a PDF receipt.
        </p>
      </div>

      {/* Search Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          lookupStudent();
        }}
        className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs mb-6 flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={regNo}
            onChange={(e) => setRegNo(e.target.value.toUpperCase())}
            placeholder="Enter Student Registration Number"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-[#1B2A4A]"
            aria-label="Student Registration Number"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className="px-6 py-2.5 rounded-xl bg-[#1B2A4A] hover:bg-[#131E36] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
        >
          {searching ? 'Searching...' : 'Search Student'}
        </button>
      </form>

      {/* Printable Receipt Banner after Cash Payment */}
      {receiptPayment && (
        <div className="bg-white rounded-2xl border border-[#2E9E5B]/50 p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="bg-[#FAF7F2] px-2 py-1.5 rounded-xl border border-slate-200 shrink-0">
              <img
                src="/images/au-logo.png"
                alt="Andhra University Logo"
                className="h-9 w-auto object-contain"
              />
            </div>
            <CheckCircle2 className="w-7 h-7 text-[#2E9E5B] shrink-0" />
            <div>
              <h2 className="text-lg font-semibold text-[#1B2A4A]">
                Cash Receipt Issued: {receiptPayment.receiptNumber}
              </h2>
              <p className="text-sm text-slate-600">
                Amount Recorded: ₹{receiptPayment.amountInr.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => triggerFileDownload(`/api/payments/${receiptPayment.id}/receipt`)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2E9E5B] hover:bg-[#25834a] text-white text-sm font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download / Print Receipt (PDF)
          </button>
        </div>
      )}

      {!studentData ? (
        <EmptyState
          title="Search for a student"
          description="Enter a student's registration number above to view their room allocation status and pending mess dues."
          icon={Search}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Student Summary */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4 h-fit">
            <div>
              <span className="text-xs uppercase font-semibold text-[#C9A227]">Student Profile</span>
              <h2 className="text-xl font-bold text-[#1B2A4A] mt-0.5">
                {studentData.student.fullName}
              </h2>
              <p className="text-sm text-slate-600">{studentData.student.registrationNumber}</p>
            </div>

            <div className="text-sm space-y-2 border-t border-slate-200 pt-4">
              <div className="flex justify-between">
                <span className="text-slate-500">Branch</span>
                <strong className="text-right">{studentData.student.branch?.name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Course / Year</span>
                <strong>
                  {studentData.student.degree?.name} • Year {studentData.student.yearOfStudy}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Assigned Block</span>
                <strong>{studentData.assignedBlock?.name || '—'}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Room Status</span>
                {studentData.student.allocation ? (
                  <strong className="text-[#2E9E5B]">
                    Room {studentData.student.allocation.room.roomNumber} (Paid)
                  </strong>
                ) : (
                  <strong className="text-[#D64545]">Not Allocated</strong>
                )}
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Pending Mess Bills</span>
                <strong>{pendingMess.length}</strong>
              </div>
            </div>
          </div>

          {/* Cash Payment Form */}
          <form
            onSubmit={handleConfirmCash}
            className="lg:col-span-3 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-5"
          >
            <h2 className="text-lg font-semibold text-[#1B2A4A]">Collect Cash Payment</h2>

            {/* Payment Type Toggle */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={Boolean(studentData.student.allocation)}
                onClick={() => setPaymentFor('ROOM_FEE')}
                className={`py-2.5 px-4 rounded-xl text-sm font-medium border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  paymentFor === 'ROOM_FEE'
                    ? 'bg-[#1B2A4A] text-white border-[#1B2A4A]'
                    : 'bg-white text-[#1B2A4A] border-slate-300'
                }`}
              >
                Hostel Room Fee
              </button>
              <button
                type="button"
                disabled={pendingMess.length === 0}
                onClick={() => setPaymentFor('MESS_DUES')}
                className={`py-2.5 px-4 rounded-xl text-sm font-medium border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  paymentFor === 'MESS_DUES'
                    ? 'bg-[#1B2A4A] text-white border-[#1B2A4A]'
                    : 'bg-white text-[#1B2A4A] border-slate-300'
                }`}
              >
                Mess Bill ({pendingMess.length})
              </button>
            </div>

            {paymentFor === 'ROOM_FEE' ? (
              studentData.student.allocation ? (
                <p className="text-sm text-[#2E9E5B] font-medium">
                  This student already paid for Room {studentData.student.allocation.room.roomNumber}.
                </p>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
                      Room in {studentData.assignedBlock?.name}
                    </label>
                    {studentData.activeLock && (
                      <p className="text-xs text-[#2E9E5B] mb-1.5">
                        Student has an active lock on Room {studentData.activeLock.room.roomNumber}.
                      </p>
                    )}
                    <select
                      value={selectedRoomId}
                      onChange={(e) => setSelectedRoomId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                      required
                    >
                      <option value="">Select available room</option>
                      {studentData.availableRooms.map((r) => (
                        <option key={r.id} value={r.id}>
                          Room {r.roomNumber} ({formatFloor(r.floor)} — {r.capacity - r.currentOccupancy} bed(s) open)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
                      Fee Tier
                    </label>
                    <select
                      value={feeTierKey}
                      onChange={(e) => setFeeTierKey(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      {studentData.feeOptions.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label} — ₹{opt.amountInr.toLocaleString('en-IN')}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )
            ) : pendingMess.length === 0 ? (
              <p className="text-sm text-slate-600">No pending mess bills for this student.</p>
            ) : (
              <div className="space-y-2">
                <label className="block text-sm font-medium text-[#1B2A4A]">
                  Select Pending Mess Bill(s)
                </label>
                {pendingMess.map((bill) => (
                  <label
                    key={bill.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:bg-[#FAF7F2] cursor-pointer text-sm"
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={selectedMessIds.includes(bill.id)}
                        onChange={() => toggleMessId(bill.id)}
                        className="accent-[#1B2A4A]"
                      />
                      <span>
                        <strong>{bill.month}</strong> (Due{' '}
                        {new Date(bill.dueDate).toLocaleDateString('en-IN')})
                      </span>
                    </span>
                    <strong>₹{bill.amountInr.toLocaleString('en-IN')}</strong>
                  </label>
                ))}
              </div>
            )}

            <div>
              <label htmlFor="cash-amt" className="block text-sm font-medium text-[#1B2A4A] mb-1.5">
                Cash Amount Received (₹)
              </label>
              <input
                id="cash-amt"
                type="number"
                value={amountReceived}
                onChange={(e) => setAmountReceived(e.target.value)}
                placeholder="Enter exact amount received"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
                required
              />
            </div>

            <button
              type="submit"
              disabled={
                submitting ||
                (paymentFor === 'ROOM_FEE' && Boolean(studentData.student.allocation)) ||
                (paymentFor === 'MESS_DUES' && selectedMessIds.length === 0)
              }
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#1B2A4A] hover:bg-[#131E36] text-white font-medium text-sm disabled:opacity-50 cursor-pointer"
            >
              <Banknote className="w-4 h-4 text-[#C9A227]" />
              {submitting ? 'Recording Payment...' : 'Confirm Cash Payment & Generate Receipt'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
