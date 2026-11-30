import { motion } from 'motion/react';
import {
  Users,
  CheckCircle,
  Hourglass,
  BellRinging,
  Warning,
} from '@phosphor-icons/react';
import AnimatedCounter from './AnimatedCounter';

export default function KPICards({ leads, unreadAlerts = 0 }) {
  const total = leads.length;
  const qualified = leads.filter((l) =>
    ['Hot Lead', 'Qualified', 'Accepted'].includes(l.status)
  ).length;
  const pendingApproval = leads.filter((l) => l.approvalStatus !== 'Approved').length;
  const stalled = leads.filter((l) => Boolean(l.stalledReason)).length;

  const cards = [
    { label: 'Total Leads', value: total, suffix: '', icon: Users, color: 'bg-[#0F2942]' },
    { label: 'Qualified Leads', value: qualified, suffix: '', icon: CheckCircle, color: 'bg-emerald-600' },
    { label: 'Pending Approval', value: pendingApproval, suffix: '', icon: Hourglass, color: 'bg-amber-500' },
    { label: 'Unread Rep Alerts', value: unreadAlerts, suffix: '', icon: BellRinging, color: 'bg-sky-600' },
    { label: 'Stalled / Overdue', value: stalled, suffix: '', icon: Warning, color: 'bg-red-500' },
  ];

  const container = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.08 } },
  };
  const item = {
    hidden: { opacity: 0, y: 20, scale: 0.96 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { type: 'spring', stiffness: 80, damping: 18 },
    },
  };

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-6"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={card.label}
            variants={item}
            whileHover={{ y: -4, boxShadow: '0 10px 28px rgba(15,41,66,0.10)' }}
            className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col gap-3 cursor-default"
          >
            <div className={`w-9 h-9 rounded-xl ${card.color} flex items-center justify-center`}>
              <Icon size={18} weight="duotone" className="text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">
                <AnimatedCounter to={card.value} suffix={card.suffix} format />
              </p>
              <p className="text-xs text-slate-500 mt-0.5">{card.label}</p>
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
