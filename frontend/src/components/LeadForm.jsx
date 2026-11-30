import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Buildings, Stethoscope, TestTube, Truck, UserCircle,
  CheckCircle, Warning, Robot, CaretDown
} from '@phosphor-icons/react';
import { PRODUCTS, THERAPEUTIC_AREAS, computeAIScore, assignRep, generateAIReason, SALES_REPS } from '../data/sampleData';

const ORG_TYPES = ['Hospital', 'Clinic', 'Diagnostic Lab', 'Distributor', 'HCP'];
const ORDER_POTENTIALS = ['< ₹5L/month', '₹5L–15L/month', '₹15L–25L/month', '₹25L+/month'];
const INTENTS = ['Product Inquiry', 'Demo Request', 'Bulk Quotation'];
const TERRITORIES = ['Bengaluru', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Chennai'];

const AREA_ICONS = { Hospital: Buildings, Clinic: Stethoscope, 'Diagnostic Lab': TestTube, Distributor: Truck, HCP: UserCircle };

const Field = ({ label, children, required }) => (
  <div>
    <label className="block text-sm font-medium text-slate-700 mb-1">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
  </div>
);

const inputCls = "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent bg-white";

const SelectField = ({ value, onChange, options, placeholder }) => (
  <div className="relative">
    <select value={value} onChange={e => onChange(e.target.value)}
      className={`${inputCls} appearance-none pr-8`}>
      <option value="">{placeholder}</option>
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
    <CaretDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
  </div>
);

export default function LeadForm({ prefill, existingLeads, onLeadSubmit }) {
  const formRef = useRef(null);
  const [form, setForm] = useState({
    orgName: '', orgType: '', therapeuticArea: '', productInterest: '',
    orderPotential: '', intent: '', territory: '', email: '', phone: '', consent: false
  });
  const [duplicate, setDuplicate] = useState(null);
  const [submitted, setSubmitted] = useState(null);
  const [errors, setErrors] = useState({});

  // Pre-fill from catalog click
  useEffect(() => {
    if (prefill) {
      setForm(f => ({
        ...f,
        therapeuticArea: prefill.area || '',
        productInterest: prefill.name || '',
      }));
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [prefill]);

  const set = (key, val) => {
    setForm(f => ({ ...f, [key]: val }));
    setErrors(e => ({ ...e, [key]: undefined }));
    // Auto-filter product interest when area changes
    if (key === 'therapeuticArea') {
      setForm(f => ({ ...f, therapeuticArea: val, productInterest: '' }));
    }
  };

  const areaProducts = PRODUCTS.filter(p =>
    !form.therapeuticArea || form.therapeuticArea === 'All' || p.area === form.therapeuticArea
  );

  const validate = () => {
    const req = ['orgName','orgType','therapeuticArea','orderPotential','intent','territory','email'];
    const e = {};
    req.forEach(k => { if (!form[k]) e[k] = 'Required'; });
    if (!form.consent) e.consent = 'Required';
    if (form.email && !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    // Check duplicate
    const dup = existingLeads.find(l =>
      l.orgName.toLowerCase().trim() === form.orgName.toLowerCase().trim()
    );
    if (dup) { setDuplicate(dup); return; }

    submitLead();
  };

  const submitLead = () => {
    const { score, breakdown } = computeAIScore(form);
    const rep = assignRep(form, SALES_REPS);
    const reason = generateAIReason(form, score);
    const newLead = {
      id: `l${Date.now()}`,
      ...form,
      aiScore: score,
      scoreBreakdown: breakdown,
      assignedRepId: rep?.id,
      aiReason: reason,
      status: score >= 80 ? 'Hot Lead' : score >= 65 ? 'Qualified' : score >= 50 ? 'In Review' : 'Pending',
      submittedAt: new Date().toISOString(),
    };
    onLeadSubmit(newLead, rep, score);
    setSubmitted({ lead: newLead, rep, score });
    setDuplicate(null);
    setForm({ orgName:'',orgType:'',therapeuticArea:'',productInterest:'',
      orderPotential:'',intent:'',territory:'',email:'',phone:'',consent:false });
  };

  return (
    <section id="lead-form" ref={formRef} className="py-20 bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-3xl mx-auto px-6">
        <div className="text-center mb-10">
          <span className="inline-block bg-sky-50 text-sky-700 text-xs font-semibold uppercase tracking-widest px-3 py-1 rounded-full mb-4">
            Smart B2B Lead Capture
          </span>
          <h2 className="text-3xl font-bold text-[#0F2942] mb-3">Submit a Business Inquiry</h2>
          <p className="text-slate-500 text-sm">
            Our AI engine instantly qualifies your inquiry and routes it to the best-matched Territory Manager.
          </p>
        </div>

        <AnimatePresence mode="wait">
          {submitted ? (
            <motion.div key="success"
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-8 text-center"
            >
              <CheckCircle size={56} className="text-emerald-500 mx-auto mb-4" weight="duotone" />
              <h3 className="text-xl font-bold text-slate-800 mb-2">Inquiry Submitted!</h3>
              <p className="text-slate-500 text-sm mb-6">
                Your lead has been qualified and assigned to <strong>{SALES_REPS.find(r=>r.id===submitted.lead.assignedRepId)?.name}</strong>.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center items-center bg-slate-50 rounded-xl p-4 mb-6">
                <div className="flex flex-col items-center">
                  <span className="text-3xl font-bold text-sky-600">{submitted.score}</span>
                  <span className="text-xs text-slate-500">AI Score / 100</span>
                </div>
                <div className="w-px h-10 bg-slate-200 hidden sm:block" />
                <div className="text-sm text-slate-600 text-left max-w-xs">
                  <Robot size={14} className="inline mr-1 text-sky-500" />
                  {submitted.lead.aiReason}
                </div>
              </div>
              <button onClick={() => setSubmitted(null)}
                className="px-6 py-2 bg-[#0F2942] text-white text-sm rounded-lg hover:bg-[#1a3a5c] transition">
                Submit Another Inquiry
              </button>
            </motion.div>
          ) : (
            <motion.form key="form"
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              onSubmit={handleSubmit}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm p-8 space-y-5"
            >
              {/* Duplicate Warning */}
              <AnimatePresence>
                {duplicate && (
                  <motion.div initial={{ opacity:0, y:-8 }} animate={{ opacity:1, y:0 }}
                    className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4"
                  >
                    <Warning size={20} className="text-amber-500 mt-0.5 shrink-0" weight="fill" />
                    <div className="text-sm">
                      <p className="font-semibold text-amber-800">Possible Duplicate Detected</p>
                      <p className="text-amber-700 mt-0.5">
                        <strong>{duplicate.orgName}</strong> already exists in the system (Score: {duplicate.aiScore}).
                      </p>
                      <div className="flex gap-2 mt-3">
                        <button type="button" onClick={submitLead}
                          className="px-3 py-1.5 bg-amber-500 text-white text-xs rounded-lg hover:bg-amber-600">
                          Submit as New Lead Anyway
                        </button>
                        <button type="button" onClick={() => setDuplicate(null)}
                          className="px-3 py-1.5 bg-white border border-amber-200 text-amber-700 text-xs rounded-lg">
                          Cancel
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="grid sm:grid-cols-2 gap-5">
                <Field label="Organization Name" required>
                  <input value={form.orgName} onChange={e=>set('orgName',e.target.value)}
                    placeholder="e.g. Apollo Hospitals" className={inputCls} />
                  {errors.orgName && <p className="text-red-500 text-xs mt-1">{errors.orgName}</p>}
                </Field>
                <Field label="Organization Type" required>
                  <SelectField value={form.orgType} onChange={v=>set('orgType',v)}
                    options={ORG_TYPES} placeholder="Select type" />
                  {errors.orgType && <p className="text-red-500 text-xs mt-1">{errors.orgType}</p>}
                </Field>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <Field label="Therapeutic Area" required>
                  <SelectField value={form.therapeuticArea} onChange={v=>set('therapeuticArea',v)}
                    options={THERAPEUTIC_AREAS.filter(a=>a!=='All')} placeholder="Select area" />
                  {errors.therapeuticArea && <p className="text-red-500 text-xs mt-1">{errors.therapeuticArea}</p>}
                </Field>
                <Field label="Product Interest">
                  <SelectField value={form.productInterest} onChange={v=>set('productInterest',v)}
                    options={areaProducts.map(p=>p.name)} placeholder="Select product (optional)" />
                </Field>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <Field label="Estimated Order Potential" required>
                  <SelectField value={form.orderPotential} onChange={v=>set('orderPotential',v)}
                    options={ORDER_POTENTIALS} placeholder="Select range" />
                  {errors.orderPotential && <p className="text-red-500 text-xs mt-1">{errors.orderPotential}</p>}
                </Field>
                <Field label="Purchase Intent" required>
                  <SelectField value={form.intent} onChange={v=>set('intent',v)}
                    options={INTENTS} placeholder="Select intent" />
                  {errors.intent && <p className="text-red-500 text-xs mt-1">{errors.intent}</p>}
                </Field>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <Field label="Territory" required>
                  <SelectField value={form.territory} onChange={v=>set('territory',v)}
                    options={TERRITORIES} placeholder="Select region" />
                  {errors.territory && <p className="text-red-500 text-xs mt-1">{errors.territory}</p>}
                </Field>
                <Field label="Contact Phone">
                  <input value={form.phone} onChange={e=>set('phone',e.target.value)}
                    placeholder="+91 98XXXXXXXX" className={inputCls} />
                </Field>
              </div>

              <Field label="Contact Email" required>
                <input type="email" value={form.email} onChange={e=>set('email',e.target.value)}
                  placeholder="procurement@hospital.com" className={inputCls} />
                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
              </Field>

              {/* Consent */}
              <label className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                errors.consent ? 'border-red-300 bg-red-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                <input type="checkbox" checked={form.consent}
                  onChange={e=>set('consent',e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-sky-600 cursor-pointer" />
                <span className="text-xs text-slate-600 leading-relaxed">
                  I consent to Aetheris Biopharma processing my organization's data for the purpose of this B2B inquiry, in accordance with applicable data privacy regulations (PDPB 2023 / GDPR). I confirm this is a legitimate business inquiry.{' '}
                  <span className="text-red-500 font-semibold">*</span>
                </span>
              </label>
              {errors.consent && <p className="text-red-500 text-xs -mt-3">You must accept the data privacy consent.</p>}

              <button type="submit"
                className="w-full py-3 bg-[#0F2942] hover:bg-sky-600 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm">
                <Robot size={18} />
                Submit & Get AI Score Instantly
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
