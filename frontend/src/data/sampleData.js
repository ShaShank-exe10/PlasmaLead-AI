// ─── Sales Reps ─────────────────────────────────────────────────────────────
export const SALES_REPS = [
  { id: 'r1', name: 'Priya Nair',      territory: 'Bengaluru', specialty: ['Oncology','Cardiology'],      activeLeads: 4, avatar: 'PN' },
  { id: 'r2', name: 'Arjun Mehta',     territory: 'Mumbai',    specialty: ['Anti-Infectives','Vaccines'],  activeLeads: 6, avatar: 'AM' },
  { id: 'r3', name: 'Sneha Reddy',     territory: 'Hyderabad', specialty: ['Diagnostics','Oncology'],     activeLeads: 3, avatar: 'SR' },
  { id: 'r4', name: 'Ravi Krishnan',   territory: 'Delhi NCR', specialty: ['Cardiology','Anti-Infectives'],activeLeads: 5, avatar: 'RK' },
  { id: 'r5', name: 'Divya Sharma',    territory: 'Chennai',   specialty: ['Vaccines','Diagnostics'],     activeLeads: 2, avatar: 'DS' },
];

// ─── Therapeutic Areas ───────────────────────────────────────────────────────
export const THERAPEUTIC_AREAS = ['All','Oncology','Cardiology','Diagnostics','Anti-Infectives','Vaccines'];

// ─── Product Catalog ─────────────────────────────────────────────────────────
export const PRODUCTS = [
  {
    id: 'p1', area: 'Oncology', name: 'OncoPrime-X', formulation: 'Targeted Kinase Inhibitor 200mg Caps',
    description: 'First-line targeted therapy for NSCLC & breast cancer with proven PFS improvement in Phase III trials.',
    moq: '500 units/month', tag: 'Premium Oncology'
  },
  {
    id: 'p2', area: 'Oncology', name: 'CycloMed-R', formulation: 'Rituximab Biosimilar 500mg IV',
    description: 'WHO-prequalified biosimilar for B-cell lymphoma and CLL with 94% biosimilarity profile.',
    moq: '50 vials/month', tag: 'Biosimilar'
  },
  {
    id: 'p3', area: 'Cardiology', name: 'CardioShield-AF', formulation: 'Apixaban 5mg Tablets',
    description: 'Oral anticoagulant for AF stroke prevention. USFDA-approved with real-world safety data across 1M+ patients.',
    moq: '10,000 tabs/month', tag: 'Flagship Cardio'
  },
  {
    id: 'p4', area: 'Cardiology', name: 'StatinForce-H', formulation: 'Rosuvastatin 20mg + Ezetimibe 10mg',
    description: 'Fixed-dose combination for refractory dyslipidemia. 42% LDL reduction in 8 weeks.',
    moq: '5,000 tabs/month', tag: 'FDC'
  },
  {
    id: 'p5', area: 'Diagnostics', name: 'RapidPath-CRP', formulation: 'hs-CRP Rapid Test Kit',
    description: 'Point-of-care high-sensitivity CRP test with 15-min result time. NABL-accredited quality.',
    moq: '200 kits/month', tag: 'Point of Care'
  },
  {
    id: 'p6', area: 'Diagnostics', name: 'GlycoScan-HbA1c', formulation: 'HbA1c Immunoturbidimetric Kit',
    description: 'Lab-grade HbA1c assay for diabetic monitoring. Compatible with 95% of auto-analyzers.',
    moq: '300 kits/month', tag: 'Glycemic'
  },
  {
    id: 'p7', area: 'Anti-Infectives', name: 'BetaShield-C', formulation: 'Ceftriaxone 1g IV/IM',
    description: 'Broad-spectrum cephalosporin for hospital-acquired infections. WHO-GMP certified.',
    moq: '1,000 vials/month', tag: 'Hospital Formulary'
  },
  {
    id: 'p8', area: 'Anti-Infectives', name: 'FlucoZen-150', formulation: 'Fluconazole 150mg Capsules',
    description: 'Antifungal for candidiasis and cryptococcal infections. Cold-chain independent formulation.',
    moq: '5,000 caps/month', tag: 'Antifungal'
  },
  {
    id: 'p9', area: 'Vaccines', name: 'RotaGuard-V', formulation: 'Rotavirus Vaccine Oral 1.5mL',
    description: 'Live attenuated pentavalent rotavirus vaccine. Immunogenicity >96% in Indian infant population.',
    moq: '500 doses/month', tag: 'Paediatric'
  },
  {
    id: 'p10', area: 'Vaccines', name: 'PneumoSure-13', formulation: '13-valent Pneumococcal Conjugate Vaccine',
    description: 'Broad-coverage PCV for children and immunocompromised adults. UNICEF-approved supplier.',
    moq: '300 doses/month', tag: 'High-Impact'
  },
];

