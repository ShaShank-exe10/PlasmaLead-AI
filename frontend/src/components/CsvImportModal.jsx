import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  UploadSimple,
  DownloadSimple,
  CheckCircle,
  Warning,
  FileCsv,
} from '@phosphor-icons/react';
import { api } from '../api/client';

const LEAD_SOURCES = [
  'CSV Import',
  'Conference & Exhibition',
  'Marketing Campaign',
  'Distributor Referral',
  'Manual Executive Entry',
];

export default function CsvImportModal({ open, onClose, onImported }) {
  const [filename, setFilename] = useState('');
  const [csvContent, setCsvContent] = useState('');
  const [defaultSource, setDefaultSource] = useState('CSV Import');
  const [allowDuplicates, setAllowDuplicates] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);

  const reset = () => {
    setFilename('');
    setCsvContent('');
    setPreview(null);
    setResult(null);
    setError('');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setError('');
    setPreview(null);
    setResult(null);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please select a valid .csv file.');
      return;
    }
    if (file.size > 500_000) {
      setError('CSV file exceeds 500 KB limit.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const content = String(ev.target?.result || '');
      setFilename(file.name);
      setCsvContent(content);
      await runPreview(file.name, content, defaultSource, allowDuplicates);
    };
    reader.readAsText(file);
  };

  const runPreview = async (name, content, source, allowDup) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.importLeadsCsv({
        filename: name || 'leads_import.csv',
        csvContent: content,
        defaultLeadSource: source,
        previewOnly: true,
        allowDuplicates: allowDup,
      });
      setPreview(res);
    } catch (err) {
      setError(err.message || 'Failed to validate CSV file.');
      setPreview(null);
    } finally {
      setLoading(false);
    }
  };

  const handleCommitImport = async () => {
    if (!csvContent) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.importLeadsCsv({
        filename: filename || 'leads_import.csv',
        csvContent,
        defaultLeadSource: defaultSource,
        previewOnly: false,
        allowDuplicates,
      });
      setResult(res);
      setPreview(null);
      if (onImported) await onImported();
    } catch (err) {
      setError(err.message || 'Bulk import failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-40"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden pointer-events-auto">
              {/* Header */}
              <div className="bg-[#0F2942] px-6 py-4 flex items-center justify-between text-white shrink-0">
                <div className="flex items-center gap-2.5">
                  <FileCsv size={20} weight="duotone" className="text-sky-400" />
                  <div>
                    <h3 className="text-sm font-bold">Multichannel CSV Lead Import</h3>
                    <p className="text-[11px] text-slate-300">
                      Deterministic scoring &amp; rep matching (zero AI quota consumed)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                  <div>
                    <p className="font-semibold text-slate-700">1. Download Sample Template</p>
                    <p className="text-slate-500">
                      Required: orgName, orgType, therapeuticArea, orderPotential, intent, territory, email
                    </p>
                  </div>
                  <a
                    href={api.getCsvTemplateUrl()}
                    download="pharmalead_import_template.csv"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-[#0F2942] font-semibold rounded-lg"
                  >
                    <DownloadSimple size={14} />
                    Sample CSV
                  </a>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Default Lead Source
                    </label>
                    <select
                      value={defaultSource}
                      onChange={(e) => setDefaultSource(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-700"
                    >
                      {LEAD_SOURCES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-slate-600">
                      <input
                        type="checkbox"
                        checked={allowDuplicates}
                        onChange={(e) => setAllowDuplicates(e.target.checked)}
                        className="accent-sky-600"
                      />
                      Allow duplicate organization names
                    </label>
                  </div>
                </div>

                <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-sky-400 rounded-xl p-5 cursor-pointer bg-slate-50/60 transition-colors">
                  <UploadSimple size={24} className="text-sky-600 mb-1.5" />
                  <span className="font-semibold text-slate-700">
                    {filename ? `Selected: ${filename}` : 'Choose a .csv file to validate & preview'}
                  </span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                {error && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700">
                    <Warning size={16} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {loading && (
                  <p className="text-slate-500 text-center py-2">Validating &amp; scoring rows...</p>
                )}

                {preview && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-4 gap-2 text-center">
                      <div className="bg-slate-50 border border-slate-100 rounded-lg p-2">
                        <p className="text-slate-400">Total</p>
                        <p className="text-sm font-bold text-[#0F2942]">{preview.totalRows}</p>
                      </div>
                      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2">
                        <p className="text-emerald-700">Ready</p>
                        <p className="text-sm font-bold text-emerald-700">{preview.validCount}</p>
                      </div>
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-2">
                        <p className="text-amber-700">Duplicates</p>
                        <p className="text-sm font-bold text-amber-700">{preview.skippedDuplicates}</p>
                      </div>
                      <div className="bg-red-50 border border-red-200 rounded-lg p-2">
                        <p className="text-red-700">Errors</p>
                        <p className="text-sm font-bold text-red-700">{preview.errorCount}</p>
                      </div>
                    </div>

                    {preview.errors.length > 0 && (
                      <div className="bg-red-50 border border-red-200 rounded-xl p-3 space-y-1 max-h-28 overflow-y-auto">
                        <p className="font-bold text-red-800">Row Validation Errors:</p>
                        {preview.errors.map((err, i) => (
                          <p key={i} className="text-red-700">
                            Row {err.row} ({err.orgName || 'Unnamed'}): {err.error}
                          </p>
                        ))}
                      </div>
                    )}

                    {preview.duplicates.length > 0 && (
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-1 max-h-24 overflow-y-auto">
                        <p className="font-bold text-amber-800">Skipped Duplicates:</p>
                        {preview.duplicates.map((d, i) => (
                          <p key={i} className="text-amber-700">
                            Row {d.row}: {d.orgName} — {d.reason}
                          </p>
                        ))}
                      </div>
                    )}

                    {preview.previewRows.length > 0 && (
                      <div className="border border-slate-100 rounded-xl overflow-hidden max-h-40 overflow-y-auto">
                        <table className="w-full text-left">
                          <thead className="bg-slate-50 border-b border-slate-100 text-[11px] text-slate-500">
                            <tr>
                              <th className="px-3 py-2">Organization</th>
                              <th className="px-3 py-2">Territory</th>
                              <th className="px-3 py-2">Score</th>
                              <th className="px-3 py-2">Assigned Rep</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {preview.previewRows.map((r, i) => (
                              <tr key={i}>
                                <td className="px-3 py-1.5 font-medium text-slate-800">{r.orgName}</td>
                                <td className="px-3 py-1.5 text-slate-600">{r.territory}</td>
                                <td className="px-3 py-1.5 font-bold text-emerald-700">{r.aiScore}</td>
                                <td className="px-3 py-1.5 text-slate-600">{r.assignedRepName}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {result && (
                  <div className="flex items-start gap-2.5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
                    <CheckCircle size={18} weight="fill" className="shrink-0 mt-0.5 text-emerald-600" />
                    <div>
                      <p className="font-bold">
                        Import Complete — {result.importedCount} lead(s) added to SQLite
                      </p>
                      <p className="text-emerald-700 mt-0.5">
                        Skipped duplicates: {result.skippedDuplicates} · Row errors: {result.errorCount}. All imported leads are queued with Pending Approval.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
                >
                  Close
                </button>
                {preview && preview.validCount > 0 && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleCommitImport}
                    className="px-4 py-2 bg-[#0F2942] hover:bg-[#1a3a5c] text-white text-xs font-semibold rounded-lg disabled:opacity-60"
                  >
                    Import {preview.validCount} Valid Lead{preview.validCount !== 1 ? 's' : ''}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
