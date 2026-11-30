import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ShieldCheck,
  LockKey,
  EnvelopeSimple,
  Eye,
  EyeSlash,
  SignIn,
  WarningCircle,
  Lightning,
  ArrowClockwise,
} from '@phosphor-icons/react';
import { api } from '../api/client';

const IS_PRODUCTION = import.meta.env.PROD;

export default function ExecutiveLogin({ backendOnline, demoLoginEnabled = false, onLoginSuccess, onRetryBackend }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const performLogin = async (loginEmail, loginPassword) => {
    setError('');
    setLoading(true);

    try {
      // Always attempt the API call — backend may have warmed up since the health check
      const res = await api.loginExecutive(loginEmail.trim(), loginPassword);
      onLoginSuccess(res);
    } catch (err) {
      const isNetworkError = !err?.status;
      if (isNetworkError) {
        setError(
          'Could not reach the API server. If this is a first visit, the backend may be warming up (Render cold start ~30s). Please wait a moment and try again.'
        );
      } else {
        setError(
          err?.message ||
            'Invalid executive credentials. Access restricted to authorized executives.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  // Demo login: only shown when ENABLE_DEMO_LOGIN is true (backend signals via health)
  // In production IS_PRODUCTION=true so we hide the client-side fallback path
  const handleQuickDemoLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await api.demoLoginExecutive();
      onLoginSuccess(res);
    } catch (err) {
      setError(err?.message || 'Demo login is disabled in this environment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative overflow-hidden min-h-[calc(100vh-4rem)] flex items-center justify-center px-6 py-16 bg-[#0F2942]">
      {/* Animated background photo with slow Ken Burns motion */}
      <motion.img
        src="/images/exec-login-bg.jpg"
        alt=""
        aria-hidden="true"
        initial={{ scale: 1 }}
        animate={{ scale: [1, 1.06, 1] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        onError={(e) => {
          e.target.style.display = 'none';
        }}
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0"
      />

      {/* Deep navy translucent overlay & dot-grid */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#0F2942]/80 via-[#0F2942]/65 to-[#0F2942]/85 z-0 pointer-events-none" />
      <div
        className="absolute inset-0 opacity-10 z-0 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.4) 1px, transparent 0)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Floating ambient light orbs */}
      <motion.div
        animate={{ x: [0, 30, 0], y: [0, -20, 0], opacity: [0.2, 0.35, 0.2] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-1/4 left-1/4 w-80 h-80 bg-sky-500/20 rounded-full blur-3xl pointer-events-none z-0"
      />
      <motion.div
        animate={{ x: [0, -25, 0], y: [0, 25, 0], opacity: [0.15, 0.3, 0.15] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-400/15 rounded-full blur-3xl pointer-events-none z-0"
      />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 90, damping: 18 }}
        className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-md rounded-2xl border border-white/20 shadow-2xl overflow-hidden"
      >
        {/* Top Navy Header */}
        <div className="bg-[#0F2942] px-7 py-6 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-36 h-36 bg-sky-500/15 rounded-full blur-2xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
          <div className="relative z-10 flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center">
              <ShieldCheck size={22} weight="duotone" className="text-sky-400" />
            </div>
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-sky-300 block">
                Restricted Access
              </span>
              <h1 className="text-lg font-bold leading-tight">Executive CRM Login</h1>
            </div>
          </div>
          <p className="relative z-10 text-xs text-slate-300 leading-relaxed">
            Sign in with authorized Aetheris Biopharma executive credentials to access lead intelligence, rep alerts, and the AI copilot.
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-7 space-y-5">
          {/* Cold-start notice: shown when backend hasn't responded yet */}
          {!backendOnline && !error && (
            <div className="flex items-start justify-between gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
              <div className="flex items-start gap-2.5">
                <ArrowClockwise size={15} className="shrink-0 mt-0.5 text-amber-600 animate-spin" />
                <span>
                  Connecting to API server… If this is a first visit, the backend may be warming up
                  (typically 10–30 s). You can still attempt sign-in — the request will succeed once
                  the server is ready.
                </span>
              </div>
              {onRetryBackend && (
                <button
                  type="button"
                  onClick={onRetryBackend}
                  className="shrink-0 text-[11px] font-semibold text-amber-800 underline hover:text-amber-950"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <WarningCircle size={16} weight="fill" className="shrink-0 mt-0.5 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="exec-email"
              className="block text-xs font-semibold text-[#0F2942] mb-1.5"
            >
              Executive Email
            </label>
            <div className="relative">
              <EnvelopeSimple
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                id="exec-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="executive@aetherisbiopharma.com"
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50/50 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 transition-colors"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="exec-password"
              className="block text-xs font-semibold text-[#0F2942] mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <LockKey
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                id="exec-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter executive password"
                className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50/50 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeSlash size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0F2942] hover:bg-[#1a3a5c] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm"
          >
            <SignIn size={16} weight="bold" />
            {loading ? 'Verifying…' : 'Sign In to Executive Dashboard'}
          </button>

          {/* Quick Demo Login: only shown when demo login is enabled on the backend and not in production */}
          {!IS_PRODUCTION && demoLoginEnabled && (
            <button
              type="button"
              disabled={loading}
              onClick={handleQuickDemoLogin}
              className="w-full flex items-center justify-center gap-2 px-5 py-2.5 bg-sky-50 hover:bg-sky-100 border border-sky-200 disabled:opacity-60 text-sky-700 text-xs font-semibold rounded-xl transition-colors"
            >
              <Lightning size={15} weight="duotone" />
              Quick Demo Login (Executive)
            </button>
          )}

          <p className="text-[11px] text-center text-slate-400">
            Role-restricted portal · Authorized Executive Accounts Only
          </p>
        </form>
      </motion.div>
    </div>
  );
}
