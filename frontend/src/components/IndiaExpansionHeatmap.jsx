import { useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import indiaMap from '@svg-maps/india';
import {
  MapPin,
  TrendUp,
  Buildings,
  Package,
  Pulse,
  CheckCircle,
} from '@phosphor-icons/react';
import AnimatedCounter from './AnimatedCounter';

const REGIONAL_HUBS = [
  {
    id: 'mh',
    name: 'Maharashtra (Mumbai & Pune)',
    short: 'Maharashtra',
    region: 'West',
    fallbackX: 165,
    fallbackY: 425,
    heat: 1.0,
    partners: 4250,
    yoyGrowth: '+42%',
    coverage: 98,
    facilities: '3 WHO-GMP Plants · HQ',
    divisions: 'Oncology, Cardiology, Anti-Infectives',
  },
  {
    id: 'ka',
    name: 'Karnataka (Bengaluru)',
    short: 'Karnataka',
    region: 'South',
    fallbackX: 170,
    fallbackY: 530,
    heat: 0.88,
    partners: 3180,
    yoyGrowth: '+38%',
    coverage: 94,
    facilities: '2 R&D Labs · AI Hub',
    divisions: 'Oncology, Diagnostics, Precision Med',
  },
  {
    id: 'dl',
    name: 'Delhi NCR',
    short: 'Delhi NCR',
    region: 'North',
    fallbackX: 192,
    fallbackY: 210,
    heat: 0.84,
    partners: 2940,
    yoyGrowth: '+35%',
    coverage: 91,
    facilities: 'North Cold-Chain Hub',
    divisions: 'Vaccines, Cardiology, Diagnostics',
  },
  {
    id: 'tg',
    name: 'Telangana (Hyderabad)',
    short: 'Telangana',
    region: 'South',
    fallbackX: 225,
    fallbackY: 465,
    heat: 0.78,
    partners: 2410,
    yoyGrowth: '+46%',
    coverage: 89,
    facilities: '2 USFDA Formulation Units',
    divisions: 'Anti-Infectives, Oncology, API',
  },
  {
    id: 'tn',
    name: 'Tamil Nadu (Chennai)',
    short: 'Tamil Nadu',
    region: 'South',
    fallbackX: 220,
    fallbackY: 590,
    heat: 0.72,
    partners: 2120,
    yoyGrowth: '+31%',
    coverage: 87,
    facilities: 'South Export Terminal',
    divisions: 'Cardiology, Vaccines',
  },
  {
    id: 'gj',
    name: 'Gujarat (Ahmedabad)',
    short: 'Gujarat',
    region: 'West',
    fallbackX: 90,
    fallbackY: 360,
    heat: 0.64,
    partners: 1650,
    yoyGrowth: '+29%',
    coverage: 84,
    facilities: '2 Sterile Manufacturing Lines',
    divisions: 'Anti-Infectives, Diagnostics',
  },
  {
    id: 'wb',
    name: 'West Bengal (Kolkata)',
    short: 'West Bengal',
    region: 'East',
    fallbackX: 390,
    fallbackY: 345,
    heat: 0.52,
    partners: 980,
    yoyGrowth: '+27%',
    coverage: 76,
    facilities: 'East Distribution Center',
    divisions: 'Vaccines, Anti-Infectives',
  },
  {
    id: 'kl',
    name: 'Kerala (Kochi)',
    short: 'Kerala',
    region: 'South',
    fallbackX: 165,
    fallbackY: 615,
    heat: 0.45,
    partners: 670,
    yoyGrowth: '+24%',
    coverage: 74,
    facilities: 'Specialty Diagnostics Node',
    divisions: 'Diagnostics, Cardiology',
  },
];

const HUB_BY_STATE_ID = Object.fromEntries(REGIONAL_HUBS.map((h) => [h.id, h]));

const SECONDARY_ACTIVE_STATES = new Set([
  'rj', 'up', 'mp', 'ap', 'pb', 'hr', 'or', 'br', 'ct', 'jh', 'as', 'ut', 'hp', 'ga',
]);

const CORRIDOR_SHARE = [
  { label: 'South India Corridor', pct: 41, partners: '8,380+' },
  { label: 'West India Corridor', pct: 32, partners: '5,900+' },
  { label: 'North India Corridor', pct: 18, partners: '2,940+' },
  { label: 'East India Corridor', pct: 9, partners: '980+' },
];

const cardVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 80, damping: 18 },
  },
};

