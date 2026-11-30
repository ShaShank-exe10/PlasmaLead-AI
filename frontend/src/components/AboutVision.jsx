import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import {
  Atom,
  Lightbulb,
  ShieldCheck,
  Handshake,
  RocketLaunch,
  Target,
  Users,
  Globe,
  Heartbeat,
  TrendUp,
  Certificate,
  Sparkle,
} from '@phosphor-icons/react';
import AnimatedCounter from './AnimatedCounter';
import IndiaExpansionHeatmap from './IndiaExpansionHeatmap';

/* ─── Animation Variants (match HeroSection & ProductCatalog) ─── */
const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 80, damping: 18 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 80, damping: 18 },
  },
};

/* ─── Data ─── */
const VALUES = [
  {
    Icon: ShieldCheck,
    title: 'Quality First',
    desc: 'Every formulation meets WHO-GMP, USFDA, and ISO 9001:2015 benchmarks before reaching patients.',
    gradient: 'from-emerald-500/15 to-emerald-500/5',
    iconColor: 'text-emerald-500',
  },
  {
    Icon: Lightbulb,
    title: 'Innovation',
    desc: 'Four dedicated R&D centres drive continuous improvement in drug delivery, bioavailability, and packaging.',
    gradient: 'from-amber-500/15 to-amber-500/5',
    iconColor: 'text-amber-500',
  },
  {
    Icon: Handshake,
    title: 'Integrity',
    desc: 'Transparent operations, ethical sourcing, and regulatory compliance govern every business decision.',
    gradient: 'from-sky-500/15 to-sky-500/5',
    iconColor: 'text-sky-500',
  },
  {
    Icon: Heartbeat,
    title: 'Patient Impact',
    desc: 'Affordable, life-saving therapeutics across Oncology, Cardiology, Anti-Infectives, Diagnostics, and Vaccines.',
    gradient: 'from-rose-500/15 to-rose-500/5',
    iconColor: 'text-rose-500',
  },
];

const MILESTONES = [
  { year: '2010', event: 'Founded with a single manufacturing unit in Maharashtra' },
  { year: '2013', event: 'Obtained WHO-GMP certification for all production lines' },
  { year: '2016', event: 'Expanded to 6 therapeutic divisions & 3 R&D centres' },
  { year: '2018', event: 'Reached 10,000+ hospital & pharmacy partners across India' },
  { year: '2021', event: 'USFDA & NABL accreditation; launched export operations' },
  { year: '2024', event: 'Opened 4th R&D centre in Singapore; 18,000+ partners' },
  { year: '2026', event: 'Introduced PharmaLead AI for intelligent lead management' },
];

const VISION_PILLARS = [
  {
    Icon: RocketLaunch,
    title: 'AI-Driven Growth',
    desc: 'Leverage artificial intelligence to identify, prioritize, and convert high-value pharmaceutical leads in real time.',
  },
  {
    Icon: Globe,
    title: 'Global Reach',
    desc: 'Scale distribution networks across South-East Asia, Africa, and Latin America by 2030.',
  },
  {
    Icon: Target,
    title: 'Precision Medicine',
    desc: 'Invest in personalized drug delivery systems and companion diagnostics for targeted treatment outcomes.',
  },
  {
    Icon: Users,
    title: 'Community Health',
    desc: 'Partner with public-health bodies to deliver subsidized therapeutics to underserved rural communities.',
  },
];

const IMPACT_STATS = [
  { icon: Certificate, value: 12, suffix: '', label: 'Certified Facilities', sub: 'WHO-GMP & USFDA' },
  { icon: TrendUp, value: 95, suffix: '%', label: 'Quality Pass Rate', sub: 'First-time batch approval' },
  { icon: Users, value: 2400, suffix: '+', label: 'Healthcare Professionals', sub: 'Trained annually' },
  { icon: Sparkle, value: 350, suffix: '+', label: 'SKU Portfolio', sub: 'Across 6 divisions' },
];

