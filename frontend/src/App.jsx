import { useCallback, useEffect, useRef, useState } from 'react';
import { ReactLenis } from 'lenis/react';
import { AnimatePresence, motion } from 'motion/react';
import { BellRinging, Check, SignOut } from '@phosphor-icons/react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import ProductCatalog from './components/ProductCatalog';
import LeadForm from './components/LeadForm';
import KPICards from './components/KPICards';
import LeadQueueTable from './components/LeadQueueTable';
import AnalyticsSection from './components/AnalyticsSection';
import { INITIAL_LEADS, SALES_REPS } from './data/sampleData';
import { api, setAuthToken } from './api/client';
import AboutVision from './components/AboutVision';
import ExecutiveLogin from './components/ExecutiveLogin';

const EXEC_SESSION_KEY = 'pharmalead_exec_session';
// Maximum number of automatic health-check retries on cold start
const MAX_HEALTH_RETRIES = 5;
const HEALTH_RETRY_DELAY_MS = 6000; // 6 s between retries → up to 30 s warm-up coverage

export default function App() {
  const [mode, setMode] = useState('portal');
  const [executiveSession, setExecutiveSession] = useState(() => {
    try {
      const saved = sessionStorage.getItem(EXEC_SESSION_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [leads, setLeads] = useState(INITIAL_LEADS);
  const [reps, setReps] = useState(SALES_REPS);
  const [notifications, setNotifications] = useState([]);
  const [health, setHealth] = useState({ aiProvider: 'offline', backendOnline: false });
  const [prefillProduct, setPrefillProduct] = useState(null);
  const healthRetryRef = useRef(0);
  const healthTimerRef = useRef(null);
  const loadBackendRef = useRef(null);

  const loadBackendData = useCallback(async () => {
    try {
      const h = await api.health();
      setHealth({ ...h, backendOnline: true });
      healthRetryRef.current = 0; // reset retry counter on success

      if (executiveSession?.token) {
        setAuthToken(executiveSession.token);
        const [l, r, n] = await Promise.all([
          api.getLeads(),
          api.getReps(),
          api.getNotifications(),
        ]);
        setLeads(l);
        setReps(r);
        setNotifications(n);
      }
    } catch (err) {
      if (err?.status === 401) {
        setAuthToken(null);
        setExecutiveSession(null);
        try {
          sessionStorage.removeItem(EXEC_SESSION_KEY);
        } catch {
          // ignore storage errors
        }
        return;
      }
      setHealth((prev) => ({ ...prev, backendOnline: false }));

      // Retry on cold start: schedule up to MAX_HEALTH_RETRIES automatic retries
      if (healthRetryRef.current < MAX_HEALTH_RETRIES) {
        healthRetryRef.current += 1;
        clearTimeout(healthTimerRef.current);
        healthTimerRef.current = setTimeout(() => {
          loadBackendRef.current?.();
        }, HEALTH_RETRY_DELAY_MS);
      }
    }
  }, [executiveSession?.token]);

  useEffect(() => {
    loadBackendRef.current = loadBackendData;
    loadBackendData();
    return () => clearTimeout(healthTimerRef.current);
  }, [loadBackendData]);

  const handleRequestQuote = (product) => {
    setPrefillProduct(product);
    setTimeout(() => {
      document.getElementById('lead-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleScrollToForm = () => {
    document.getElementById('lead-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleApproveLead = async (lead) => {
    await api.approveLead(lead.id);
    await loadBackendData();
  };

  const handleMarkRead = async (notifId) => {
    await api.markNotificationRead(notifId);
    await loadBackendData();
  };

  const handleExecutiveLogin = (session) => {
    setAuthToken(session?.token || null);
    setExecutiveSession(session);
    try {
      sessionStorage.setItem(EXEC_SESSION_KEY, JSON.stringify(session));
    } catch {
      // ignore storage errors
    }
  };

  const handleExecutiveLogout = () => {
    setAuthToken(null);
    setExecutiveSession(null);
    try {
      sessionStorage.removeItem(EXEC_SESSION_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <ReactLenis root options={{ lerp: 0.08, duration: 1.2 }}>
      <div className="min-h-screen bg-[#f8fafc]">
        <Navbar mode={mode} onModeChange={setMode} />

        <AnimatePresence mode="wait">
          {mode === 'portal' ? (
            <motion.div
              key="portal"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
            >
              <HeroSection onScrollToForm={handleScrollToForm} />
              <ProductCatalog onRequestQuote={handleRequestQuote} />
              <LeadForm
                prefill={prefillProduct}
                reps={reps}
                onLeadCreated={loadBackendData}
              />

              <footer className="bg-[#0F2942] text-white/60 text-xs py-8 px-6 text-center">
                <p className="mb-1 font-semibold text-white">Aetheris Biopharma</p>
                <p>© 2026 Aetheris Biopharma Pvt. Ltd. All rights reserved. Powered by PharmaLead AI.</p>
                <p className="mt-1">WHO-GMP | USFDA | NABL | ISO 9001:2015 Certified</p>
              </footer>
            </motion.div>
          ) : mode === 'about' ? (
            <motion.div
              key="about"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
            >
              <AboutVision />
            </motion.div>
          ) : !executiveSession ? (
            <motion.div
              key="exec-login"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
            >
              <ExecutiveLogin
                backendOnline={health.backendOnline}
                demoLoginEnabled={Boolean(health.enableDemoLogin)}
                onLoginSuccess={handleExecutiveLogin}
                onRetryBackend={loadBackendData}
              />
            </motion.div>
          ) : (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
              className="max-w-7xl mx-auto px-6 py-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <h1 className="text-2xl font-bold text-[#0F2942]">Executive CRM & AI Dashboard</h1>
                  <p className="text-slate-500 text-sm mt-0.5">
                    Real-time lead intelligence, rep alerts, and policy-gated AI copilot
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-semibold px-3 py-1.5 rounded-full border ${
                      health.aiProvider === 'openrouter'
                        ? 'bg-sky-50 text-sky-700 border-sky-200'
                        : health.aiProvider === 'ollama'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : health.aiProvider === 'openai'
                        ? 'bg-teal-50 text-teal-700 border-teal-200'
                        : health.aiProvider === 'gemini'
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                        : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    AI:{' '}
                    {health.aiProvider === 'openrouter'
                      ? 'OpenRouter Free'
                      : health.aiProvider === 'ollama'
                      ? 'Local AI'
                      : health.aiProvider === 'openai'
                      ? 'OpenAI'
                      : health.aiProvider === 'gemini'
                      ? 'Gemini'
                      : 'Offline Mode'}
                  </span>
                  <div className="flex items-center gap-2 text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                    {health.backendOnline
                      ? health.dbProvider === 'postgresql'
                        ? 'Neon PostgreSQL Live'
                        : 'SQLite Live'
                      : 'Local Preview'}{' '}
                    · {leads.length} leads
                  </div>
                  <button
                    onClick={handleExecutiveLogout}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#0F2942] transition-colors"
                  >
                    <SignOut size={13} />
                    Sign Out
                  </button>
                </div>
              </div>

              <KPICards leads={leads} unreadAlerts={unreadCount} />

              {/* In-App Rep Notification Alerts */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-6">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <BellRinging size={18} className="text-sky-600" weight="duotone" />
                    <h2 className="text-sm font-bold text-[#0F2942]">
                      Rep Assignment Notifications ({unreadCount} unread)
                    </h2>
                  </div>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No notifications yet. Approve a pending lead assignment below to trigger an idempotent rep alert.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border text-xs ${
                          n.isRead
                            ? 'bg-slate-50 border-slate-100 text-slate-500'
                            : 'bg-sky-50 border-sky-200 text-slate-800'
                        }`}
                      >
                        <div>
                          <span className="font-bold">{n.repName || n.repId}: </span>
                          <span>{n.message}</span>
                        </div>
                        {!n.isRead && (
                          <button
                            onClick={() => handleMarkRead(n.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-sky-200 text-sky-700 rounded-lg font-medium hover:bg-sky-100"
                          >
                            <Check size={12} />
                            Mark Read
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mb-2">
                <h2 className="text-base font-bold text-slate-800 mb-1">Priority Lead Queue</h2>
                <p className="text-slate-400 text-xs mb-4">
                  Sorted by AI Priority Score. Approve assignments to notify reps, or open Copilot for brief & policy gate.
                </p>
                <LeadQueueTable
                  leads={leads}
                  reps={reps}
                  onApproveLead={handleApproveLead}
                  onRefresh={loadBackendData}
                />
              </div>

              <div className="mt-8">
                <h2 className="text-base font-bold text-slate-800 mb-1">Analytics & Rep Workload</h2>
                <p className="text-slate-400 text-xs">
                  Territory performance, conversion funnel, and rep capacity.
                </p>
                <AnalyticsSection leads={leads} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ReactLenis>
  );
}
