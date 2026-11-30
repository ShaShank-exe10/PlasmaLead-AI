import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { Buildings, Flask, Hospital, Package } from '@phosphor-icons/react';
import AnimatedCounter from './AnimatedCounter';

const TRUST_STATS = [
  { icon: Flask,    value: 4,       suffix: '',      label: 'R&D Centers',                sub: 'Across India & Singapore' },
  { icon: Hospital, value: 12,      suffix: '',      label: 'WHO-GMP / USFDA Facilities', sub: 'Globally Certified' },
  { icon: Buildings,value: 18000,   suffix: '+',     label: 'Hospital & Pharmacy Partners',sub: 'Pan-India Network' },
  { icon: Package,  value: 6,       suffix: '',      label: 'Therapeutic Divisions',       sub: 'Broad Portfolio Coverage' },
];

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden:  { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 80, damping: 18 } },
};

const statVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};
const statItem = {
  hidden:  { opacity: 0, y: 24, scale: 0.95 },
  visible: { opacity: 1, y: 0,  scale: 1, transition: { type: 'spring', stiffness: 70, damping: 16 } },
};

export default function HeroSection({ onScrollToForm }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const bgY      = useTransform(scrollYProgress, [0, 1], ['0%', '25%']);
  const opacity  = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const scale    = useTransform(scrollYProgress, [0, 1], [1, 1.08]);

  return (
    <section ref={ref} className="relative overflow-hidden min-h-[92vh] flex flex-col justify-center">
      {/* Parallax background image */}
      <motion.div
        className="absolute inset-0 z-0"
        style={{ y: bgY, scale }}
      >
        <img
          src="/images/hero-lab.jpg"
          alt="Pharmaceutical R&D Lab"
          className="w-full h-full object-cover object-center"
          onError={e => { e.target.style.display = 'none'; }}
        />
        {/* Navy overlay — keeps text readable */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F2942]/95 via-[#0F2942]/80 to-[#0F2942]/40" />
        {/* Dot-grid texture */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.35) 1px, transparent 0)',
            backgroundSize: '36px 36px',
          }}
        />
      </motion.div>

      {/* Ambient blobs */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none z-0" />
      <div className="absolute bottom-0 left-0 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl translate-y-1/3 -translate-x-1/4 pointer-events-none z-0" />

      <motion.div
        className="relative z-10 max-w-7xl mx-auto px-6 py-24 w-full"
        style={{ opacity }}
      >
        <motion.div
          className="max-w-3xl"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Badge */}
          <motion.div variants={itemVariants}>
            <span className="inline-flex items-center gap-2 bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs font-semibold uppercase tracking-widest px-3 py-1 rounded-full mb-6">
              <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-pulse" />
              Aetheris Biopharma — Life Sciences Division
            </span>
          </motion.div>

          {/* Headline */}
          <motion.h1 variants={itemVariants} className="text-5xl sm:text-6xl font-bold text-white leading-tight mb-6">
            Advancing Accessible<br />
            <span className="text-sky-400">Life Sciences</span> &<br />
            Therapeutics
          </motion.h1>

          {/* Subtitle */}
          <motion.p variants={itemVariants} className="text-slate-300 text-lg mb-10 max-w-xl leading-relaxed">
            A WHO-GMP & USFDA certified pharmaceutical leader delivering trusted formulations across Oncology, Cardiology, Diagnostics, Anti-Infectives and Vaccines to 18,000+ healthcare partners across India.
          </motion.p>

          {/* CTAs */}
          <motion.div variants={itemVariants} className="flex flex-wrap gap-4">
            <motion.button
              whileHover={{ scale: 1.04, boxShadow: '0 0 24px rgba(14,165,233,0.45)' }}
              whileTap={{ scale: 0.97 }}
              onClick={onScrollToForm}
              className="px-7 py-3 bg-sky-500 hover:bg-sky-400 text-white font-semibold rounded-lg transition-colors shadow-lg shadow-sky-500/25"
            >
              Submit B2B Inquiry
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-7 py-3 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold rounded-lg transition-colors"
            >
              Browse Catalog
            </motion.button>
          </motion.div>
        </motion.div>

        {/* Trust Bar */}
        <motion.div
          variants={statVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-4"
        >
          {TRUST_STATS.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={i}
                variants={statItem}
                whileHover={{ y: -4, backgroundColor: 'rgba(255,255,255,0.10)' }}
                className="bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col items-center text-center backdrop-blur-sm transition-colors cursor-default"
              >
                <Icon size={28} weight="duotone" className="text-sky-400 mb-3" />
                <div className="text-2xl font-bold text-white mb-1">
                  <AnimatedCounter to={stat.value} suffix={stat.suffix} />
                </div>
                <div className="text-white/80 text-sm font-medium">{stat.label}</div>
                <div className="text-white/40 text-xs mt-1">{stat.sub}</div>
              </motion.div>
            );
          })}
        </motion.div>
      </motion.div>
    </section>
  );
}
