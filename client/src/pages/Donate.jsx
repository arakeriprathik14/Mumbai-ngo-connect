import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, useApi } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { colorFor, iconFor } from '../categories.js';

export default function Donate() {
  const [params, setParams] = useSearchParams();
  const slug = params.get('category') || '';
  const { profile, openAuth } = useAuth();
  const { data: cats } = useApi('/categories');
  const { data: ngos } = useApi(slug ? `/ngos?category=${slug}` : null);
  const { data: needs, reload: reloadNeeds } = useApi('/needs');
  const { data: mine, reload: reloadMine } = useApi(profile ? '/donations/mine' : null);
  const cat = (cats || []).find((c) => c.slug === slug);

  const [f, setF] = useState({ ngo_id: '', item_type: '', quantity: '', handover: 'drop_off', note: '' });
  const [msg, setMsg] = useState('');
  const [need, setNeed] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  // Pre-select the NGO from the link, and the first item this cause accepts
  useEffect(() => {
    if (!cat || !ngos) return;
    const wanted = params.get('ngo');
    setF((x) => ({ ...x, ngo_id: ngos.some((n) => String(n.id) === (x.ngo_id || wanted)) ? (x.ngo_id || wanted) : String(ngos[0]?.id || ''), item_type: cat.accepts.includes(x.item_type) ? x.item_type : cat.accepts[0] }));
  }, [cat, ngos, params]);

  const offer = async () => {
    if (!profile) return openAuth();
    setMsg('');
    try {
      const r = await api('/donations', { method: 'POST', body: { ...f, ngo_id: Number(f.ngo_id), quantity: Number(f.quantity) } });
      setF({ ...f, quantity: '', note: '' });
      setMsg(r.email_status === 'sent' ? 'Offer sent. We emailed the NGO and saved it in your dashboard.' : 'Offer saved in your dashboard. The NGO will see it there.');
      reloadMine();
    } catch (e) { setMsg(e.message); }
  };
  const postNeed = async () => {
    try { await api('/needs', { method: 'POST', body: { title: need } }); setNeed(''); reloadNeeds(); } catch (e) { setMsg(e.message); }
  };
  const catNeeds = (needs || []).filter((n) => n.category_slug === slug);

  return (
    <div className="wrap pg">
      <h1>Donate items</h1>
      <p className="mute">Items only: clothes, stationery, books and similar. This site never takes money. Pick the cause your items suit.</p>
      <div className="tiles">
        {(cats || []).map((c) => (
          <button key={c.slug} className={'tile tile-btn' + (c.slug === slug ? ' on' : '')} style={{ borderTopColor: colorFor(c.slug) }}
            onClick={() => setParams({ category: c.slug })}>
            <b>{iconFor(c.slug)} {c.name}</b>
            <div className="mute">Takes: {c.accepts.join(', ')}</div>
          </button>
        ))}
      </div>

      {!cat && <p>Choose a cause above to see its NGOs and what they need.</p>}
      {cat && ngos && (
        <div className="two" style={{ marginTop: 24 }}>
          <div>
            <h3>{cat.name} NGOs</h3>
            {ngos.map((n) => <div className="row" key={n.id}><Link to={`/ngo/${n.id}`}><b>{n.name}</b></Link><div className="mute">{n.area}</div></div>)}
            <h3>Requests from these NGOs</h3>
            {catNeeds.length === 0 && <p className="mute">No specific requests right now. You can still offer items.</p>}
            {catNeeds.map((n) => (
              <div className="row" key={n.id}><b>{n.title}</b><div className="mute">{n.ngo_name}</div>
                <button className="btn2" onClick={() => setF({ ...f, ngo_id: String(n.ngo_id) })}>Donate to this NGO</button></div>
            ))}
            {profile?.user.role === 'ngo' && profile.ngo?.status === 'approved' && (
              <div className="row"><b>Post a request for {profile.ngo.name}</b>
                <input className="in" placeholder="e.g. 40 school bags" value={need} onChange={(e) => setNeed(e.target.value)} />
                <button className="go" onClick={postNeed}>Post request</button></div>
            )}
          </div>
          <div>
            <h3>Offer items</h3>
            <label>NGO<select className="in" value={f.ngo_id} onChange={set('ngo_id')}>{ngos.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select></label>
            <label>Item<select className="in" value={f.item_type} onChange={set('item_type')}>{cat.accepts.map((i) => <option key={i}>{i}</option>)}</select></label>
            <label>Quantity<input className="in" type="number" min="1" value={f.quantity} onChange={set('quantity')} /></label>
            <label>Handover<select className="in" value={f.handover} onChange={set('handover')}><option value="drop_off">I will drop it off</option><option value="pickup">Please arrange pickup</option></select></label>
            <label>Note (optional)<input className="in" placeholder="Pickup area, condition of items..." value={f.note} onChange={set('note')} /></label>
            <button className="go" onClick={offer}>{profile ? 'Offer donation' : 'Sign in to donate'}</button>
            {msg && <p className="mute">{msg}</p>}
          </div>
        </div>
      )}

      {mine && mine.length > 0 && (
        <>
          <h3>Your offers</h3>
          {mine.map((d) => <div className="row" key={d.id}>{d.quantity} x {d.item_type} to {d.ngo_name} <span className="tag">{d.status}</span></div>)}
        </>
      )}
    </div>
  );
}
