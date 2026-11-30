import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { api } from '../../lib/api';
import { formatFloor } from '../../lib/formatFloor';
import { useToast } from '../../context/ToastContext';
import Breadcrumbs from '../../components/Breadcrumbs';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';

export default function ManagerRoomsPage() {
  const toast = useToast();
  const [rooms, setRooms] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoom, setSelectedRoom] = useState(null);

  const [filters, setFilters] = useState({
    blockId: '',
    floor: '',
    branchId: '',
    yearOfStudy: '',
    search: '',
  });

  useEffect(() => {
    Promise.all([
      api.get('/api/manager/dashboard'),
      api.get('/api/public/metadata'),
    ])
      .then(([dash, meta]) => {
        setBlocks(dash.blocks || []);
        setBranches(meta.branches || []);
      })
      .catch((err) => toast.error(err.message));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    setLoading(true);
    api
      .get(`/api/manager/rooms?${params.toString()}`)
      .then((res) => setRooms(res.rooms || []))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [filters]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs
        items={[
          { label: 'Overview', to: '/manager/dashboard' },
          { label: 'Allocated Rooms' },
        ]}
      />

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#1B2A4A]">Rooms & Occupancy</h1>
        <p className="text-sm text-slate-600 mt-1">
          Filter by block, floor, branch, or year. Click any room row for full occupant details.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search room, student, reg no..."
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
            aria-label="Search rooms or students"
          />
        </div>

        <select
          value={filters.blockId}
          onChange={(e) => setFilters((f) => ({ ...f, blockId: e.target.value }))}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          aria-label="Filter by block"
        >
          <option value="">All Blocks</option>
          {blocks.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>

        <select
          value={filters.floor}
          onChange={(e) => setFilters((f) => ({ ...f, floor: e.target.value }))}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          aria-label="Filter by floor"
        >
          <option value="">All Floors</option>
          {[0, 1, 2, 3, 4].map((fl) => (
            <option key={fl} value={fl}>
              {formatFloor(fl)}
            </option>
          ))}
        </select>

        <select
          value={filters.branchId}
          onChange={(e) => setFilters((f) => ({ ...f, branchId: e.target.value }))}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          aria-label="Filter by branch"
        >
          <option value="">All Branches</option>
          {branches.map((br) => (
            <option key={br.id} value={br.id}>
              {br.name}
            </option>
          ))}
        </select>

        <select
          value={filters.yearOfStudy}
          onChange={(e) => setFilters((f) => ({ ...f, yearOfStudy: e.target.value }))}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          aria-label="Filter by year"
        >
          <option value="">All Years</option>
          {['1', '2', '3', '4', 'PG-1', 'PG-2'].map((y) => (
            <option key={y} value={y}>
              Year {y}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSkeleton lines={6} />
      ) : rooms.length === 0 ? (
        <EmptyState title="No rooms match your filters" description="Try clearing one or more filters." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF7F2] text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Block</th>
                <th className="py-3.5 px-4">Room</th>
                <th className="py-3.5 px-4">Floor</th>
                <th className="py-3.5 px-4">Occupancy</th>
                <th className="py-3.5 px-4">Occupants</th>
                <th className="py-3.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rooms.map((room) => {
                const full = room.currentOccupancy >= room.capacity;
                return (
                  <tr
                    key={room.id}
                    onClick={() => setSelectedRoom(room)}
                    className="hover:bg-[#FAF7F2]/60 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 font-medium text-[#1B2A4A]">{room.block.name}</td>
                    <td className="py-3.5 px-4 font-semibold">{room.roomNumber}</td>
                    <td className="py-3.5 px-4">{formatFloor(room.floor)}</td>
                    <td className="py-3.5 px-4">
                      {room.currentOccupancy} / {room.capacity}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {room.allocations.length
                        ? room.allocations
                            .map((a) => `${a.student.fullName} (${a.student.registrationNumber})`)
                            .join(', ')
                        : '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          full
                            ? 'bg-[#D64545]/15 text-[#D64545]'
                            : 'bg-[#2E9E5B]/15 text-[#2E9E5B]'
                        }`}
                      >
                        {full ? 'Full' : 'Available'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Room Detail Modal */}
      {selectedRoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3 mb-4">
              <div>
                <h2 className="text-xl font-bold text-[#1B2A4A]">
                  {selectedRoom.block.name} — Room {selectedRoom.roomNumber}
                </h2>
                <p className="text-xs text-slate-500">
                  {formatFloor(selectedRoom.floor)} • Occupancy {selectedRoom.currentOccupancy} /{' '}
                  {selectedRoom.capacity}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRoom(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Current Occupants
            </h3>
            {selectedRoom.allocations.length === 0 ? (
              <p className="text-sm text-slate-600 mb-4">No students allocated to this room yet.</p>
            ) : (
              <div className="space-y-3 mb-4">
                {selectedRoom.allocations.map((alloc) => (
                  <div
                    key={alloc.id}
                    className="p-3.5 rounded-xl bg-[#FAF7F2] border border-slate-200 text-sm"
                  >
                    <div className="font-semibold text-[#1B2A4A]">
                      {alloc.student.fullName} ({alloc.student.registrationNumber})
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      {alloc.student.degree?.name} • {alloc.student.branch?.name} • Year{' '}
                      {alloc.student.yearOfStudy}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Mobile: {alloc.student.mobileNumber} • Receipt: {alloc.payment?.receiptNumber}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
