const API_BASE = import.meta.env.VITE_API_BASE || '/api';

function toQuery(params = {}) {
  return Object.entries(params)
    .filter(([, v]) => v !== '' && v !== null && v !== undefined)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    credentials: 'same-origin',
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const error = new Error(body?.error || `Request failed ${res.status}`);
    error.status = res.status;
    throw error;
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  health: () => request('/health'),
  currentUser: () => request('/auth/session'),
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  changePassword: (body) => request('/auth/password', { method: 'POST', body: JSON.stringify(body) }),
  users: () => request('/auth/users'),
  createUser: (body) => request('/auth/users', { method: 'POST', body: JSON.stringify(body) }),
  audit: (params) => request(`/auth/audit?${toQuery(params)}`),
  dimensions: () => request('/dimensions'),
  kpis: (params) => request(`/analytics/kpis?${toQuery(params)}`),
  byDate: (params) => request(`/analytics/by-date?${toQuery(params)}`),
  byCategory: (params) => request(`/analytics/by-category?${toQuery(params)}`),
  byChannel: (params) => request(`/analytics/by-channel?${toQuery(params)}`),
  transactions: (params) => request(`/transactions?${toQuery(params)}`),
  createTransaction: (body) => request('/transactions', {
    method: 'POST',
    body: JSON.stringify(body),
  }),
  schemaMetadata: () => request('/schema-metadata'),
};