import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [profile, setProfile] = useState(null); // { user, ngo }
  const [follows, setFollows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);

  const clear = () => { setToken(null); setProfile(null); setFollows([]); };

  const refresh = useCallback(async () => {
    if (!getToken()) { setProfile(null); setFollows([]); return; }
    try {
      setProfile(await api('/me'));
      setFollows(await api('/me/follows'));
    } catch { clear(); }
  }, []);

  useEffect(() => { refresh().finally(() => setLoading(false)); }, [refresh]);

  const login = async (email, password) => {
    const r = await api('/auth/login', { method: 'POST', body: { email, password } });
    setToken(r.token);
    await refresh();
  };

  // form: { role, name, email, password, ngo?: { name, category_slug, area, phone, website, address, description } }
  const register = async (form) => {
    const r = await api('/auth/register', { method: 'POST', body: form });
    setToken(r.token);
    await refresh();
    return r; // r.ngo_id is the new NGO's id when an NGO registered
  };

  const toggleFollow = async (ngoId) => {
    const on = follows.includes(ngoId);
    await api(`/ngos/${ngoId}/follow`, { method: on ? 'DELETE' : 'POST' });
    setFollows(on ? follows.filter((x) => x !== ngoId) : [...follows, ngoId]);
  };

  const value = {
    profile, follows, loading, authOpen,
    openAuth: () => setAuthOpen(true), closeAuth: () => setAuthOpen(false),
    login, register, logout: clear, toggleFollow, refresh,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
