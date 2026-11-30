import { motion } from 'motion/react';
import { Globe, ChartBar, Info } from '@phosphor-icons/react';

export default function Navbar({ mode, onModeChange }) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
        {/* Brand */}
        <motion.div
          className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0"
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 80, damping: 18 }}
        >
          <div className="w-8 h-8 rounded-lg bg-[#0F2942] flex items-center justify-center shrink-0">
            <span className="text-sky-400 font-black text-sm">Ae</span>
          </div>
          <div className="min-w-0">
            <p className="font-bold text-[#0F2942] text-xs sm:text-sm leading-tight truncate">
              Aetheris<span className="hidden sm:inline"> Biopharma</span>
            </p>
            <p className="hidden sm:block text-[10px] text-slate-400 font-medium">
              Powered by PharmaLead AI
            </p>
          </div>
        </motion.div>

        {/* Mode Switcher with layoutId sliding pill */}
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 80, damping: 18 }}
          className="flex items-center bg-slate-100 rounded-full p-1 gap-0.5 sm:gap-1 shrink-0"
        >
          {[
            { key: 'portal',    label: 'Public Company Portal',       short: 'Portal',    Icon: Globe    },
            { key: 'about',     label: 'About & Vision',              short: 'About',     Icon: Info     },
            { key: 'dashboard', label: 'Executive CRM & AI Dashboard', short: 'Dashboard', Icon: ChartBar },
          ].map(({ key, label, short, Icon }) => (
            <button
              key={key}
              onClick={() => onModeChange(key)}
              className={`relative flex items-center gap-1 sm:gap-1.5 px-2 sm:px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-colors z-0 whitespace-nowrap ${
                mode === key ? 'text-white' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {mode === key && (
                <motion.span
                  layoutId="nav-mode-bg"
                  className="absolute inset-0 bg-[#0F2942] rounded-full z-[-1] shadow"
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
              <Icon size={13} />
              <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{short}</span>
            </button>
          ))}
        </motion.div>
      </div>
    </header>
  );
}
