import { useState } from 'react';
import { motion } from 'motion/react';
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
    id: 'maharashtra',
    name: 'Maharashtra (Mumbai & Pune)',
    region: 'West',
    x: 168,
    y: 325,
    heat: 1.0,
    partners: 4250,
    yoyGrowth: '+42%',
    coverage: 98,
    facilities: '3 WHO-GMP Plants · HQ',
    divisions: 'Oncology, Cardiology, Anti-Infectives',
  },
  {
    id: 'karnataka',
    name: 'Karnataka (Bengaluru)',
    region: 'South',
    x: 185,
    y: 420,
    heat: 0.88,
    partners: 3180,
    yoyGrowth: '+38%',
    coverage: 94,
    facilities: '2 R&D Labs · AI Hub',
    divisions: 'Oncology, Diagnostics, Precision Med',
  },
  {
    id: 'delhi',
    name: 'Delhi NCR',
    region: 'North',
    x: 195,
    y: 165,
    heat: 0.84,
    partners: 2940,
    yoyGrowth: '+35%',
    coverage: 91,
    facilities: 'North Cold-Chain Hub',
    divisions: 'Vaccines, Cardiology, Diagnostics',
  },
  {
    id: 'telangana',
    name: 'Telangana (Hyderabad)',
    region: 'South',
    x: 222,
    y: 365,
    heat: 0.78,
    partners: 2410,
    yoyGrowth: '+46%',
    coverage: 89,
    facilities: '2 USFDA Formulation Units',
    divisions: 'Anti-Infectives, Oncology, API',
  },
  {
    id: 'tamilnadu',
    name: 'Tamil Nadu (Chennai)',
    region: 'South',
    x: 230,
    y: 455,
    heat: 0.72,
    partners: 2120,
    yoyGrowth: '+31%',
    coverage: 87,
    facilities: 'South Export Terminal',
    divisions: 'Cardiology, Vaccines',
  },
  {
    id: 'gujarat',
    name: 'Gujarat (Ahmedabad)',
    region: 'West',
    x: 122,
    y: 265,
    heat: 0.64,
    partners: 1650,
    yoyGrowth: '+29%',
    coverage: 84,
    facilities: '2 Sterile Manufacturing Lines',
    divisions: 'Anti-Infectives, Diagnostics',
  },
  {
    id: 'westbengal',
    name: 'West Bengal (Kolkata)',
    region: 'East',
    x: 342,
    y: 275,
    heat: 0.52,
    partners: 980,
    yoyGrowth: '+27%',
    coverage: 76,
    facilities: 'East Distribution Center',
    divisions: 'Vaccines, Anti-Infectives',
  },
  {
    id: 'kerala',
    name: 'Kerala (Kochi)',
    region: 'South',
    x: 186,
    y: 482,
    heat: 0.45,
    partners: 670,
    yoyGrowth: '+24%',
    coverage: 74,
    facilities: 'Specialty Diagnostics Node',
    divisions: 'Diagnostics, Cardiology',
  },
];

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
          {/* Left: HeatSense India Map */}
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

            {/* India SVG + HeatSense Blobs */}
            <div className="relative z-10 flex items-center justify-center my-2">
              <svg
                viewBox="0 0 460 530"
                className="w-full max-w-[430px] h-auto select-none"
                role="img"
                aria-label="HeatSense expansion map of India"
              >
                <defs>
                  <radialGradient id="heatHigh" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.85" />
                    <stop offset="45%" stopColor="#0ea5e9" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="heatMid" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.7" />
                    <stop offset="50%" stopColor="#0ea5e9" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Stylized India Geographic Silhouette */}
                <path
                  d="M195 28 L228 42 L242 66 L232 90 L255 112 L250 135 L278 158 L318 175 L348 172 L374 152 L404 166 L418 194 L394 212 L386 238 L368 230 L358 265 L350 296 L325 316 L296 346 L266 378 L248 416 L236 456 L216 498 L194 508 L178 482 L166 446 L154 398 L142 350 L128 312 L94 282 L82 254 L106 238 L92 212 L116 178 L142 148 L158 110 L152 76 L172 48 Z"
                  fill="#1a3a5c"
                  stroke="#38bdf8"
                  strokeOpacity="0.35"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />

                {/* Subtle inner state/corridor grid lines */}
                <path
                  d="M142 195 Q220 215 335 205 M128 312 Q225 300 325 316 M166 405 Q210 398 258 408 M200 105 L205 495"
                  fill="none"
                  stroke="#38bdf8"
                  strokeOpacity="0.12"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />

                {/* HeatSense Glow Zones */}
                {REGIONAL_HUBS.map((hub) => {
                  const radius = 34 + hub.heat * 36;
                  return (
                    <circle
                      key={`heat-${hub.id}`}
                      cx={hub.x}
                      cy={hub.y}
                      r={radius}
                      fill={hub.heat >= 0.7 ? 'url(#heatHigh)' : 'url(#heatMid)'}
                    />
                  );
                })}

                {/* Connecting distribution arcs from HQ (Maharashtra) */}
                {REGIONAL_HUBS.slice(1).map((hub) => (
                  <line
                    key={`arc-${hub.id}`}
                    x1={REGIONAL_HUBS[0].x}
                    y1={REGIONAL_HUBS[0].y}
                    x2={hub.x}
                    y2={hub.y}
                    stroke="#38bdf8"
                    strokeOpacity={selectedHub.id === hub.id ? 0.55 : 0.18}
                    strokeWidth={selectedHub.id === hub.id ? 1.75 : 1}
                    strokeDasharray="3 4"
                  />
                ))}

                {/* Interactive Hub Pins */}
                {REGIONAL_HUBS.map((hub) => {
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
                          cx={hub.x}
                          cy={hub.y}
                          r={16}
                          fill="none"
                          stroke="#38bdf8"
                          strokeWidth="1.5"
                          strokeOpacity="0.7"
                        />
                      )}
                      <circle
                        cx={hub.x}
                        cy={hub.y}
                        r={isSelected ? 7.5 : 5.5}
                        fill={isSelected ? '#38bdf8' : '#ffffff'}
                        stroke="#0F2942"
                        strokeWidth="2"
                      />
                      <text
                        x={hub.x + 10}
                        y={hub.y + 4}
                        fill={isSelected ? '#ffffff' : '#cbd5e1'}
                        fontSize={isSelected ? '11' : '10'}
                        fontWeight={isSelected ? '700' : '500'}
                      >
                        {hub.name.split(' (')[0]}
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
