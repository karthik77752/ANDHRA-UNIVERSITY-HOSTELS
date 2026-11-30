import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BedDouble,
  CheckCircle2,
  Download,
  Clock,
  Info,
  X,
  Building2,
} from 'lucide-react';
import { api, triggerFileDownload } from '../../lib/api';
import { formatFloor } from '../../lib/formatFloor';
import { useToast } from '../../context/ToastContext';
import Breadcrumbs from '../../components/Breadcrumbs';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function HostelAllocationPage() {
  const toast = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedFloor, setSelectedFloor] = useState('ALL');
  const [activeRoom, setActiveRoom] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [locking, setLocking] = useState(false);

  async function loadRooms() {
    try {
      const res = await api.get('/api/student/block-rooms');
      setData(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRooms();
  }, []);

  async function handleConfirmLock() {
    if (!activeRoom) return;
    setLocking(true);
    try {
      const res = await api.post(`/api/student/rooms/${activeRoom.id}/lock`, {});
      toast.success(res.message);
      setConfirmOpen(false);
      navigate('/student/payment');
    } catch (err) {
      toast.error(err.message);
      setConfirmOpen(false);
      setActiveRoom(null);
      loadRooms();
    } finally {
      setLocking(false);
    }
  }

  async function handleReleaseExistingLock() {
    try {
      await api.post('/api/student/rooms/lock/release', {});
      toast.info('Previous room reservation released.');
      loadRooms();
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-4">
        <LoadingSkeleton lines={6} />
      </div>
    );
  }

  if (!data) return null;
  const { assignedBlock, allocation, activeLock, rooms } = data;

  // If student already has an allocated room, show summary + receipt download
  if (allocation) {
    let amenities = [];
    try {
      amenities = JSON.parse(allocation.room.amenities || '[]');
    } catch {
      amenities = [];
    }

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Breadcrumbs
          items={[
            { label: 'Dashboard', to: '/student/dashboard' },
            { label: 'Hostel Allocation' },
          ]}
        />

        <div className="bg-white rounded-2xl shadow-sm border border-[#2E9E5B]/40 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#2E9E5B]/10 text-[#2E9E5B] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#2E9E5B]">
                Room Confirmed
              </span>
              <h1 className="text-2xl font-bold text-[#1B2A4A] mt-0.5">
                {allocation.room.block.name} — Room {allocation.room.roomNumber}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                {formatFloor(allocation.room.floor)} • Allocated on{' '}
                {new Date(allocation.allocatedAt).toLocaleDateString('en-IN', {
                  dateStyle: 'medium',
                })}
              </p>

              {amenities.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {amenities.map((item) => (
                    <span
                      key={item}
                      className="px-3 py-1 rounded-full bg-[#FAF7F2] border border-slate-200 text-xs font-medium text-[#1B2A4A]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div className="text-sm">
                  <span className="text-slate-500">Receipt No: </span>
                  <strong className="text-[#1B2A4A]">{allocation.payment.receiptNumber}</strong>
                  <span className="text-slate-500 ml-3">Paid: </span>
                  <strong className="text-[#1B2A4A]">
                    ₹{allocation.payment.amountInr.toLocaleString('en-IN')}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => triggerFileDownload(`/api/payments/${allocation.payment.id}/receipt`)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B2A4A] hover:bg-[#131E36] text-white text-sm font-medium cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download Official Receipt (PDF)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const floors = Array.from(new Set(rooms.map((r) => r.floor))).sort((a, b) => a - b);
  const visibleRooms =
    selectedFloor === 'ALL' ? rooms : rooms.filter((r) => r.floor === Number(selectedFloor));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/student/dashboard' },
          { label: 'Hostel Allocation' },
        ]}
      />

      {/* Block Header & Helper Copy */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-6 mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C9A227]">
              <Building2 className="w-4 h-4" />
              Assigned Hostel Block
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1B2A4A] mt-1">
              {assignedBlock?.name || 'No Block Assigned'}
            </h1>
            <p className="text-sm text-slate-600 mt-1 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-[#C9A227] shrink-0" />
              Visit the rooms physically, compare, and choose the one you like.
            </p>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 bg-[#FAF7F2] px-4 py-3 rounded-xl border border-slate-200/80">
            <div className="flex items-center gap-2 text-xs font-medium text-[#1B2A4A]">
              <span className="w-4 h-4 rounded bg-[#2E9E5B] inline-block" />
              Available
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#1B2A4A]">
              <span className="w-4 h-4 rounded bg-[#D64545] inline-block" />
              Allocated / Full
            </div>
          </div>
        </div>

        {/* Active Lock Banner */}
        {activeLock && (
          <div className="mt-5 p-4 rounded-xl bg-[#F7F0D8] border border-[#C9A227] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-[#1B2A4A]">
              <Clock className="w-5 h-5 text-[#1B2A4A] shrink-0" />
              <span>
                You currently have <strong>Room {activeLock.room.roomNumber}</strong> reserved until{' '}
                <strong>
                  {new Date(activeLock.expiresAt).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </strong>
                .
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReleaseExistingLock}
                className="px-3 py-2 rounded-lg text-xs font-medium border border-[#1B2A4A]/30 text-[#1B2A4A] hover:bg-white/60 cursor-pointer"
              >
                Release Lock
              </button>
              <Link
                to="/student/payment"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#1B2A4A] text-white hover:bg-[#131E36]"
              >
                Proceed to Payment
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Floor Filter */}
      {floors.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-6" role="group" aria-label="Filter by floor">
          <button
            type="button"
            onClick={() => setSelectedFloor('ALL')}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              selectedFloor === 'ALL'
                ? 'bg-[#1B2A4A] text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            All Floors
          </button>
          {floors.map((fl) => (
            <button
              key={fl}
              type="button"
              onClick={() => setSelectedFloor(String(fl))}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                selectedFloor === String(fl)
                  ? 'bg-[#1B2A4A] text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {formatFloor(fl)}
            </button>
          ))}
        </div>
      )}

      {/* Visual Room Grid */}
      {visibleRooms.length === 0 ? (
        <EmptyState
          title="No rooms found in this block"
          description="Rooms will appear here once added by the Hostel Administrator."
          icon={BedDouble}
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {visibleRooms.map((room) => {
            const available = room.isAvailable;
            return (
              <button
                key={room.id}
                type="button"
                disabled={!available}
                onClick={() => available && setActiveRoom(room)}
                className={`rounded-2xl p-4 text-left transition-all border-2 flex flex-col justify-between min-h-[116px] ${
                  available
                    ? 'bg-[#2E9E5B]/10 border-[#2E9E5B] hover:bg-[#2E9E5B]/20 hover:shadow-md cursor-pointer'
                    : 'bg-[#D64545]/10 border-[#D64545]/70 opacity-85 cursor-not-allowed'
                }`}
                aria-label={`Room ${room.roomNumber}, ${formatFloor(room.floor)}, ${
                  available ? 'Available' : 'Allocated'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-lg font-bold text-[#1B2A4A]">{room.roomNumber}</span>
                  <span
                    className={`w-3 h-3 rounded-full ${
                      available ? 'bg-[#2E9E5B]' : 'bg-[#D64545]'
                    }`}
                  />
                </div>
                <div className="mt-3">
                  <span className="text-xs text-slate-600 block">{formatFloor(room.floor)}</span>
                  <span
                    className={`text-xs font-semibold mt-0.5 block ${
                      available ? 'text-[#2E9E5B]' : 'text-[#D64545]'
                    }`}
                  >
                    {available
                      ? `Available (${room.capacity - room.effectiveOccupancy}/${room.capacity})`
                      : room.lockedByMe
                      ? 'Locked by you'
                      : 'Allocated'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Room Detail Drawer / Modal */}
      {activeRoom && (
        <div
          className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#2E9E5B]">
                  Available Room
                </span>
                <h2 className="text-2xl font-bold text-[#1B2A4A] mt-0.5">
                  {assignedBlock?.name} — Room {activeRoom.roomNumber}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveRoom(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Close room details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 my-5 bg-[#FAF7F2] p-4 rounded-xl border border-slate-200/80 text-center">
              <div>
                <span className="text-[11px] uppercase text-slate-500 block">Floor</span>
                <strong className="text-sm text-[#1B2A4A]">{formatFloor(activeRoom.floor)}</strong>
              </div>
              <div>
                <span className="text-[11px] uppercase text-slate-500 block">Capacity</span>
                <strong className="text-sm text-[#1B2A4A]">{activeRoom.capacity} Beds</strong>
              </div>
              <div>
                <span className="text-[11px] uppercase text-slate-500 block">Occupancy</span>
                <strong className="text-sm text-[#1B2A4A]">
                  {activeRoom.effectiveOccupancy} / {activeRoom.capacity}
                </strong>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Room Amenities
              </h3>
              {activeRoom.amenities?.length ? (
                <div className="flex flex-wrap gap-2">
                  {activeRoom.amenities.map((item) => (
                    <span
                      key={item}
                      className="px-3 py-1 rounded-full bg-slate-100 text-xs font-medium text-[#1B2A4A]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">Standard hostel furnishings provided.</p>
              )}
            </div>

            <p className="text-xs text-slate-500 mt-4 leading-relaxed">
              Selecting this room reserves it exclusively for you for <strong>10 minutes</strong> while you complete the room fee payment.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setActiveRoom(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Keep Browsing
              </button>
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="flex-1 py-2.5 rounded-xl bg-[#1B2A4A] hover:bg-[#131E36] text-white text-sm font-medium cursor-pointer"
              >
                Select this room
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={`Reserve Room ${activeRoom?.roomNumber}?`}
        message={`We will lock Room ${activeRoom?.roomNumber} in ${assignedBlock?.name} for 10 minutes and take you to the payment screen.`}
        confirmLabel="Yes, Lock & Pay"
        loading={locking}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirmLock}
      />
    </div>
  );
}