// ─── Sample Leads ─────────────────────────────────────────────────────────────
export const INITIAL_LEADS = [
  {
    id: 'l1', orgName: 'Apollo Hospitals Bengaluru', orgType: 'Hospital',
    therapeuticArea: 'Oncology', productInterest: 'OncoPrime-X',
    orderPotential: '₹25L+/month', intent: 'Bulk Quotation',
    territory: 'Bengaluru', email: 'procurement@apolloblr.in', phone: '9900112233',
    aiScore: 94, assignedRepId: 'r1',
    status: 'Hot Lead',
    aiReason: 'Tier-1 hospital with active oncology dept. High order potential. Territory match.',
    submittedAt: '2026-11-28T09:15:00Z', consent: true,
    scoreBreakdown: {
      orgType: 20, productInterest: 18, businessPotential: 20, engagement: 15,
      intent: 12, territory: 5, history: 4
    }
  },
  {
    id: 'l2', orgName: 'Medanta Heart Institute Mumbai', orgType: 'Hospital',
    therapeuticArea: 'Cardiology', productInterest: 'CardioShield-AF',
    orderPotential: '₹15L–25L/month', intent: 'Demo Request',
    territory: 'Mumbai', email: 'leads@medanta-mum.com', phone: '9833445566',
    aiScore: 87, assignedRepId: 'r2',
    status: 'Qualified',
    aiReason: 'Specialized cardiology institute. Product-specialty alignment is excellent.',
    submittedAt: '2026-11-28T11:30:00Z', consent: true,
    scoreBreakdown: {
      orgType: 18, productInterest: 18, businessPotential: 16, engagement: 14,
      intent: 10, territory: 7, history: 4
    }
  },
  {
    id: 'l3', orgName: 'Thyrocare Diagnostics Hyderabad', orgType: 'Diagnostic Lab',
    therapeuticArea: 'Diagnostics', productInterest: 'GlycoScan-HbA1c',
    orderPotential: '₹5L–15L/month', intent: 'Product Inquiry',
    territory: 'Hyderabad', email: 'ops@thyrocare-hyd.com', phone: '9866778899',
    aiScore: 72, assignedRepId: 'r3',
    status: 'In Review',
    aiReason: 'Established diagnostic chain. Moderate order size but high volume potential.',
    submittedAt: '2026-11-29T08:00:00Z', consent: true,
    scoreBreakdown: {
      orgType: 14, productInterest: 16, businessPotential: 12, engagement: 10,
      intent: 8, territory: 7, history: 5
    }
  },
  {
    id: 'l4', orgName: 'Dr. Lal PathLabs Delhi', orgType: 'Diagnostic Lab',
    therapeuticArea: 'Diagnostics', productInterest: 'RapidPath-CRP',
    orderPotential: '₹5L–15L/month', intent: 'Bulk Quotation',
    territory: 'Delhi NCR', email: 'b2b@lalpath-del.com', phone: '9811223344',
    aiScore: 68, assignedRepId: 'r4',
    status: 'Qualified',
    aiReason: 'High-volume lab chain. Bulk quotation intent signals real purchasing authority.',
    submittedAt: '2026-11-29T10:45:00Z', consent: true,
    scoreBreakdown: {
      orgType: 14, productInterest: 14, businessPotential: 12, engagement: 8,
      intent: 10, territory: 6, history: 4
    }
  },
  {
    id: 'l5', orgName: 'Chennai Immunization Center', orgType: 'Clinic',
    therapeuticArea: 'Vaccines', productInterest: 'RotaGuard-V',
    orderPotential: '< ₹5L/month', intent: 'Product Inquiry',
    territory: 'Chennai', email: 'admin@cic-chennai.in', phone: '9444556677',
    aiScore: 55, assignedRepId: 'r5',
    status: 'Pending',
    aiReason: 'Niche immunization clinic. Low immediate potential but strong future LTV.',
    submittedAt: '2026-11-30T07:30:00Z', consent: true,
    scoreBreakdown: {
      orgType: 10, productInterest: 12, businessPotential: 8, engagement: 8,
      intent: 7, territory: 6, history: 4
    }
  },
  {
    id: 'l6', orgName: 'HealthPlus Pharmacy Network', orgType: 'Distributor',
    therapeuticArea: 'Anti-Infectives', productInterest: 'BetaShield-C',
    orderPotential: '₹25L+/month', intent: 'Bulk Quotation',
    territory: 'Mumbai', email: 'procurement@healthplus.in', phone: '9820334455',
    aiScore: 81, assignedRepId: 'r2',
    status: 'Hot Lead',
    aiReason: 'Large distributor with pan-India reach. Bulk quotation for flagship product.',
    submittedAt: '2026-11-30T09:00:00Z', consent: true,
    scoreBreakdown: {
      orgType: 16, productInterest: 15, businessPotential: 20, engagement: 12,
      intent: 10, territory: 5, history: 3
    }
  },
];

