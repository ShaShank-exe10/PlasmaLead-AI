import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUp,
  ArrowDown,
  Robot,
  CheckCircle,
  MagnifyingGlass,
  Warning,
  ShieldSlash,
  UploadSimple,
} from '@phosphor-icons/react';
import { SALES_REPS } from '../data/sampleData';
import AICopilotDrawer from './AICopilotDrawer';
import CsvImportModal from './CsvImportModal';

const RISK_COLORS = {
  Low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  High: 'bg-orange-50 text-orange-700 border-orange-200',
  Critical: 'bg-red-50 text-red-700 border-red-200',
};

const STATUS_COLORS = {
  'Hot Lead': 'bg-red-100 text-red-700',
  Qualified: 'bg-emerald-100 text-emerald-700',
  'In Review': 'bg-amber-100 text-amber-700',
  Pending: 'bg-slate-100 text-slate-500',
  Accepted: 'bg-blue-100 text-blue-700',
};

const ScoreBadge = ({ score }) => {
  const color =
    score >= 80
      ? 'bg-emerald-500'
      : score >= 65
      ? 'bg-sky-500'
      : score >= 50
      ? 'bg-amber-500'
      : 'bg-red-400';
  return (
    <motion.div
      whileHover={{ scale: 1.1 }}
      className={`${color} text-white text-xs font-bold w-9 h-9 rounded-full flex items-center justify-center cursor-default`}
    >
      {score}
    </motion.div>
  );
};

