import { motion, AnimatePresence } from 'motion/react';
import { X, Robot, Lightning, EnvelopeSimple, Copy, CheckCircle } from '@phosphor-icons/react';
import { useState } from 'react';
import { SALES_REPS, getNextBestAction, generateEmailDraft } from '../data/sampleData';

const SCORE_PARAMS = [
  { key: 'orgType',          label: 'Organisation Type',    max: 20 },
  { key: 'productInterest',  label: 'Product-Area Fit',     max: 18 },
  { key: 'businessPotential',label: 'Business Potential',   max: 20 },
  { key: 'engagement',       label: 'Engagement Signal',    max: 15 },
  { key: 'intent',           label: 'Purchase Intent',      max: 12 },
  { key: 'territory',        label: 'Territory Coverage',   max: 7  },
  { key: 'history',          label: 'Account History',      max: 8  },
];

function ScoreBar({ label, score, max, index }) {
  const pct  = (score / max) * 100;
  const color = pct >= 80 ? '#10b981' : pct >= 60 ? '#0ea5e9' : pct >= 40 ? '#f59e0b' : '#ef4444';

  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-600">{label}</span>
        <span className="font-semibold text-slate-800">{score}/{max}</span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.55, delay: 0.1 + index * 0.07, ease: [0.22, 1, 0.36, 1] }}
          style={{ backgroundColor: color }}
          className="h-full rounded-full"
        />
      </div>
    </div>
  );
}

export default function AICopilotDrawer({ lead, onClose }) {
  const [copied, setCopied] = useState(false);
  const rep = SALES_REPS.find(r => r.id === lead?.assignedRepId);
  const nextAction = lead ? getNextBestAction(lead) : '';
  const emailDraft = lead && rep ? generateEmailDraft(lead, rep) : '';

  const handleCopy = () => {
    navigator.clipboard.writeText(emailDraft).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const scoreColor = lead
    ? (lead.aiScore >= 80 ? '#10b981' : lead.aiScore >= 65 ? '#0ea5e9' : lead.aiScore >= 50 ? '#f59e0b' : '#ef4444')
    : '#0ea5e9';

  return (
    <AnimatePresence>
      {lead && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
            onClick={onClose}
          />

          {/* Drawer — spring physics */}
          <motion.div
            key="drawer"
            initial={{ x: '100%', opacity: 0.5 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 36, mass: 0.9 }}
            className="fixed right-0 top-0 h-full w-full max-w-lg bg-white shadow-2xl z-50 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-[#0F2942] text-white px-6 py-5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <motion.div
                  animate={{ rotate: [0, 10, -10, 6, -4, 0] }}
                  transition={{ duration: 0.7, ease: 'easeInOut' }}
                >
                  <Robot size={22} weight="duotone" className="text-sky-400" />
                </motion.div>
                <div>
                  <h3 className="font-bold text-base">AI Copilot — Lead Analysis</h3>
                  <p className="text-sky-200/70 text-xs">{lead.orgName}</p>
                </div>
              </div>
              <motion.button
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                onClick={onClose}
                className="p-1.5 hover:bg-white/10 rounded-lg"
              >
                <X size={18} />
              </motion.button>
            </div>

            {/* Animated Score Badge */}
            <div className="px-6 py-4 bg-gradient-to-r from-sky-50 to-indigo-50 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-4">
                <div className="relative w-16 h-16">
                  <svg className="w-16 h-16 -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e2e8f0" strokeWidth="3" />
                    <motion.circle
                      cx="18" cy="18" r="15.9" fill="none"
                      stroke={scoreColor}
                      strokeWidth="3"
                      strokeLinecap="round"
                      initial={{ strokeDasharray: '0 100' }}
                      animate={{ strokeDasharray: `${lead.aiScore} ${100 - lead.aiScore}` }}
                      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-slate-800">
                    {lead.aiScore}
                  </span>
                </div>
                <div>
                  <motion.div
                    initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                    className={`inline-block text-xs font-bold px-2 py-0.5 rounded mb-1 ${
                      lead.aiScore >= 80 ? 'bg-emerald-100 text-emerald-700' :
                      lead.aiScore >= 65 ? 'bg-sky-100 text-sky-700' :
                      lead.aiScore >= 50 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {lead.status}
                  </motion.div>
                  <p className="text-xs text-slate-600 max-w-xs">{lead.aiReason}</p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-thin px-6 py-5 space-y-6">

              {/* Score Breakdown */}
              <motion.div
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">
                  Explainable AI — Score Breakdown
                </h4>
                <div className="space-y-3">
                  {SCORE_PARAMS.map((p, i) => (
                    <ScoreBar
                      key={p.key}
                      label={p.label}
                      score={lead.scoreBreakdown?.[p.key] || 0}
                      max={p.max}
                      index={i}
                    />
                  ))}
                </div>
              </motion.div>

              {/* Rep Assignment */}
              {rep && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">
                    Why This Rep Was Assigned
                  </h4>
                  <motion.div
                    whileHover={{ scale: 1.01 }}
                    className="bg-slate-50 rounded-xl p-4 flex items-start gap-3"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#0F2942] text-white text-sm font-bold flex items-center justify-center shrink-0">
                      {rep.avatar}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800 text-sm">{rep.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">Territory: <strong>{rep.territory}</strong></p>
                      <p className="text-xs text-slate-500">Specialties: <strong>{rep.specialty.join(', ')}</strong></p>
                      <p className="text-xs text-slate-500">Active Leads: <strong>{rep.activeLeads}</strong></p>
                      <p className="text-xs text-sky-600 mt-2">
                        ✓ Territory match — ✓ {lead.therapeuticArea} specialist — ✓ Lowest current workload in pool
                      </p>
                    </div>
                  </motion.div>
                </motion.div>
              )}

              {/* Next Best Action */}
              <motion.div
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.28 }}
              >
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">
                  Next Best Action
                </h4>
                <motion.div
                  whileHover={{ scale: 1.01 }}
                  className="bg-sky-50 border border-sky-200 rounded-xl p-4 flex gap-3"
                >
                  <Lightning size={18} weight="fill" className="text-sky-500 shrink-0 mt-0.5" />
                  <p className="text-sm text-sky-800">{nextAction}</p>
                </motion.div>
              </motion.div>

              {/* Email Draft */}
              <motion.div
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.36 }}
              >
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    Personalized Follow-Up Email
                  </h4>
                  <motion.button
                    whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                    onClick={handleCopy}
                    className="flex items-center gap-1 text-xs text-sky-600 hover:text-sky-800 font-medium transition"
                  >
                    <AnimatePresence mode="wait">
                      {copied
                        ? <motion.span key="ok" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                            className="flex items-center gap-1 text-emerald-600">
                            <CheckCircle size={14} />Copied!
                          </motion.span>
                        : <motion.span key="copy" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                            className="flex items-center gap-1">
                            <Copy size={14} />Copy
                          </motion.span>
                      }
                    </AnimatePresence>
                  </motion.button>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3 text-xs text-slate-500">
                    <EnvelopeSimple size={14} />
                    To: {lead.email}
                  </div>
                  <pre className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed font-sans">
                    {emailDraft}
                  </pre>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