export default function IndiaExpansionHeatmap() {
  const [selectedHub, setSelectedHub] = useState(REGIONAL_HUBS[0]);
  const [hubCoords, setHubCoords] = useState({});
  const pathRefs = useRef({});

  useLayoutEffect(() => {
    const nextCoords = {};
    for (const hub of REGIONAL_HUBS) {
      const el = pathRefs.current[hub.id];
      if (el && typeof el.getBBox === 'function') {
        const box = el.getBBox();
        if (box.width > 0 && box.height > 0) {
          nextCoords[hub.id] = {
            x: box.x + box.width / 2,
            y: box.y + box.height / 2,
          };
        }
      }
    }
    setHubCoords(nextCoords);
  }, []);

  const getCoord = (hub) =>
    hubCoords[hub.id] || { x: hub.fallbackX, y: hub.fallbackY };

  const hqCoord = getCoord(REGIONAL_HUBS[0]);

  return (
    <section className="bg-[#f8fafc] py-20 border-t border-slate-100">
      <motion.div
        className="max-w-7xl mx-auto px-6"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-80px' }}
        variants={{ visible: { transition: { staggerChildren: 0.08 } } }}
      >
        {/* Header */}
        <motion.div variants={cardVariants} className="text-center mb-14">
          <span className="inline-flex items-center gap-2 bg-sky-50 border border-sky-200 text-sky-700 text-xs font-semibold uppercase tracking-widest px-3 py-1 rounded-full mb-4">
            <Pulse size={14} weight="duotone" />
            Pan-India HeatSense Footprint
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0F2942] mb-4">
            Business Expansion Across India
          </h2>
          <p className="text-slate-500 max-w-2xl mx-auto leading-relaxed">
            Interactive regional density map illustrating Aetheris Biopharma&apos;s growth across 22 states, 18,200+ hospital &amp; pharmacy partners, and 8 flagship distribution hubs.
          </p>
        </motion.div>

        {/* Main Grid: Map + Expansion Intelligence */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Authentic India Map + HeatSense Overlay */}
          <motion.div
            variants={cardVariants}
            className="lg:col-span-7 bg-[#0F2942] rounded-2xl border border-[#1e4976] p-6 relative overflow-hidden flex flex-col justify-between shadow-sm"
          >
            {/* Subtle dot-grid texture */}
            <div
              className="absolute inset-0 opacity-10 pointer-events-none"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.4) 1px, transparent 0)',
                backgroundSize: '28px 28px',
              }}
            />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                  Live Density Telemetry
                </p>
                <p className="text-sm font-bold text-white">
                  Click or hover a hub to inspect regional expansion
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                22 States Active
              </span>
            </div>

            {/* Real India Map SVG (@svg-maps/india) */}
            <div className="relative z-10 flex items-center justify-center my-2">
              <svg
                viewBox={indiaMap.viewBox}
                className="w-full max-w-[440px] h-auto select-none"
                role="img"
                aria-label="HeatSense expansion map of India"
              >
                <defs>
                  <radialGradient id="heatHigh" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.85" />
                    <stop offset="45%" stopColor="#0ea5e9" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="heatMid" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.7" />
                    <stop offset="50%" stopColor="#0ea5e9" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* All 36 Indian States & UTs */}
                <g>
                  {indiaMap.locations.map((loc) => {
                    const hub = HUB_BY_STATE_ID[loc.id];
                    const isSelected = hub && selectedHub.id === hub.id;
                    const isSecondary = SECONDARY_ACTIVE_STATES.has(loc.id);

                    const fill = isSelected
                      ? '#0284c7'
                      : hub
                      ? '#1e4976'
                      : isSecondary
                      ? '#173859'
                      : '#122c46';

                    return (
                      <path
                        key={loc.id}
                        ref={(el) => {
                          if (el) pathRefs.current[loc.id] = el;
                        }}
                        d={loc.path}
                        fill={fill}
                        stroke="#38bdf8"
                        strokeOpacity={isSelected ? 0.85 : hub ? 0.45 : 0.22}
                        strokeWidth={isSelected ? 1.5 : 0.75}
                        onClick={() => hub && setSelectedHub(hub)}
                        onMouseEnter={() => hub && setSelectedHub(hub)}
                        className={hub ? 'cursor-pointer transition-colors duration-200' : ''}
                      >
                        <title>{loc.name}</title>
                      </path>
                    );
                  })}
                </g>

                {/* HeatSense Glow Zones */}
                <g className="pointer-events-none">
                  {REGIONAL_HUBS.map((hub) => {
                    const { x, y } = getCoord(hub);
                    const radius = 42 + hub.heat * 48;
                    return (
                      <circle
                        key={`heat-${hub.id}`}
                        cx={x}
                        cy={y}
                        r={radius}
                        fill={hub.heat >= 0.7 ? 'url(#heatHigh)' : 'url(#heatMid)'}
                      />
                    );
                  })}
                </g>

                {/* Connecting distribution arcs from HQ (Maharashtra) */}
                <g className="pointer-events-none">
                  {REGIONAL_HUBS.slice(1).map((hub) => {
                    const { x, y } = getCoord(hub);
                    return (
                      <line
                        key={`arc-${hub.id}`}
                        x1={hqCoord.x}
                        y1={hqCoord.y}
                        x2={x}
                        y2={y}
                        stroke="#38bdf8"
                        strokeOpacity={selectedHub.id === hub.id ? 0.65 : 0.2}
                        strokeWidth={selectedHub.id === hub.id ? 2 : 1}
                        strokeDasharray="4 4"
                      />
                    );
                  })}
                </g>

                {/* Interactive Hub Pins */}
                {REGIONAL_HUBS.map((hub) => {
                  const { x, y } = getCoord(hub);
                  const isSelected = selectedHub.id === hub.id;
                  return (
                    <g
                      key={hub.id}
                      onClick={() => setSelectedHub(hub)}
                      onMouseEnter={() => setSelectedHub(hub)}
                      className="cursor-pointer"
                    >
                      {isSelected && (
                        <circle
                          cx={x}
                          cy={y}
                          r={18}
                          fill="none"
                          stroke="#38bdf8"
                          strokeWidth="2"
                          strokeOpacity="0.85"
                        />
                      )}
                      <circle
                        cx={x}
                        cy={y}
                        r={isSelected ? 8 : 6}
                        fill={isSelected ? '#38bdf8' : '#ffffff'}
                        stroke="#0F2942"
                        strokeWidth="2.5"
                      />
                      <text
                        x={hub.id === 'kl' ? x - 12 : x + 12}
                        y={y + 4}
                        textAnchor={hub.id === 'kl' ? 'end' : 'start'}
                        fill={isSelected ? '#ffffff' : '#e2e8f0'}
                        fontSize={isSelected ? '14' : '12'}
                        fontWeight={isSelected ? '700' : '500'}
                        style={{ textShadow: '0 1px 4px rgba(15,41,66,0.95)' }}
                      >
                        {hub.short}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Heat Intensity Legend */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10 text-[11px] text-slate-300">
              <span>Partner Density Index:</span>
              <div className="flex items-center gap-2">
                <span>Emerging</span>
                <div className="w-28 h-2 rounded-full bg-gradient-to-r from-emerald-400/70 via-sky-400 to-sky-300" />
                <span className="text-white font-semibold">Flagship Hub</span>
              </div>
            </div>
          </motion.div>

          {/* Right: Selected Region Inspector + Expansion Metrics */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Selected Hub Card */}
            <motion.div
              variants={cardVariants}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6"
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 flex items-center justify-center shrink-0">
                    <MapPin size={22} weight="duotone" className="text-sky-600" />
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-600">
                      {selectedHub.region} India Hub
                    </span>
                    <h3 className="text-base font-bold text-[#0F2942]">
                      {selectedHub.name}
                    </h3>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                  <TrendUp size={12} weight="bold" />
                  {selectedHub.yoyGrowth} YoY
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <p className="text-[11px] text-slate-500">Active Partners</p>
                  <p className="text-xl font-bold text-[#0F2942]">
                    {selectedHub.partners.toLocaleString()}+
                  </p>
                </div>
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <p className="text-[11px] text-slate-500">District Coverage</p>
                  <p className="text-xl font-bold text-sky-600">
                    {selectedHub.coverage}%
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <Buildings size={15} className="text-sky-600 shrink-0" />
                  <span>
                    <strong className="text-[#0F2942]">Infrastructure:</strong>{' '}
                    {selectedHub.facilities}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Package size={15} className="text-sky-600 shrink-0" />
                  <span>
                    <strong className="text-[#0F2942]">Key Divisions:</strong>{' '}
                    {selectedHub.divisions}
                  </span>
                </div>
              </div>
            </motion.div>

            {/* National Expansion KPIs */}
            <motion.div
              variants={cardVariants}
              className="grid grid-cols-2 gap-4"
            >
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                <p className="text-xs text-slate-500 mb-1">Total Active Partners</p>
                <p className="text-2xl font-bold text-[#0F2942]">
                  <AnimatedCounter to={18200} suffix="+" />
                </p>
                <p className="text-[11px] text-emerald-600 font-medium mt-0.5">
                  +4,800 added since 2024
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                <p className="text-xs text-slate-500 mb-1">Cold-Chain SLA</p>
                <p className="text-2xl font-bold text-[#0F2942]">
                  <AnimatedCounter to={94} suffix="%" />
                </p>
                <p className="text-[11px] text-sky-600 font-medium mt-0.5 inline-flex items-center gap-1">
                  <CheckCircle size={12} weight="fill" />
                  24–48h metro fulfillment
                </p>
              </div>
            </motion.div>

            {/* Corridor Share Breakdown */}
            <motion.div
              variants={cardVariants}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5"
            >
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F2942] mb-3">
                Regional Distribution Share
              </h4>
              <div className="space-y-3">
                {CORRIDOR_SHARE.map((c) => (
                  <div key={c.label}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700">{c.label}</span>
                      <span className="text-slate-500">
                        <strong className="text-[#0F2942]">{c.partners}</strong> · {c.pct}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#0F2942] to-sky-500 rounded-full"
                        style={{ width: `${c.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