// ─── AI Scoring Engine ────────────────────────────────────────────────────────
export function computeAIScore(formData) {
  const orgTypeScore   = { 'Hospital': 20, 'Diagnostic Lab': 14, 'Distributor': 16, 'Clinic': 10, 'HCP': 8 };
  const intentScore    = { 'Bulk Quotation': 12, 'Demo Request': 10, 'Product Inquiry': 7 };
  const potentialScore = { '₹25L+/month': 20, '₹15L–25L/month': 16, '₹5L–15L/month': 12, '< ₹5L/month': 6 };
  const areaScore      = { 'Oncology': 18, 'Cardiology': 18, 'Vaccines': 14, 'Anti-Infectives': 14, 'Diagnostics': 12 };

  const s = {
    orgType:          orgTypeScore[formData.orgType]        || 8,
    productInterest:  areaScore[formData.therapeuticArea]   || 10,
    businessPotential: potentialScore[formData.orderPotential] || 6,
    engagement:       Math.floor(Math.random() * 6) + 10,
    intent:           intentScore[formData.intent]           || 7,
    territory:        formData.territory ? 7 : 4,
    history:          3,
  };

  const total = Object.values(s).reduce((a, b) => a + b, 0);
  return { score: Math.min(total, 100), breakdown: s };
}

// ─── Auto-assign Rep ─────────────────────────────────────────────────────────
export function assignRep(formData, reps) {
  const territoryMatches = reps.filter(r => r.territory === formData.territory);
  const pool = territoryMatches.length > 0 ? territoryMatches : reps;
  const areaMatches = pool.filter(r => r.specialty.includes(formData.therapeuticArea));
  const candidates = areaMatches.length > 0 ? areaMatches : pool;
  return candidates.reduce((best, r) => r.activeLeads < best.activeLeads ? r : best, candidates[0]);
}

// ─── AI Reason Generator ─────────────────────────────────────────────────────
export function generateAIReason(formData, score) {
  if (score >= 85) return `High-value ${formData.orgType} with strong ${formData.therapeuticArea} alignment. ${formData.intent} signals genuine purchasing authority.`;
  if (score >= 70) return `Qualified ${formData.orgType} with solid product-specialty fit. ${formData.intent} indicates active evaluation stage.`;
  if (score >= 55) return `Moderate-potential ${formData.orgType}. Territory match confirmed. Nurture recommended before escalation.`;
  return `Early-stage inquiry from ${formData.orgType}. Low immediate potential; long-term relationship opportunity.`;
}

// ─── Next Best Action ─────────────────────────────────────────────────────────
export function getNextBestAction(lead) {
  if (lead.aiScore >= 85) return 'Schedule an Executive Discovery Call within 48 hours. Prepare custom bulk pricing deck.';
  if (lead.aiScore >= 70) return 'Send personalized product dossier + arrange a 30-min virtual demo within 72 hours.';
  if (lead.aiScore >= 55) return 'Enroll in a 2-week nurture email sequence. Share relevant clinical studies.';
  return 'Add to monthly newsletter drip. Flag for quarterly re-qualification.';
}

// ─── Email Draft Generator ────────────────────────────────────────────────────
export function generateEmailDraft(lead, rep) {
  return `Subject: Aetheris Biopharma — Personalized ${lead.productInterest} Proposal for ${lead.orgName}

Dear Procurement Team,

I'm ${rep?.name || 'your dedicated PharmaLead representative'}, Regional Manager – ${lead.territory} at Aetheris Biopharma.

Following your recent inquiry regarding **${lead.productInterest}** (${lead.therapeuticArea}), I'd like to personally reach out to discuss how we can support ${lead.orgName}'s clinical and procurement objectives.

**Why Aetheris for ${lead.therapeuticArea}?**
• WHO-GMP & USFDA certified manufacturing
• Dedicated Key Account Manager for your region
• Flexible MOQ structures tailored to your volume needs
• Real-world clinical evidence & pharmacovigilance support

I'd love to schedule a focused 30-minute call at your convenience to present our latest ${lead.therapeuticArea} portfolio and discuss custom pricing for your estimated volume of ${lead.orderPotential}.

📅 Book a slot: https://calendly.com/aetheris-${lead.territory.toLowerCase().replace(/ /g,'')}
📧 Reach me: ${rep?.name?.toLowerCase().replace(' ','.') || 'sales'}@aetheris-biopharma.com

Warm regards,
${rep?.name || 'PharmaLead AI'}
Territory Manager – ${lead.territory}
Aetheris Biopharma | PharmaLead AI Division

---
This communication is for professional B2B use only. Data processed under Aetheris Privacy Policy.`;
}

// ─── Territory Analytics ──────────────────────────────────────────────────────
export const TERRITORY_DATA = [
  { territory: 'Bengaluru', leads: 12, converted: 7, revenue: 24.5 },
  { territory: 'Mumbai',    leads: 15, converted: 9, revenue: 31.2 },
  { territory: 'Delhi NCR', leads: 10, converted: 5, revenue: 18.7 },
  { territory: 'Hyderabad', leads: 8,  converted: 4, revenue: 14.1 },
  { territory: 'Chennai',   leads: 6,  converted: 2, revenue: 8.4  },
];

export const FUNNEL_DATA = [
  { stage: 'Leads Captured', value: 51 },
  { stage: 'Qualified',      value: 34 },
  { stage: 'In Review',      value: 22 },
  { stage: 'Proposal Sent',  value: 15 },
  { stage: 'Converted',      value: 8  },
];
