import { useCallback, useEffect, useState } from 'react';

export const BASE = import.meta.env.VITE_API_URL || '';
export const asset = (u) => (!u ? '' : u.startsWith('http') ? u : BASE + u);

export const getToken = () => localStorage.getItem('token');
export const setToken = (t) => (t ? localStorage.setItem('token', t) : localStorage.removeItem('token'));

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + '/api' + path, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// const { data, error, loading, reload } = useApi('/ngos'); pass null to skip
export function useApi(path) {
  const [state, set] = useState({ data: null, error: null, loading: Boolean(path) });
  const load = useCallback(() => {
    if (!path) return;
    set((s) => ({ ...s, loading: true }));
    api(path).then((data) => set({ data, error: null, loading: false }))
      .catch((e) => set({ data: null, error: e.message, loading: false }));
  }, [path]);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}

// Anonymous page-view counter (random id kept in this browser)
export function track(path, ngoId) {
  try {
    let id = localStorage.getItem('visitor_id');
    if (!id) { id = crypto.randomUUID(); localStorage.setItem('visitor_id', id); }
    fetch(BASE + '/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitor_id: id, path, ngo_id: ngoId }) }).catch(() => {});
  } catch { /* ignore */ }
}
