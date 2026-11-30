import { useEffect, useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import Breadcrumbs from '../../components/Breadcrumbs';
import LoadingSkeleton from '../../components/LoadingSkeleton';

export default function AdminBlockRulesPage() {
  const toast = useToast();
  const [rules, setRules] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [branches, setBranches] = useState([]);
  const [degrees, setDegrees] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newRule, setNewRule] = useState({
    priority: 1,
    gender: 'MALE',
    degreeId: '',
    branchId: '',
    yearOfStudy: '',
    targetBlockId: '',
  });

  async function load() {
    try {
      const [rulesRes, blocksRes, metaRes] = await Promise.all([
        api.get('/api/admin/block-rules'),
        api.get('/api/admin/blocks'),
        api.get('/api/public/metadata'),
      ]);
      setRules(rulesRes.rules || []);
      setBlocks(blocksRes.blocks || []);
      setBranches(metaRes.branches || []);
      setDegrees(metaRes.degrees || []);
      if (!newRule.targetBlockId && blocksRes.blocks?.length) {
        setNewRule((p) => ({ ...p, targetBlockId: blocksRes.blocks[0].id }));
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    try {
      await api.post('/api/admin/block-rules', {
        priority: Number(newRule.priority),
        gender: newRule.gender,
        degreeId: newRule.degreeId || null,
        branchId: newRule.branchId || null,
        yearOfStudy: newRule.yearOfStudy || null,
        targetBlockId: newRule.targetBlockId,
      });
      toast.success('Block rule added.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function toggleActive(rule) {
    try {
      await api.patch(`/api/admin/block-rules/${rule.id}`, { isActive: !rule.isActive });
      toast.success('Rule status updated.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function updatePriority(rule, delta) {
    try {
      const next = Math.max(1, rule.priority + delta);
      await api.patch(`/api/admin/block-rules/${rule.id}`, { priority: next });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function deleteRule(id) {
    try {
      await api.delete(`/api/admin/block-rules/${id}`);
      toast.info('Rule removed.');
      load();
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Admin Dashboard', to: '/admin/dashboard' },
          { label: 'Block Assignment Rules' },
        ]}
      />

      <div>
        <h1 className="text-2xl font-bold text-[#1B2A4A]">Block Assignment Rules</h1>
        <p className="text-sm text-slate-600 mt-1">
          Rules are evaluated in ascending order of priority (lowest number first). First match wins.
        </p>
      </div>

      {/* Add Rule Form */}
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Priority</label>
          <input
            type="number"
            min={1}
            value={newRule.priority}
            onChange={(e) => setNewRule({ ...newRule, priority: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Gender</label>
          <select
            value={newRule.gender}
            onChange={(e) => setNewRule({ ...newRule, gender: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="MALE">MALE</option>
            <option value="FEMALE">FEMALE</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Degree (optional)</label>
          <select
            value={newRule.degreeId}
            onChange={(e) => setNewRule({ ...newRule, degreeId: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">Any Degree</option>
            {degrees.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Branch (optional)</label>
          <select
            value={newRule.branchId}
            onChange={(e) => setNewRule({ ...newRule, branchId: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">Any Branch</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Year (optional)</label>
          <select
            value={newRule.yearOfStudy}
            onChange={(e) => setNewRule({ ...newRule, yearOfStudy: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">Any Year</option>
            {['1', '2', '3', '4', 'PG-1', 'PG-2'].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="block text-xs font-medium mb-1">Target Block</label>
            <select
              value={newRule.targetBlockId}
              onChange={(e) => setNewRule({ ...newRule, targetBlockId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {blocks.map((bl) => (
                <option key={bl.id} value={bl.id}>
                  {bl.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="self-end px-3.5 py-2 rounded-xl bg-[#1B2A4A] text-white text-sm font-medium cursor-pointer"
            title="Add rule"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </form>

      {/* Rules Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#FAF7F2] text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-3.5 px-4">Priority</th>
              <th className="py-3.5 px-4">Gender</th>
              <th className="py-3.5 px-4">Degree</th>
              <th className="py-3.5 px-4">Branch</th>
              <th className="py-3.5 px-4">Year</th>
              <th className="py-3.5 px-4">Target Block</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rules.map((r) => (
              <tr key={r.id} className={!r.isActive ? 'opacity-50' : ''}>
                <td className="py-3 px-4 font-semibold">
                  <div className="inline-flex items-center gap-1.5">
                    <span>#{r.priority}</span>
                    <button
                      type="button"
                      onClick={() => updatePriority(r, -1)}
                      className="px-1.5 py-0.5 text-xs border rounded hover:bg-slate-100 cursor-pointer"
                    >
                      -
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePriority(r, 1)}
                      className="px-1.5 py-0.5 text-xs border rounded hover:bg-slate-100 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </td>
                <td className="py-3 px-4">{r.gender}</td>
                <td className="py-3 px-4">{r.degree?.name || 'Any'}</td>
                <td className="py-3 px-4">{r.branch?.name || 'Any'}</td>
                <td className="py-3 px-4">{r.yearOfStudy || 'Any'}</td>
                <td className="py-3 px-4 font-semibold text-[#1B2A4A]">
                  {r.targetBlock.name}
                </td>
                <td className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleActive(r)}
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold cursor-pointer ${
                      r.isActive
                        ? 'bg-[#2E9E5B]/15 text-[#2E9E5B]'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {r.isActive ? 'Active' : 'Paused'}
                  </button>
                </td>
                <td className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => deleteRule(r.id)}
                    className="text-[#D64545] hover:opacity-80 p-1 cursor-pointer"
                    aria-label="Delete rule"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
