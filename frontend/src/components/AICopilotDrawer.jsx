import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Robot,
  Lightning,
  EnvelopeSimple,
  Copy,
  CheckCircle,
  ShieldWarning,
} from '@phosphor-icons/react';
import { SALES_REPS } from '../data/sampleData';
import { api } from '../api/client';

const SCORE_PARAMS = [
  { key: 'orgType', label: 'Organisation Type', max: 20 },
  { key: 'productInterest', label: 'Product-Area Fit', max: 18 },
  { key: 'businessPotential', label: 'Business Potential', max: 20 },
  { key: 'engagement', label: 'Engagement Signal', max: 15 },
  { key: 'intent', label: 'Purchase Intent', max: 12 },
  { key: 'territory', label: 'Territory Coverage', max: 7 },
  { key: 'history', label: 'Account History', max: 8 },
];

function ScoreBar({ label, score, max, index }) {
  const pct = (score / max) * 100;
  const color =
    pct >= 80 ? '#10b981' : pct >= 60 ? '#0ea5e9' : pct >= 40 ? '#f59e0b' : '#ef4444';

  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-600">{label}</span>
        <span className="font-semibold text-slate-800">
          {score}/{max}
        </span>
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

export default function AICopilotDrawer({ lead, reps = SALES_REPS, onClose, onInteractionRecorded }) {
  const [copied, setCopied] = useState(false);
  const [brief, setBrief] = useState(null);
  const [loadingBrief, setLoadingBrief] = useState(false);
  const [approvedOutreach, setApprovedOutreach] = useState(false);
  const [channel, setChannel] = useState('Email');
  const [interactionMsg, setInteractionMsg] = useState('');
  const [interactionErr, setInteractionErr] = useState('');
  const [repRec, setRepRec] = useState(null);
  const [reassignRepId, setReassignRepId] = useState('');
  const [reassigning, setReassigning] = useState(false);

  const rep = reps.find((r) => r.id === lead?.assignedRepId);

  const generateBrief = useCallback(async (leadId) => {
    setLoadingBrief(true);
    setInteractionErr('');
    try {
      const res = await api.getLeadBrief(leadId);
      setBrief(res);
    } catch {
      setBrief(null);
    } finally {
      setLoadingBrief(false);
    }
  }, []);

  useEffect(() => {
    if (!lead) {
      setBrief(null);
      setRepRec(null);
      setApprovedOutreach(false);
      setInteractionMsg('');
      setInteractionErr('');
      return;
    }
    setInteractionMsg('');
    setInteractionErr('');
    setReassignRepId(lead.assignedRepId || '');
    generateBrief(lead.id);
    api
      .getLeadRecommendation(lead.id)
      .then((rec) => setRepRec(rec))
      .catch(() => setRepRec(null));
  }, [lead, generateBrief]);

  const handleReassign = async () => {
    if (!lead || !reassignRepId || reassignRepId === lead.assignedRepId) return;
    setReassigning(true);
    try {
      await api.reassignLead(lead.id, reassignRepId, 'Executive reassignment via AI Copilot');
      if (onInteractionRecorded) await onInteractionRecorded();
    } catch (err) {
      setInteractionErr(err.message || 'Could not reassign representative.');
    } finally {
      setReassigning(false);
    }
  };

  const handleCopy = () => {
    if (!brief?.emailDraft) return;
    navigator.clipboard.writeText(brief.emailDraft).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleRecordInteraction = async () => {
    if (!lead) return;
    setInteractionErr('');
    setInteractionMsg('');
    try {
      await api.recordInteraction(lead.id, {
        channel,
        notes: `Outreach sent via ${channel} following AI Copilot brief.`,
        approved: approvedOutreach,
      });
      setInteractionMsg(`Outreach recorded via ${channel}.`);
      onInteractionRecorded?.();
    } catch (err) {
      setInteractionErr(err.message || 'Outreach blocked by policy.');
    }
  };

  const scoreColor = lead
    ? lead.aiScore >= 80
      ? '#10b981'
      : lead.aiScore >= 65
      ? '#0ea5e9'
      : lead.aiScore >= 50
      ? '#f59e0b'
      : '#ef4444'
    : '#0ea5e9';

  return (
    <AnimatePresence>
      {lead && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
            onClick={onClose}
          />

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
                <Robot size={22} weight="duotone" className="text-sky-400" />
                <div>
                  <h3 className="font-bold text-base">AI Copilot — Lead Brief & Policy</h3>
                  <p className="text-sky-200/70 text-xs">{lead.orgName}</p>
                </div>
              </div>
              <button onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-lg">
                <X size={18} />
              </button>
            </div>

            {/* Score & Provider Banner */}
            <div className="px-6 py-4 bg-gradient-to-r from-sky-50 to-indigo-50 border-b border-slate-100 shrink-0">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="relative w-16 h-16">
                    <svg className="w-16 h-16 -rotate-90" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e2e8f0" strokeWidth="3" />
                      <motion.circle
                        cx="18"
                        cy="18"
                        r="15.9"
                        fill="none"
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
                    <div className="flex items-center gap-2 mb-1">
                      <span className="inline-block text-xs font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-700">
                        {lead.status}
                      </span>
                      {brief && (
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            brief.provider === 'openrouter'
                              ? 'bg-sky-100 text-sky-700'
                              : brief.provider === 'ollama'
                              ? 'bg-emerald-100 text-emerald-700'
                              : brief.provider === 'openai'
                              ? 'bg-teal-100 text-teal-700'
                              : brief.provider === 'gemini'
                              ? 'bg-indigo-100 text-indigo-700'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {brief.provider === 'openrouter'
                            ? `OpenRouter Free${brief.modelUsed ? ` · ${brief.modelUsed}` : ''}`
                            : brief.provider === 'ollama'
                            ? 'Local AI'
                            : brief.provider === 'openai'
                            ? 'OpenAI'
                            : brief.provider === 'gemini'
                            ? 'Gemini'
                            : 'Offline fallback'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 max-w-xs">{lead.aiReason}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-thin px-6 py-5 space-y-6">
              {/* Policy Gate Banner */}
              {brief && (
                <div
                  className={`rounded-xl p-4 border ${
                    brief.contactAllowed
                      ? 'bg-emerald-50 border-emerald-200'
                      : 'bg-red-50 border-red-200'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <ShieldWarning
                      size={18}
                      weight="fill"
                      className={brief.contactAllowed ? 'text-emerald-600 mt-0.5' : 'text-red-600 mt-0.5'}
                    />
                    <div className="text-xs">
                      <p
                        className={`font-bold ${
                          brief.contactAllowed ? 'text-emerald-800' : 'text-red-800'
                        }`}
                      >
                        {brief.contactAllowed ? 'Outreach Permitted' : 'Outreach Blocked by Policy'}
                      </p>
                      <p className={brief.contactAllowed ? 'text-emerald-700 mt-0.5' : 'text-red-700 mt-0.5'}>
                        {brief.policyReason}
                      </p>
                      {!brief.contactAllowed && brief.allowedInternalActions?.length > 0 && (
                        <div className="mt-2">
                          <span className="font-semibold text-red-800">Allowed Internal Actions:</span>
                          <ul className="list-disc list-inside text-red-700 mt-1 space-y-0.5">
                            {brief.allowedInternalActions.map((act) => (
                              <li key={act}>{act}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Lead Summary & Supporting Facts */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    Lead Brief
                  </h4>
                  <button
                    type="button"
                    disabled={loadingBrief}
                    onClick={() => generateBrief(lead.id)}
                    className="px-3 py-1 bg-[#0F2942] hover:bg-sky-600 disabled:opacity-50 text-white text-[11px] font-semibold rounded-lg transition-colors flex items-center gap-1"
                  >
                    <Robot size={12} />
                    {loadingBrief ? 'Generating...' : 'Generate Lead Brief'}
                  </button>
                </div>
                {loadingBrief ? (
                  <p className="text-xs text-slate-400">Generating lead brief...</p>
                ) : brief ? (
                  <div className="bg-slate-50 rounded-xl p-4 space-y-2">
                    <p className="text-sm text-slate-800 font-medium">{brief.summary}</p>
                    <ul className="list-disc list-inside text-xs text-slate-600 space-y-1">
                      {brief.supportingFacts.map((fact, idx) => (
                        <li key={idx}>{fact}</li>
                      ))}
                    </ul>
                    {brief.fallbackReason && (
                      <p className="text-[11px] text-amber-700 pt-1">{brief.fallbackReason}</p>
                    )}
                  </div>
                ) : null}
              </div>

              {/* Conversion Likelihood (Bounded Heuristic) */}
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-slate-600 uppercase tracking-widest">
                      Conversion Likelihood
                    </h4>
                    <p className="text-[10px] text-slate-400">
                      {lead.methodologyLabel || 'Bounded Heuristic Estimate (Non-Statistical)'}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xl font-bold text-[#0F2942]">
                      {lead.conversionLikelihood ?? 50}%
                    </span>
                    <span className="block text-[10px] font-semibold text-slate-500">
                      {lead.opportunityRiskLevel || 'Medium'} Risk
                    </span>
                  </div>
                </div>
                {lead.explanation && (
                  <p className="text-xs text-slate-600 leading-relaxed">{lead.explanation}</p>
                )}
                {lead.positiveFactors?.length > 0 && (
                  <div className="text-[11px] text-emerald-700 space-y-0.5">
                    {lead.positiveFactors.map((f, idx) => (
                      <p key={idx}>+ {f}</p>
                    ))}
                  </div>
                )}
                {lead.negativeFactors?.length > 0 && (
                  <div className="text-[11px] text-amber-700 space-y-0.5">
                    {lead.negativeFactors.map((f, idx) => (
                      <p key={idx}>− {f}</p>
                    ))}
                  </div>
                )}
              </div>

              {/* Stalled Opportunity Recovery */}
              {lead.stalledReason && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-red-800 uppercase tracking-wide">
                      Stalled Opportunity ({lead.recoveryPriority || 'High'} Priority)
                    </h4>
                    <span className="text-[10px] font-semibold text-red-700">
                      {lead.stalledCategory || 'At Risk'}
                    </span>
                  </div>
                  <p className="text-xs text-red-700">{lead.stalledReason}</p>
                  {lead.recoveryActions?.length > 0 && (
                    <ul className="list-disc pl-4 text-[11px] text-red-800 space-y-0.5">
                      {lead.recoveryActions.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Score Breakdown */}
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">
                  Explainable AI — Score Breakdown
                </h4>
                <div className="space-y-3">
                  {SCORE_PARAMS.map((p, i) => (
                    <div key={p.key} title={lead.scoreExplanations?.[p.key] || ''}>
                      <ScoreBar
                        label={p.label}
                        score={lead.scoreBreakdown?.[p.key] || 0}
                        max={p.max}
                        index={i}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Rep Assignment & Explainability */}
              {rep && (
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">
                    Assigned Territory Rep ({lead.approvalStatus || 'Pending Approval'})
                  </h4>
                  <div className="bg-slate-50 rounded-xl p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#0F2942] text-white text-sm font-bold flex items-center justify-center shrink-0">
                        {rep.avatar}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-800 text-sm">{rep.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Territory: <strong>{rep.territory}</strong> · Specialties:{' '}
                          <strong>{rep.specialty.join(', ')}</strong>
                        </p>
                        {(repRec?.assignmentReasoning || lead.assignmentReasoning) && (
                          <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed">
                            {repRec?.assignmentReasoning || lead.assignmentReasoning}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70">
                      <select
                        value={reassignRepId}
                        onChange={(e) => setReassignRepId(e.target.value)}
                        aria-label="Reassign representative"
                        className="flex-1 text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700"
                      >
                        {reps.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name} ({r.territory} · {r.activeLeads} active)
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={reassigning || !reassignRepId || reassignRepId === lead.assignedRepId}
                        onClick={handleReassign}
                        className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 text-[#0F2942] text-xs font-semibold rounded-lg"
                      >
                        {reassigning ? 'Saving...' : 'Reassign'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Structured Next Best Action */}
              {brief && (
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">
                    Next Best Action
                  </h4>
                  <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 space-y-2">
                    <div className="flex items-start gap-2.5">
                      <Lightning size={18} weight="fill" className="text-sky-500 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-[#0F2942]">
                            {brief.recommendedAction || 'Recommended Action'}
                          </span>
                          {brief.priorityLevel && (
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white border border-sky-200 text-sky-700">
                              {brief.priorityLevel} Priority
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-sky-900">{brief.nextBestAction}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-sky-200/60 text-[11px] text-sky-800">
                      <span>
                        <strong>Channel:</strong> {brief.recommendedChannel || 'Internal Review'}
                      </span>
                      <span>
                        <strong>Follow-up:</strong> {brief.suggestedFollowUpDate || 'TBD'}
                      </span>
                    </div>
                    {brief.complianceRestrictions?.length > 0 && (
                      <p className="text-[11px] text-slate-600">
                        <strong>Compliance:</strong> {brief.complianceRestrictions.join(' · ')}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Email Draft & Revalidated Interaction Recording */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    Follow-Up Outreach
                  </h4>
                  {brief?.emailDraft && (
                    <button
                      onClick={handleCopy}
                      className="flex items-center gap-1 text-xs text-sky-600 hover:text-sky-800 font-medium"
                    >
                      {copied ? (
                        <>
                          <CheckCircle size={14} className="text-emerald-500" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy size={14} />
                          Copy Draft
                        </>
                      )}
                    </button>
                  )}
                </div>

                {brief?.emailDraft ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-3">
                    <div className="flex items-center gap-2 mb-2 text-xs text-slate-500">
                      <EnvelopeSimple size={14} />
                      To: {lead.email}
                    </div>
                    <pre className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed font-sans">
                      {brief.emailDraft}
                    </pre>
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-500 mb-3">
                    External email draft disabled while outreach is blocked by compliance/approval policy.
                  </div>
                )}

                {/* Human approval + revalidation action */}
                <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={approvedOutreach}
                      onChange={(e) => setApprovedOutreach(e.target.checked)}
                      className="accent-sky-600"
                    />
                    <span>I confirm human approval to record this outreach interaction</span>
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={channel}
                      onChange={(e) => setChannel(e.target.value)}
                      className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                    >
                      <option value="Email">Email</option>
                      <option value="Phone">Phone</option>
                      <option value="Virtual Demo">Virtual Demo</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleRecordInteraction}
                      className="flex-1 px-3 py-1.5 bg-[#0F2942] hover:bg-sky-600 text-white text-xs font-semibold rounded-lg transition-colors"
                    >
                      Record Approved Outreach
                    </button>
                  </div>
                  {interactionMsg && (
                    <p className="text-xs text-emerald-600 font-medium">{interactionMsg}</p>
                  )}
                  {interactionErr && (
                    <p className="text-xs text-red-600 font-medium">{interactionErr}</p>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
