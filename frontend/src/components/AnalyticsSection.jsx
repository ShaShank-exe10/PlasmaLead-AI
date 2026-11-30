import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import { SALES_REPS } from '../data/sampleData';

const TERRITORIES = ['Bengaluru', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Chennai'];
const FUNNEL_COLORS = ['#0F2942', '#1a3a5c', '#1e4976', '#0ea5e9', '#38bdf8'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-100 shadow-lg rounded-xl px-4 py-3 text-sm">
      <p className="font-semibold text-slate-800 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color || p.fill }} className="text-xs">
          {p.name}: <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  );
};

export default function AnalyticsSection({ leads }) {
  // Rep workload from live leads
  const repWorkload = SALES_REPS.map(r => ({
    name: r.name.split(' ')[0],
    leads: leads.filter(l => l.assignedRepId === r.id).length,
    capacity: 10,
  }));

  const territoryData = TERRITORIES.map(t => ({
    territory: t,
    leads: leads.filter(l => l.territory === t).length,
    converted: leads.filter(l => l.territory === t && l.status === 'Accepted').length,
  }));

  const totalLeads = leads.length || 1;
  const funnelData = [
    { stage: 'Total Inquiries', value: leads.length },
    { stage: 'AI Scored (≥65)', value: leads.filter(l => l.aiScore >= 65).length },
    { stage: 'Approved', value: leads.filter(l => l.approvalStatus === 'Approved').length },
    { stage: 'Hot / Qualified', value: leads.filter(l => ['Hot Lead', 'Qualified', 'Accepted'].includes(l.status)).length },
    { stage: 'Accepted / Engaged', value: leads.filter(l => l.status === 'Accepted').length },
  ];

  const sourceCounts = {};
  for (const l of leads) {
    const src = l.leadSource || 'Website Enquiry';
    sourceCounts[src] = (sourceCounts[src] || 0) + 1;
  }
  const sourceDist = Object.entries(sourceCounts)
    .map(([source, count]) => ({ source, count }))
    .sort((a, b) => b.count - a.count);

  const riskDist = [
    { risk: 'Low', count: leads.filter(l => l.opportunityRiskLevel === 'Low').length, color: '#10b981' },
    { risk: 'Medium', count: leads.filter(l => (l.opportunityRiskLevel || 'Medium') === 'Medium').length, color: '#f59e0b' },
    { risk: 'High', count: leads.filter(l => l.opportunityRiskLevel === 'High').length, color: '#f97316' },
    { risk: 'Critical', count: leads.filter(l => l.opportunityRiskLevel === 'Critical').length, color: '#ef4444' },
  ];

  return (
    <div className="space-y-6 mt-6">
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Territory Performance */}
      <div className="lg:col-span-1 bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <h3 className="font-bold text-slate-800 text-sm mb-1">Territory Performance</h3>
        <p className="text-slate-400 text-xs mb-4">Leads & Conversion by Region</p>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={territoryData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <XAxis dataKey="territory" tick={{ fontSize: 10 }} tickLine={false} axisLine={false}
              tickFormatter={v => v.split(' ')[0]} />
            <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="leads" name="Leads" fill="#0F2942" radius={[4,4,0,0]} />
            <Bar dataKey="converted" name="Converted" fill="#0ea5e9" radius={[4,4,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Conversion Funnel */}
      <div className="lg:col-span-1 bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <h3 className="font-bold text-slate-800 text-sm mb-1">Conversion Funnel</h3>
        <p className="text-slate-400 text-xs mb-4">Lead-to-Close Pipeline</p>
        <div className="space-y-2">
          {funnelData.map((f, i) => (
            <div key={f.stage}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">{f.stage}</span>
                <span className="font-semibold text-slate-800">{f.value}</span>
              </div>
              <div className="h-5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${(f.value / totalLeads) * 100}%`,
                    backgroundColor: FUNNEL_COLORS[i] || '#0F2942',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Rep Workload */}
      <div className="lg:col-span-1 bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <h3 className="font-bold text-slate-800 text-sm mb-1">Rep Workload</h3>
        <p className="text-slate-400 text-xs mb-4">Active Leads per Sales Rep</p>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={repWorkload} layout="vertical" margin={{ top: 0, right: 8, left: 10, bottom: 0 }}>
            <XAxis type="number" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} domain={[0, 12]} />
            <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={50} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="leads" name="Active Leads" radius={[0,4,4,0]}>
              {repWorkload.map((r, i) => (
                <Cell key={i} fill={r.leads >= 7 ? '#ef4444' : r.leads >= 5 ? '#f59e0b' : '#10b981'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="flex gap-3 mt-3 text-xs text-slate-500">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-emerald-500 inline-block"/>Low</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-amber-500 inline-block"/>Medium</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-red-500 inline-block"/>High</span>
        </div>
      </div>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Lead Source Distribution */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <h3 className="font-bold text-slate-800 text-sm mb-1">Lead Source Distribution</h3>
        <p className="text-slate-400 text-xs mb-4">Multichannel Capture Breakdown</p>
        <div className="space-y-2.5">
          {sourceDist.map((item) => (
            <div key={item.source}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">{item.source}</span>
                <span className="font-semibold text-[#0F2942]">{item.count}</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0F2942] rounded-full"
                  style={{ width: `${(item.count / totalLeads) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Conversion Risk & Stalled Overview */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <h3 className="font-bold text-slate-800 text-sm mb-1">Opportunity Risk &amp; Conversion Distribution</h3>
        <p className="text-slate-400 text-xs mb-4">
          Heuristic risk segmentation · {leads.filter(l => Boolean(l.stalledReason)).length} stalled
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          {riskDist.map((r) => (
            <div key={r.risk} className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-center">
              <p className="text-[11px] text-slate-500">{r.risk} Risk</p>
              <p className="text-xl font-bold mt-0.5" style={{ color: r.color }}>
                {r.count}
              </p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-2">
            <p className="text-emerald-700">High (70-95%)</p>
            <p className="font-bold text-emerald-800">
              {leads.filter(l => (l.conversionLikelihood ?? 0) >= 70).length}
            </p>
          </div>
          <div className="bg-sky-50 border border-sky-100 rounded-lg p-2">
            <p className="text-sky-700">Moderate (45-69%)</p>
            <p className="font-bold text-sky-800">
              {leads.filter(l => (l.conversionLikelihood ?? 0) >= 45 && (l.conversionLikelihood ?? 0) < 70).length}
            </p>
          </div>
          <div className="bg-amber-50 border border-amber-100 rounded-lg p-2">
            <p className="text-amber-700">At-Risk (&lt;45%)</p>
            <p className="font-bold text-amber-800">
              {leads.filter(l => (l.conversionLikelihood ?? 0) < 45).length}
            </p>
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}
