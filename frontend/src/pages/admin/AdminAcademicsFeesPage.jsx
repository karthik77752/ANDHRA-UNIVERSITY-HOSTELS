import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import Breadcrumbs from '../../components/Breadcrumbs';
import LoadingSkeleton from '../../components/LoadingSkeleton';

export default function AdminAcademicsFeesPage() {
  const toast = useToast();
  const [data, setData] = useState({ colleges: [], branches: [], degrees: [], feeSettings: [] });
  const [loading, setLoading] = useState(true);

  const [newCollege, setNewCollege] = useState('');
  const [newDegree, setNewDegree] = useState('');
  const [newBranch, setNewBranch] = useState({ name: '', code: '', isItcaTier: false });
  const [feeEdits, setFeeEdits] = useState({});

  async function load() {
    try {
      const res = await api.get('/api/admin/academics');
      setData(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addCollege(e) {
    e.preventDefault();
    if (!newCollege.trim()) return;
    try {
      await api.post('/api/admin/colleges', { name: newCollege.trim() });
      setNewCollege('');
      toast.success('College added.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function addDegree(e) {
    e.preventDefault();
    if (!newDegree.trim()) return;
    try {
      await api.post('/api/admin/degrees', { name: newDegree.trim() });
      setNewDegree('');
      toast.success('Degree added.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function addBranch(e) {
    e.preventDefault();
    if (!newBranch.name.trim()) return;
    try {
      await api.post('/api/admin/branches', newBranch);
      setNewBranch({ name: '', code: '', isItcaTier: false });
      toast.success('Branch added.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function toggleEntity(type, item) {
    try {
      await api.patch(`/api/admin/${type}/${item.id}`, { isActive: !item.isActive });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function saveFee(fee) {
    const val = Number(feeEdits[fee.id] ?? fee.amountInr);
    try {
      await api.patch(`/api/admin/fee-settings/${fee.id}`, { amountInr: val });
      toast.success(`${fee.label} updated to ₹${val.toLocaleString('en-IN')}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <LoadingSkeleton lines={8} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Admin Dashboard', to: '/admin/dashboard' },
          { label: 'Lists & Fee Amounts' },
        ]}
      />

      <div>
        <h1 className="text-2xl font-bold text-[#1B2A4A]">Manage Colleges, Branches, Degrees & Fees</h1>
        <p className="text-sm text-slate-600 mt-1">
          Changes here immediately update student registration dropdowns and server-side fee calculations.
        </p>
      </div>

      {/* Fee Settings */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
        <h2 className="text-lg font-semibold text-[#1B2A4A] mb-4">Hostel Room Fee Settings</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.feeSettings.map((fee) => (
            <div key={fee.id} className="p-4 rounded-xl bg-[#FAF7F2] border border-slate-200 flex items-center justify-between gap-4">
              <div>
                <div className="font-semibold text-sm text-[#1B2A4A]">{fee.label}</div>
                <div className="text-xs text-slate-500">{fee.key}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">₹</span>
                <input
                  type="number"
                  defaultValue={fee.amountInr}
                  onChange={(e) => setFeeEdits((prev) => ({ ...prev, [fee.id]: e.target.value }))}
                  className="w-28 px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white font-semibold"
                />
                <button
                  type="button"
                  onClick={() => saveFee(fee)}
                  className="px-3 py-1.5 rounded-lg bg-[#1B2A4A] text-white text-xs font-medium cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Branches */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <h2 className="text-lg font-semibold text-[#1B2A4A]">Branches</h2>
          <form onSubmit={addBranch} className="flex flex-wrap gap-2">
            <input
              type="text"
              placeholder="Branch name"
              value={newBranch.name}
              onChange={(e) => setNewBranch({ ...newBranch, name: e.target.value })}
              className="flex-1 min-w-[160px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="text"
              placeholder="Code"
              value={newBranch.code}
              onChange={(e) => setNewBranch({ ...newBranch, code: e.target.value })}
              className="w-24 px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <label className="flex items-center gap-1.5 text-xs px-2">
              <input
                type="checkbox"
                checked={newBranch.isItcaTier}
                onChange={(e) => setNewBranch({ ...newBranch, isItcaTier: e.target.checked })}
              />
              IT&CA Fee
            </label>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#1B2A4A] text-white text-sm font-medium cursor-pointer"
            >
              Add
            </button>
          </form>

          <ul className="divide-y divide-slate-100 max-h-72 overflow-y-auto text-sm">
            {data.branches.map((b) => (
              <li key={b.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <span className={!b.isActive ? 'line-through text-slate-400' : 'font-medium'}>
                    {b.name}
                  </span>
                  {b.isItcaTier && (
                    <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-[#C9A227]/20 text-[#1B2A4A] font-semibold">
                      IT&CA Tier
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => toggleEntity('branches', b)}
                  className="text-xs font-semibold text-[#1B2A4A] hover:underline cursor-pointer"
                >
                  {b.isActive ? 'Disable' : 'Enable'}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Colleges & Degrees */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
            <h2 className="text-lg font-semibold text-[#1B2A4A]">Colleges</h2>
            <form onSubmit={addCollege} className="flex gap-2">
              <input
                type="text"
                placeholder="Add college name"
                value={newCollege}
                onChange={(e) => setNewCollege(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#1B2A4A] text-white text-sm font-medium cursor-pointer"
              >
                Add
              </button>
            </form>
            <ul className="divide-y divide-slate-100 max-h-48 overflow-y-auto text-sm">
              {data.colleges.map((c) => (
                <li key={c.id} className="py-2 flex items-center justify-between gap-2">
                  <span className={!c.isActive ? 'line-through text-slate-400' : ''}>{c.name}</span>
                  <button
                    type="button"
                    onClick={() => toggleEntity('colleges', c)}
                    className="text-xs font-semibold text-[#1B2A4A] hover:underline cursor-pointer"
                  >
                    {c.isActive ? 'Disable' : 'Enable'}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
            <h2 className="text-lg font-semibold text-[#1B2A4A]">Degrees</h2>
            <form onSubmit={addDegree} className="flex gap-2">
              <input
                type="text"
                placeholder="Add degree (e.g. Ph.D)"
                value={newDegree}
                onChange={(e) => setNewDegree(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#1B2A4A] text-white text-sm font-medium cursor-pointer"
              >
                Add
              </button>
            </form>
            <ul className="divide-y divide-slate-100 text-sm">
              {data.degrees.map((d) => (
                <li key={d.id} className="py-2 flex items-center justify-between gap-2">
                  <span className={!d.isActive ? 'line-through text-slate-400' : ''}>{d.name}</span>
                  <button
                    type="button"
                    onClick={() => toggleEntity('degrees', d)}
                    className="text-xs font-semibold text-[#1B2A4A] hover:underline cursor-pointer"
                  >
                    {d.isActive ? 'Disable' : 'Enable'}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
