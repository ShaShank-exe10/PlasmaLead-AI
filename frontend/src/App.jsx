import { useState, useRef } from 'react';
import { ReactLenis } from 'lenis/react';
import { AnimatePresence, motion } from 'motion/react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import ProductCatalog from './components/ProductCatalog';
import LeadForm from './components/LeadForm';
import KPICards from './components/KPICards';
import LeadQueueTable from './components/LeadQueueTable';
import AnalyticsSection from './components/AnalyticsSection';
import { INITIAL_LEADS, SALES_REPS } from './data/sampleData';

export default function App() {
  const [mode, setMode] = useState('portal');
  const [leads, setLeads] = useState(INITIAL_LEADS);
  const [prefillProduct, setPrefillProduct] = useState(null);
  const formRef = useRef(null);

  const handleRequestQuote = (product) => {
    setPrefillProduct(product);
    setTimeout(() => {
      document.getElementById('lead-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleScrollToForm = () => {
    document.getElementById('lead-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleLeadSubmit = (newLead) => {
    setLeads(prev => [newLead, ...prev]);
    // Increment rep activeLeads
  };

  const handleUpdateLead = (updatedLead) => {
    setLeads(prev => prev.map(l => l.id === updatedLead.id ? updatedLead : l));
  };

  return (
    <ReactLenis root options={{ lerp: 0.08, duration: 1.2 }}>
      <div className="min-h-screen bg-[#f8fafc]">
        <Navbar mode={mode} onModeChange={setMode} />

        <AnimatePresence mode="wait">
          {mode === 'portal' ? (
            <motion.div
              key="portal"
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
            >
              <HeroSection onScrollToForm={handleScrollToForm} />
              <ProductCatalog onRequestQuote={handleRequestQuote} />
              <LeadForm
                prefill={prefillProduct}
                existingLeads={leads}
                onLeadSubmit={handleLeadSubmit}
              />

              {/* Footer */}
              <footer className="bg-[#0F2942] text-white/60 text-xs py-8 px-6 text-center">
                <p className="mb-1 font-semibold text-white">Aetheris Biopharma</p>
                <p>© 2026 Aetheris Biopharma Pvt. Ltd. All rights reserved. Powered by PharmaLead AI.</p>
                <p className="mt-1">WHO-GMP | USFDA | NABL | ISO 9001:2015 Certified</p>
              </footer>
            </motion.div>
          ) : (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
              className="max-w-7xl mx-auto px-6 py-8"
            >
              {/* Dashboard Header */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h1 className="text-2xl font-bold text-[#0F2942]">Executive CRM & AI Dashboard</h1>
                  <p className="text-slate-500 text-sm mt-0.5">Real-time lead intelligence for Aetheris Biopharma sales leadership</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                  Live · {leads.length} leads in queue
                </div>
              </div>

              {/* KPI Cards */}
              <KPICards leads={leads} />

              {/* Lead Queue */}
              <div className="mb-2">
                <h2 className="text-base font-bold text-slate-800 mb-1">Priority Lead Queue</h2>
                <p className="text-slate-400 text-xs mb-4">Sorted by AI Priority Score (highest first). Click Copilot for full AI analysis.</p>
                <LeadQueueTable leads={leads} onUpdateLead={handleUpdateLead} />
              </div>

              {/* Analytics */}
              <div className="mt-8">
                <h2 className="text-base font-bold text-slate-800 mb-1">Analytics & Rep Workload</h2>
                <p className="text-slate-400 text-xs">Territory performance, conversion funnel, and rep capacity.</p>
                <AnalyticsSection leads={leads} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ReactLenis>
  );
}
