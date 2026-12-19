import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApi } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

export default function AuthModal() {
  const { closeAuth, login, register } = useAuth();
  const { data: cats } = useApi('/categories');
  const nav = useNavigate();
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ role: 'user', name: '', email: '', password: '', ngoName: '', category_slug: 'child-welfare', area: '', phone: '', website: '', address: '', description: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const isNgo = f.role === 'ngo';

  const submit = async () => {
    setError(''); setBusy(true);
    try {
      if (mode === 'login') await login(f.email, f.password);
      else {
        const r = await register({ role: f.role, name: f.name, email: f.email, password: f.password,
          ngo: isNgo ? { name: f.ngoName, category_slug: f.category_slug, area: f.area, phone: f.phone, website: f.website, address: f.address, description: f.description } : undefined });
        if (r.ngo_id) nav(`/ngo/${r.ngo_id}`); // show the NGO its new public page
      }
      closeAuth();
    } catch (e) { setError(e.message); }
    setBusy(false);
  };

  return (
    <div className="ov" onClick={closeAuth}>
      <div className="pan" role="dialog" aria-label="Sign in" onClick={(e) => e.stopPropagation()}>
        <button className="x" onClick={closeAuth}>Close</button>
        <h2>{mode === 'login' ? 'Sign in' : 'Create an account'}</h2>
        {mode === 'register' && (
          <>
            <label>I am
              <select className="in" value={f.role} onChange={set('role')}>
                <option value="user">A person who wants to help or find an NGO</option>
                <option value="ngo">An NGO in Mumbai</option>
              </select>
            </label>
            <label>{isNgo ? 'Your name (contact person)' : 'Your name'}<input className="in" value={f.name} onChange={set('name')} /></label>
          </>
        )}
        <label>Email<input className="in" type="email" value={f.email} onChange={set('email')} /></label>
        <label>Password{mode === 'register' ? ' (at least 8 characters)' : ''}<input className="in" type="password" value={f.password} onChange={set('password')} /></label>
        {mode === 'register' && isNgo && (
          <>
            <label>NGO name<input className="in" value={f.ngoName} onChange={set('ngoName')} /></label>
            <label>Cause
              <select className="in" value={f.category_slug} onChange={set('category_slug')}>
                {(cats || []).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
              </select>
            </label>
            <label>Area in Mumbai<input className="in" value={f.area} onChange={set('area')} /></label>
            <label>Full address (optional)<input className="in" value={f.address} onChange={set('address')} /></label>
            <label>Phone (optional)<input className="in" value={f.phone} onChange={set('phone')} /></label>
            <label>Website (optional)<input className="in" placeholder="https://" value={f.website} onChange={set('website')} /></label>
            <label>What you do<input className="in" value={f.description} onChange={set('description')} /></label>
            <p className="mute">Your NGO is listed on the website as soon as you register. Your sign-in email becomes the contact address for messages. You can add photos and edit details afterwards.</p>
          </>
        )}
        {error && <p className="err">{error}</p>}
        <button className="go" disabled={busy} onClick={submit}>{mode === 'login' ? 'Sign in' : 'Register'}</button>{' '}
        <button className="btn2" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
          {mode === 'login' ? 'New here? Register' : 'Have an account? Sign in'}
        </button>
      </div>
    </div>
  );
}