/* ─── Component ─── */
export default function AboutVision() {
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '25%']);
  const opacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);

  return (
    <>
      {/* ══════ HERO ══════ */}
      <section
        ref={heroRef}
        className="relative overflow-hidden min-h-[80vh] flex flex-col justify-center"
      >
        {/* Parallax background */}
        <motion.div className="absolute inset-0 z-0" style={{ y: bgY, scale }}>
          <img
            src="/images/about-hero.jpg"
            alt="Aetheris Biopharma Research Campus"
            className="w-full h-full object-cover object-center"
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F2942]/95 via-[#0F2942]/85 to-[#0F2942]/50" />
          <div
            className="absolute inset-0 opacity-10"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.35) 1px, transparent 0)',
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
            <motion.div variants={itemVariants}>
              <span className="inline-flex items-center gap-2 bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs font-semibold uppercase tracking-widest px-3 py-1 rounded-full mb-6">
                <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-pulse" />
                About Aetheris Biopharma
              </span>
            </motion.div>

            <motion.h1
              variants={itemVariants}
              className="text-5xl sm:text-6xl font-bold text-white leading-tight mb-6"
            >
              Pioneering Healthcare
              <br />
              <span className="text-sky-400">Through Science</span> &<br />
              Innovation
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="text-slate-300 text-lg mb-10 max-w-xl leading-relaxed"
            >
              Since 2010, Aetheris Biopharma has combined rigorous science with compassionate purpose — delivering trusted, affordable therapeutics that improve millions of lives across India and beyond.
            </motion.p>
          </motion.div>
        </motion.div>
      </section>

      {/* ══════ MISSION ══════ */}
      <section className="bg-[#f8fafc] py-20">
        <motion.div
          className="max-w-7xl mx-auto px-6"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          <motion.div variants={itemVariants} className="text-center mb-14">
            <span className="inline-flex items-center gap-2 bg-sky-50 border border-sky-200 text-sky-700 text-xs font-semibold uppercase tracking-widest px-3 py-1 rounded-full mb-4">
              <Atom size={14} weight="duotone" />
              Our Mission
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#0F2942] mb-4">
              Making Quality Healthcare Accessible
            </h2>
            <p className="text-slate-500 max-w-2xl mx-auto leading-relaxed">
              We exist to bridge the gap between advanced pharmaceutical science and affordable patient care. Every product we develop, every partnership we forge, and every innovation we pursue is guided by this single purpose.
            </p>
          </motion.div>

          {/* Values Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {VALUES.map(({ Icon, title, desc, gradient, iconColor }, i) => (
              <motion.div
                key={i}
                variants={cardVariants}
                whileHover={{ y: -4 }}
                className={`bg-gradient-to-br ${gradient} bg-white border border-slate-100 rounded-2xl p-6 shadow-sm transition-shadow hover:shadow-md cursor-default`}
              >
                <div className="w-11 h-11 rounded-xl bg-white flex items-center justify-center shadow-sm mb-4">
                  <Icon size={24} weight="duotone" className={iconColor} />
                </div>
                <h3 className="text-base font-bold text-[#0F2942] mb-2">{title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ══════ IMPACT STATS ══════ */}
      <section className="relative overflow-hidden py-20">
        <div className="absolute inset-0 bg-[#0F2942]" />
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.35) 1px, transparent 0)',
            backgroundSize: '36px 36px',
          }}
        />
        <div className="absolute top-0 right-0 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />

        <motion.div
          className="relative z-10 max-w-7xl mx-auto px-6"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          <motion.div variants={itemVariants} className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">
              Our Impact in Numbers
            </h2>
            <p className="text-slate-300 max-w-xl mx-auto">
              Measured outcomes that reflect our commitment to quality, scale, and education.
            </p>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {IMPACT_STATS.map((stat, i) => {
              const Icon = stat.icon;
              return (
                <motion.div
                  key={i}
                  variants={cardVariants}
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
          </div>
        </motion.div>
      </section>

      {/* ══════ TIMELINE ══════ */}
      <section className="relative overflow-hidden bg-[#f8fafc] py-20">
        {/* Themed pharmaceutical background photo collage */}
        <div className="absolute inset-0 z-0 pointer-events-none select-none">
          <div className="grid grid-cols-2 grid-rows-2 w-full h-full opacity-20">
            <img
              src="/images/hero-lab.jpg"
              alt=""
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
            <img
              src="/images/oncology-card.jpg"
              alt=""
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
            <img
              src="/images/cardiology-card.jpg"
              alt=""
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
            <img
              src="/images/diagnostics-card.jpg"
              alt=""
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-[#f8fafc]/90 via-[#f8fafc]/75 to-[#f8fafc]/90" />
        </div>

        <motion.div
          className="relative z-10 max-w-7xl mx-auto px-6"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          <motion.div variants={itemVariants} className="text-center mb-14">
            <span className="inline-flex items-center gap-2 bg-sky-50 border border-sky-200 text-sky-700 text-xs font-semibold uppercase tracking-widest px-3 py-1 rounded-full mb-4">
              <TrendUp size={14} weight="duotone" />
              Our Journey
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#0F2942] mb-4">
              Key Milestones
            </h2>
            <p className="text-slate-500 max-w-2xl mx-auto leading-relaxed">
              From a single manufacturing unit to a multi-facility, AI-augmented pharmaceutical enterprise.
            </p>
          </motion.div>

          <div className="relative max-w-3xl mx-auto">
            {/* Vertical line */}
            <div className="absolute left-4 sm:left-1/2 top-0 bottom-0 w-0.5 bg-sky-200 -translate-x-1/2" />

            {MILESTONES.map((m, i) => (
              <motion.div
                key={i}
                variants={itemVariants}
                className={`relative flex items-start gap-6 mb-8 ${
                  i % 2 === 0 ? 'sm:flex-row' : 'sm:flex-row-reverse'
                }`}
              >
                {/* Dot */}
                <div className="absolute left-4 sm:left-1/2 w-3 h-3 bg-sky-500 rounded-full border-2 border-white shadow-sm -translate-x-1/2 mt-1.5 z-10" />

                {/* Card */}
                <div
                  className={`ml-10 sm:ml-0 sm:w-[calc(50%-2rem)] ${
                    i % 2 === 0 ? 'sm:pr-8 sm:text-right' : 'sm:pl-8'
                  }`}
                >
                  <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
                    <span className="text-sky-500 text-xs font-bold tracking-wider uppercase">
                      {m.year}
                    </span>
                    <p className="text-[#0F2942] text-sm font-medium mt-1 leading-relaxed">
                      {m.event}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ══════ INDIA EXPANSION HEATMAP ══════ */}
      <IndiaExpansionHeatmap />

      {/* ══════ VISION PILLARS ══════ */}
      <section className="bg-white py-20">
        <motion.div
          className="max-w-7xl mx-auto px-6"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          <motion.div variants={itemVariants} className="text-center mb-14">
            <span className="inline-flex items-center gap-2 bg-sky-50 border border-sky-200 text-sky-700 text-xs font-semibold uppercase tracking-widest px-3 py-1 rounded-full mb-4">
              <RocketLaunch size={14} weight="duotone" />
              Our Vision 2030
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#0F2942] mb-4">
              Building the Future of Pharma
            </h2>
            <p className="text-slate-500 max-w-2xl mx-auto leading-relaxed">
              Four strategic pillars guide our roadmap toward becoming a globally recognized, technology-first pharmaceutical company.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {VISION_PILLARS.map(({ Icon, title, desc }, i) => (
              <motion.div
                key={i}
                variants={cardVariants}
                whileHover={{ y: -4 }}
                className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow flex items-start gap-4 cursor-default"
              >
                <div className="w-11 h-11 rounded-xl bg-sky-50 flex items-center justify-center shrink-0">
                  <Icon size={24} weight="duotone" className="text-sky-600" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0F2942] mb-1">{title}</h3>
                  <p className="text-slate-500 text-sm leading-relaxed">{desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ══════ CTA BANNER ══════ */}
      <section className="relative overflow-hidden py-16">
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F2942] to-[#1a3a5c]" />
        <div className="absolute top-0 left-0 w-72 h-72 bg-sky-500/10 rounded-full blur-3xl -translate-y-1/2 -translate-x-1/4 pointer-events-none" />

        <motion.div
          className="relative z-10 max-w-4xl mx-auto px-6 text-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ type: 'spring', stiffness: 80, damping: 18 }}
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Partner with Aetheris Biopharma
          </h2>
          <p className="text-slate-300 max-w-xl mx-auto leading-relaxed">
            Whether you're a hospital, pharmacy chain, or distribution network — let's explore how we can deliver better health outcomes together.
          </p>
        </motion.div>
      </section>

      {/* ══════ FOOTER ══════ */}
      <footer className="bg-[#0F2942] text-white/60 text-xs py-8 px-6 text-center">
        <p className="mb-1 font-semibold text-white">Aetheris Biopharma</p>
        <p>© 2026 Aetheris Biopharma Pvt. Ltd. All rights reserved. Powered by PharmaLead AI.</p>
        <p className="mt-1">WHO-GMP | USFDA | NABL | ISO 9001:2015 Certified</p>
      </footer>
    </>
  );
}
