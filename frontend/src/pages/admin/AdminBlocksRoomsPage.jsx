import { useEffect, useState } from 'react';
import { Building2, Upload } from 'lucide-react';
import { api } from '../../lib/api';
import { formatFloor } from '../../lib/formatFloor';
import { useToast } from '../../context/ToastContext';
import Breadcrumbs from '../../components/Breadcrumbs';
import LoadingSkeleton from '../../components/LoadingSkeleton';

export default function AdminBlocksRoomsPage() {
  const toast = useToast();
  const [blocks, setBlocks] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [selectedBlockId, setSelectedBlockId] = useState('');
  const [loading, setLoading] = useState(true);

  const [editingBlock, setEditingBlock] = useState({});
  const [newRoom, setNewRoom] = useState({
    blockId: '',
    roomNumber: '',
    floor: 1,
    capacity: 2,
    amenities: 'Ceiling Fan, Study Table, Cupboard',
  });
  const [csvFile, setCsvFile] = useState(null);

  async function loadAll() {
    try {
      const [bRes, rRes] = await Promise.all([
        api.get('/api/admin/blocks'),
        api.get(`/api/admin/rooms${selectedBlockId ? `?blockId=${selectedBlockId}` : ''}`),
      ]);
      setBlocks(bRes.blocks || []);
      setRooms(rRes.rooms || []);
      if (!newRoom.blockId && bRes.blocks?.length) {
        setNewRoom((prev) => ({ ...prev, blockId: bRes.blocks[0].id }));
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, [selectedBlockId]);

  async function handleRenameBlock(blockId) {
    const nextName = editingBlock[blockId];
    if (!nextName || !nextName.trim()) return;
    try {
      await api.patch(`/api/admin/blocks/${blockId}`, { name: nextName.trim() });
      toast.success('Block name updated.');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleAddRoom(e) {
    e.preventDefault();
    try {
      const amenitiesArr = newRoom.amenities
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await api.post('/api/admin/rooms', {
        blockId: newRoom.blockId,
        roomNumber: newRoom.roomNumber,
        floor: Number(newRoom.floor),
        capacity: Number(newRoom.capacity),
        amenities: amenitiesArr,
      });
      toast.success(`Room ${newRoom.roomNumber} added.`);
      setNewRoom((prev) => ({ ...prev, roomNumber: '' }));
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleCsvImport(e) {
    e.preventDefault();
    if (!csvFile) {
      toast.error('Please select a CSV or Excel file.');
      return;
    }
    const fd = new FormData();
    fd.append('file', csvFile);
    try {
      const res = await api.post('/api/admin/rooms/import', fd);
      toast.success(res.message);
      setCsvFile(null);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <LoadingSkeleton lines={6} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Admin Dashboard', to: '/admin/dashboard' },
          { label: 'Blocks & Rooms' },
        ]}
      />

      <div>
        <h1 className="text-2xl font-bold text-[#1B2A4A]">Manage Blocks & Rooms</h1>
        <p className="text-sm text-slate-600 mt-1">
          Rename placeholder block names anytime, add individual rooms, or bulk import via CSV.
        </p>
      </div>

      {/* Blocks Rename Grid */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
        <h2 className="text-lg font-semibold text-[#1B2A4A] mb-4 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-[#C9A227]" />
          Hostel Blocks (Click Save to Rename)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {blocks.map((b) => (
            <div key={b.id} className="p-4 rounded-xl bg-[#FAF7F2] border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-[#1B2A4A]">{b.code}</span>
                <span>
                  {b.genderAllowed} • {b._count?.rooms ?? 0} rooms
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  defaultValue={b.name}
                  onChange={(e) =>
                    setEditingBlock((prev) => ({ ...prev, [b.id]: e.target.value }))
                  }
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
                  aria-label={`Block name for ${b.code}`}
                />
                <button
                  type="button"
                  onClick={() => handleRenameBlock(b.id)}
                  className="px-3 py-1.5 rounded-lg bg-[#1B2A4A] text-white text-xs font-medium cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Room + Bulk CSV Import */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleAddRoom}
          className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4"
        >
          <h2 className="text-lg font-semibold text-[#1B2A4A]">Add Single Room</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Block</label>
              <select
                value={newRoom.blockId}
                onChange={(e) => setNewRoom({ ...newRoom, blockId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {blocks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Room Number</label>
              <input
                type="text"
                required
                value={newRoom.roomNumber}
                onChange={(e) => setNewRoom({ ...newRoom, roomNumber: e.target.value })}
                placeholder="e.g. 204"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Floor</label>
              <input
                type="number"
                required
                min={0}
                value={newRoom.floor}
                onChange={(e) => setNewRoom({ ...newRoom, floor: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Capacity (Beds)</label>
              <input
                type="number"
                required
                min={1}
                value={newRoom.capacity}
                onChange={(e) => setNewRoom({ ...newRoom, capacity: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Amenities (comma-separated)</label>
            <input
              type="text"
              value={newRoom.amenities}
              onChange={(e) => setNewRoom({ ...newRoom, amenities: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#1B2A4A] text-white text-sm font-medium cursor-pointer"
          >
            Add Room
          </button>
        </form>

        <form
          onSubmit={handleCsvImport}
          className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4"
        >
          <h2 className="text-lg font-semibold text-[#1B2A4A] flex items-center gap-2">
            <Upload className="w-5 h-5 text-[#C9A227]" />
            Bulk Import Rooms (CSV / Excel)
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Upload a file with header columns: <code>Block Code</code>, <code>Room Number</code>,{' '}
            <code>Floor</code>, <code>Capacity</code>, <code>Amenities</code> (semicolon or comma separated).
          </p>
          <input
            type="file"
            accept=".csv,.xlsx"
            onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
            className="block text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-[#FAF7F2] file:text-[#1B2A4A] file:font-medium cursor-pointer"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#C9A227] text-[#1B2A4A] text-sm font-semibold cursor-pointer"
          >
            Upload & Import Rooms
          </button>
        </form>
      </div>

      {/* Rooms Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-[#FAF7F2]">
          <span className="font-semibold text-sm text-[#1B2A4A]">Rooms List ({rooms.length})</span>
          <select
            value={selectedBlockId}
            onChange={(e) => setSelectedBlockId(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-300 text-sm bg-white"
            aria-label="Filter rooms by block"
          >
            <option value="">All Blocks</option>
            {blocks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div className="overflow-x-auto max-h-[420px]">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200 sticky top-0">
              <tr>
                <th className="py-3 px-4">Block</th>
                <th className="py-3 px-4">Room</th>
                <th className="py-3 px-4">Floor</th>
                <th className="py-3 px-4">Capacity</th>
                <th className="py-3 px-4">Occupied</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rooms.map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 px-4 font-medium">{r.block.name}</td>
                  <td className="py-2.5 px-4 font-semibold">{r.roomNumber}</td>
                  <td className="py-2.5 px-4">{formatFloor(r.floor)}</td>
                  <td className="py-2.5 px-4">{r.capacity}</td>
                  <td className="py-2.5 px-4">{r.currentOccupancy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