export default function LeadQueueTable({
  leads,
  reps = SALES_REPS,
  onApproveLead,
  onRefresh,
}) {
  const [sortKey, setSortKey] = useState('aiScore');
  const [sortDir, setSortDir] = useState('desc');
  const [search, setSearch] = useState('');
  const [stalledOnly, setStalledOnly] = useState(false);
  const [riskFilter, setRiskFilter] = useState('All');
  const [copilotLead, setCopilotLead] = useState(null);
  const [importOpen, setImportOpen] = useState(false);

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const filtered = leads
    .filter(
      (l) =>
        (!stalledOnly || Boolean(l.stalledReason)) &&
        (riskFilter === 'All' || (l.opportunityRiskLevel || 'Medium') === riskFilter) &&
        (l.orgName.toLowerCase().includes(search.toLowerCase()) ||
          l.territory.toLowerCase().includes(search.toLowerCase()) ||
          l.therapeuticArea.toLowerCase().includes(search.toLowerCase()) ||
          (l.leadSource || '').toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      const dir = sortDir === 'asc' ? 1 : -1;
      return typeof aVal === 'number'
        ? (aVal - bVal) * dir
        : String(aVal).localeCompare(String(bVal)) * dir;
    });

  const SortIcon = ({ col }) =>
    sortKey === col ? (
      sortDir === 'asc' ? (
        <ArrowUp size={12} />
      ) : (
        <ArrowDown size={12} />
      )
    ) : (
      <span className="opacity-20">
        <ArrowDown size={12} />
      </span>
    );

  const Th = ({ col, children }) => (
    <th
      className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide cursor-pointer select-none hover:text-slate-800 transition-colors"
      onClick={() => toggleSort(col)}
    >
      <span className="flex items-center gap-1">
        {children} <SortIcon col={col} />
      </span>
    </th>
  );

  return (
    <div>
      <AICopilotDrawer
        lead={copilotLead}
        reps={reps}
        onClose={() => setCopilotLead(null)}
        onInteractionRecorded={onRefresh}
      />
      <CsvImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={onRefresh}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <MagnifyingGlass
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search leads or source..."
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-400 bg-white"
            />
          </div>
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            aria-label="Filter by opportunity risk"
            className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-400"
          >
            <option value="All">All Risk Levels</option>
            <option value="Low">Low Risk</option>
            <option value="Medium">Medium Risk</option>
            <option value="High">High Risk</option>
            <option value="Critical">Critical Risk</option>
          </select>
          <button
            type="button"
            onClick={() => setStalledOnly((s) => !s)}
            className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors ${
              stalledOnly
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {stalledOnly ? 'Showing Stalled / Overdue' : 'Filter Stalled / Overdue'}
          </button>
          <span className="text-sm text-slate-500">
            {filtered.length} lead{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setImportOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0F2942] hover:bg-[#1a3a5c] text-white text-xs font-semibold rounded-lg transition-colors shadow-sm"
        >
          <UploadSimple size={14} weight="bold" />
          Import Leads
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px]">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <Th col="orgName">Organization</Th>
                <Th col="therapeuticArea">Product & Follow-Up</Th>
                <Th col="territory">Territory</Th>
                <Th col="aiScore">AI Score</Th>
                <Th col="conversionLikelihood">Conversion (Est.)</Th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Assigned Rep
                </th>
                <Th col="status">Status & Compliance</Th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              <AnimatePresence>
                {filtered.map((lead) => {
                  const rep = reps.find((r) => r.id === lead.assignedRepId);
                  return (
                    <motion.tr
                      key={lead.id}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 16 }}
                      layout
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-sm text-slate-800">{lead.orgName}</p>
                        <p className="text-xs text-slate-400">
                          {lead.orgType} · {lead.email}
                        </p>
                        <span className="inline-block text-[10px] font-medium text-sky-700 bg-sky-50 border border-sky-100 px-1.5 py-0.5 rounded mt-1">
                          {lead.leadSource || 'Website Enquiry'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs font-medium text-slate-700">
                          {lead.productInterest || lead.therapeuticArea}
                        </span>
                        <p className="text-xs text-slate-400">
                          {lead.followUpDate ? `Follow-up: ${lead.followUpDate}` : lead.intent}
                        </p>
                        {lead.stalledReason && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-red-700 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded mt-1">
                            <Warning size={10} weight="fill" />
                            {lead.stalledReason}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{lead.territory}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <ScoreBadge score={lead.aiScore} />
                          <span className="text-[10px] text-slate-400 max-w-[140px] leading-tight line-clamp-2">
                            {lead.aiReason}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div
                          className="flex flex-col gap-1"
                          title={lead.methodologyLabel || 'Bounded Heuristic Estimate (Non-Statistical)'}
                        >
                          <span className="text-sm font-bold text-[#0F2942]">
                            {lead.conversionLikelihood ?? 50}%
                          </span>
                          <span
                            className={`inline-block w-fit text-[10px] font-semibold px-2 py-0.5 rounded border ${
                              RISK_COLORS[lead.opportunityRiskLevel] || RISK_COLORS.Medium
                            }`}
                          >
                            {lead.opportunityRiskLevel || 'Medium'} Risk
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {rep && (
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-[#0F2942] text-white text-xs font-bold flex items-center justify-center">
                              {rep.avatar}
                            </div>
                            <div>
                              <span className="text-xs text-slate-700 block">{rep.name}</span>
                              <span className="text-[10px] text-slate-400">
                                {lead.approvalStatus}
                              </span>
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 space-y-1">
                        <span
                          className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded ${
                            STATUS_COLORS[lead.status] || 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {lead.status}
                        </span>
                        {!lead.consent && (
                          <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-red-700 bg-red-50 px-2 py-0.5 rounded">
                            <ShieldSlash size={10} />
                            No Consent
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {lead.approvalStatus !== 'Approved' && (
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => onApproveLead?.(lead)}
                              className="flex items-center gap-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs rounded-lg font-medium transition"
                            >
                              <CheckCircle size={12} />
                              Approve
                            </motion.button>
                          )}
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setCopilotLead(lead)}
                            className="flex items-center gap-1 px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs rounded-lg font-medium transition"
                          >
                            <Robot size={12} />
                            Copilot
                          </motion.button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="text-center py-16 text-slate-400 text-sm">
            No leads match your filter.
          </div>
        )}
      </div>
    </div>
  );
}
