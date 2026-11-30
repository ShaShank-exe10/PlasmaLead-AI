import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUp, ArrowDown, Robot, CheckCircle, MagnifyingGlass
} from '@phosphor-icons/react';
import { SALES_REPS } from '../data/sampleData';
import AICopilotDrawer from './AICopilotDrawer';

const STATUS_COLORS = {
  'Hot Lead':  'bg-red-100 text-red-700',
  'Qualified': 'bg-emerald-100 text-emerald-700',
  'In Review': 'bg-amber-100 text-amber-700',
  'Pending':   'bg-slate-100 text-slate-500',
  'Accepted':  'bg-blue-100 text-blue-700',
};

const ScoreBadge = ({ score }) => {
  const color = score >= 80 ? 'bg-emerald-500' : score >= 65 ? 'bg-sky-500' : score >= 50 ? 'bg-amber-500' : 'bg-red-400';
  return (
    <motion.div
      whileHover={{ scale: 1.1 }}
      className={`${color} text-white text-xs font-bold w-9 h-9 rounded-full flex items-center justify-center cursor-default`}
    >
      {score}
    </motion.div>
  );
};

const rowVariants = {
  hidden:  { opacity: 0, x: -12 },
  visible: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 80, damping: 18 } },
  exit:    { opacity: 0, x: 16, transition: { duration: 0.2 } },
};

const tableVariants = {
  visible: { transition: { staggerChildren: 0.06 } },
};

export default function LeadQueueTable({ leads, onUpdateLead }) {
  const [sortKey, setSortKey] = useState('aiScore');
  const [sortDir, setSortDir] = useState('desc');
  const [search, setSearch] = useState('');
  const [copilotLead, setCopilotLead] = useState(null);

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
  };

  const filtered = leads
    .filter(l =>
      l.orgName.toLowerCase().includes(search.toLowerCase()) ||
      l.territory.toLowerCase().includes(search.toLowerCase()) ||
      l.therapeuticArea.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      const aVal = a[sortKey]; const bVal = b[sortKey];
      const dir = sortDir === 'asc' ? 1 : -1;
      return typeof aVal === 'number' ? (aVal - bVal) * dir : String(aVal).localeCompare(String(bVal)) * dir;
    });

  const SortIcon = ({ col }) => sortKey === col
    ? (sortDir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)
    : <span className="opacity-20"><ArrowDown size={12} /></span>;

  const Th = ({ col, children }) => (
    <th
      className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide cursor-pointer select-none hover:text-slate-800 transition-colors"
      onClick={() => toggleSort(col)}
    >
      <span className="flex items-center gap-1">{children} <SortIcon col={col} /></span>
    </th>
  );

  return (
    <div>
      <AICopilotDrawer lead={copilotLead} onClose={() => setCopilotLead(null)} />

      {/* Search bar */}
      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-xs">
          <MagnifyingGlass size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search leads..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-400 bg-white" />
        </div>
        <span className="text-sm text-slate-500">{filtered.length} lead{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <Th col="orgName">Organization</Th>
                <Th col="orgType">Type</Th>
                <Th col="therapeuticArea">Product Interest</Th>
                <Th col="territory">Territory</Th>
                <Th col="aiScore">AI Score</Th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Assigned Rep</th>
                <Th col="status">Status</Th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <motion.tbody
              className="divide-y divide-slate-50"
              variants={tableVariants}
              initial="hidden"
              animate="visible"
            >
              <AnimatePresence>
                {filtered.map(lead => {
                  const rep = SALES_REPS.find(r => r.id === lead.assignedRepId);
                  return (
                    <motion.tr
                      key={lead.id}
                      variants={rowVariants}
                      exit="exit"
                      layout
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-sm text-slate-800">{lead.orgName}</p>
                        <p className="text-xs text-slate-400">{lead.email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{lead.orgType}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs font-medium text-slate-700">{lead.productInterest || lead.therapeuticArea}</span>
                        <p className="text-xs text-slate-400">{lead.intent}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{lead.territory}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <ScoreBadge score={lead.aiScore} />
                          <span className="text-[10px] text-slate-400 max-w-[120px] leading-tight line-clamp-2">{lead.aiReason}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {rep && (
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-[#0F2942] text-white text-xs font-bold flex items-center justify-center">
                              {rep.avatar}
                            </div>
                            <span className="text-xs text-slate-700">{rep.name}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded ${STATUS_COLORS[lead.status] || 'bg-slate-100 text-slate-500'}`}>
                          {lead.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {lead.status !== 'Accepted' && (
                            <motion.button
                              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                              onClick={() => onUpdateLead({ ...lead, status: 'Accepted' })}
                              className="flex items-center gap-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs rounded-lg font-medium transition"
                            >
                              <CheckCircle size={12} />Accept
                            </motion.button>
                          )}
                          <motion.button
                            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                            onClick={() => setCopilotLead(lead)}
                            className="flex items-center gap-1 px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs rounded-lg font-medium transition"
                          >
                            <Robot size={12} />Copilot
                          </motion.button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </motion.tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="text-center py-16 text-slate-400 text-sm">No leads match your search.</div>
        )}
      </div>
    </div>
  );
}
