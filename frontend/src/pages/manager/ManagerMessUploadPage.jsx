import { useState } from 'react';
import { Download, Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import { api, triggerFileDownload } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import Breadcrumbs from '../../components/Breadcrumbs';

export default function ManagerMessUploadPage() {
  const toast = useToast();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);

  async function handlePreview(e) {
    e.preventDefault();
    if (!file) {
      toast.error('Please choose an Excel (.xlsx) or CSV (.csv) file first.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    setLoading(true);
    try {
      const res = await api.post('/api/manager/mess-bills/preview', formData);
      setPreview(res);
      if (res.errorCount > 0) {
        toast.info(`Preview ready: ${res.validCount} valid, ${res.errorCount} with errors.`);
      } else {
        toast.success(`All ${res.validCount} rows look good!`);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmImport() {
    if (!preview) return;
    const validRows = preview.rows
      .filter((r) => r.valid)
      .map((r) => ({
        studentId: r.studentId,
        month: r.month,
        amountInr: r.amountInr,
        dueDate: r.dueDate,
      }));

    if (validRows.length === 0) {
      toast.error('No valid rows available to import.');
      return;
    }

    setImporting(true);
    try {
      const res = await api.post('/api/manager/mess-bills/import', { rows: validRows });
      toast.success(res.message);
      setPreview(null);
      setFile(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Breadcrumbs
        items={[
          { label: 'Overview', to: '/manager/dashboard' },
          { label: 'Upload Mess Bills' },
        ]}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#1B2A4A]">Upload Monthly Mess Bills</h1>
          <p className="text-sm text-slate-600 mt-1">
            Required columns: <strong>Registration Number</strong>, <strong>Month</strong>,{' '}
            <strong>Amount</strong>, <strong>Due Date</strong>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => triggerFileDownload('/api/manager/mess-bills/template')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#1B2A4A]/25 bg-white hover:bg-[#FAF7F2] text-sm font-medium text-[#1B2A4A] cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#C9A227]" />
          Download Excel Template
        </button>
      </div>

      {/* Upload Box */}
      <form
        onSubmit={handlePreview}
        className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs mb-6"
      >
        <label className="block text-sm font-medium text-[#1B2A4A] mb-2">
          Choose Excel (.xlsx) or CSV (.csv) File
        </label>
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => {
              setFile(e.target.files?.[0] || null);
              setPreview(null);
            }}
            className="text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-medium file:bg-[#FAF7F2] file:text-[#1B2A4A] hover:file:bg-slate-200 cursor-pointer"
          />
          <button
            type="submit"
            disabled={loading || !file}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B2A4A] hover:bg-[#131E36] text-white text-sm font-medium disabled:opacity-50 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            {loading ? 'Checking File...' : 'Preview & Validate'}
          </button>
        </div>
      </form>

      {/* Preview Table */}
      {preview && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAF7F2]">
            <div className="text-sm">
              <span className="font-semibold text-[#1B2A4A]">
                {preview.totalRows} row(s) found:
              </span>{' '}
              <span className="text-[#2E9E5B] font-semibold">{preview.validCount} valid</span>,{' '}
              <span className="text-[#D64545] font-semibold">{preview.errorCount} with errors</span>
            </div>

            <button
              type="button"
              disabled={importing || preview.validCount === 0}
              onClick={handleConfirmImport}
              className="px-5 py-2.5 rounded-xl bg-[#2E9E5B] hover:bg-[#25834a] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {importing
                ? 'Importing...'
                : `Confirm & Import ${preview.validCount} Valid Bill(s)`}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Row</th>
                  <th className="py-3 px-4">Reg. Number</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Month</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Validation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {preview.rows.map((r) => (
                  <tr key={r.rowNumber} className={r.valid ? '' : 'bg-red-50/60'}>
                    <td className="py-3 px-4 text-slate-500">#{r.rowNumber}</td>
                    <td className="py-3 px-4 font-semibold">{r.registrationNumber || '—'}</td>
                    <td className="py-3 px-4">{r.studentName || '—'}</td>
                    <td className="py-3 px-4">{r.month || '—'}</td>
                    <td className="py-3 px-4">₹{r.amountInr}</td>
                    <td className="py-3 px-4">{r.dueDate}</td>
                    <td className="py-3 px-4">
                      {r.valid ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E9E5B]">
                          <CheckCircle2 className="w-4 h-4" /> Ready
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#D64545]">
                          <AlertCircle className="w-4 h-4 shrink-0" /> {r.errors.join('; ')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
