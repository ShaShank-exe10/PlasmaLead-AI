const API_BASE = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api').replace(/\/+$/, '');

let authToken = null;
try {
  const saved = sessionStorage.getItem('pharmalead_exec_session');
  if (saved) authToken = JSON.parse(saved)?.token || null;
} catch {
  // ignore storage errors
}

export function setAuthToken(token) {
  authToken = token || null;
}

async function request(path, options = {}) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const authHeader = authToken ? { Authorization: `Bearer ${authToken}` } : {};
  const hasBody = options.body !== undefined && options.body !== null;
  const contentTypeHeader = hasBody ? { 'Content-Type': 'application/json' } : {};
  const res = await fetch(`${API_BASE}${normalizedPath}`, {
    ...options,
    headers: {
      ...contentTypeHeader,
      ...authHeader,
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(
      typeof data?.detail === 'string'
        ? data.detail
        : data?.detail?.message || `Request failed (${res.status})`
    );
    err.status = res.status;
    err.detail = data?.detail;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request('/health'),
  getReps: () => request('/reps'),
  getLeads: () => request('/leads'),
  createLead: (payload) =>
    request('/leads', { method: 'POST', body: JSON.stringify(payload) }),
  approveLead: (id) =>
    request(`/leads/${id}/approve`, { method: 'POST' }),
  updateLead: (id, payload) =>
    request(`/leads/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  getNotifications: () => request('/notifications'),
  markNotificationRead: (id) =>
    request(`/notifications/${id}/read`, { method: 'POST' }),
  extractLead: (text) =>
    request('/ai/extract', { method: 'POST', body: JSON.stringify({ text }) }),
  getLeadBrief: (id) =>
    request(`/leads/${id}/brief`, { method: 'POST' }),
  getLeadRecommendation: (id) =>
    request(`/leads/${id}/recommendation`),
  reassignLead: (id, repId, reason = '') =>
    request(`/leads/${id}/reassign`, {
      method: 'POST',
      body: JSON.stringify({ repId, reason }),
    }),
  importLeadsCsv: (payload) =>
    request('/leads/import-csv', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getCsvTemplateUrl: () => `${API_BASE}/leads/import-template`,
  recordInteraction: (id, payload) =>
    request(`/leads/${id}/interactions`, { method: 'POST', body: JSON.stringify(payload) }),
  getAnalytics: () => request('/analytics'),
  loginExecutive: (email, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  demoLoginExecutive: () =>
    request('/auth/demo-login', {
      method: 'POST',
    }),
};
