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
    ...options,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `Request failed ${res.status}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  health: () => request('/health'),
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