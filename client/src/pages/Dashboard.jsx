import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, asset, useApi } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

const Stat = ({ n, label }) => <div className="stat"><b>{n}</b><span>{label}</span></div>;

function NgoPanel() {
  const { profile } = useAuth();
  const ngoId = profile.ngo?.id;
  const { data: stats } = useApi('/ngo/stats');
  const { data: inbox } = useApi('/messages/inbox');
  const { data: incoming, reload: reloadIn } = useApi('/donations/incoming');
  const { data: detail, reload: reloadDetail } = useApi(ngoId ? `/ngos/${ngoId}` : null);
  const [f, setF] = useState({ website: '', phone: '', email: '', address: '', description: '' });
  const [msg, setMsg] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  if (!profile.ngo) return <p>Your account has no NGO yet.</p>;
  if (profile.ngo.status !== 'approved') return <p>{profile.ngo.name} is waiting for admin approval. You will see your tools here once it is approved.</p>;

  const save = async () => {
    try { await api(`/ngos/${ngoId}`, { method: 'PATCH', body: f }); setMsg('Saved.'); reloadDetail(); } catch (e) { setMsg(e.message); }
  };
  const upload = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    const form = new FormData(); form.append('photo', file);
    try { await api(`/ngos/${ngoId}/photos`, { method: 'POST', form }); reloadDetail(); } catch (er) { setMsg(er.message); }
    e.target.value = '';
  };
  const removePhoto = async (id) => { await api(`/ngos/${ngoId}/photos/${id}`, { method: 'DELETE' }); reloadDetail(); };
  const setStatus = async (id, status) => { await api(`/donations/${id}`, { method: 'PATCH', body: { status } }); reloadIn(); };

  return (
    <>
      <h2>{profile.ngo.name}</h2>
      {stats && (
        <div className="stats">
          <Stat n={stats.unique_viewers} label="People who viewed your page" />
          <Stat n={stats.members_connected} label="Members who connected" />
          <Stat n={stats.followers} label="Followers" />
          <Stat n={stats.messages} label="Messages" />
          <Stat n={stats.donations} label="Donation offers" />
        </div>
      )}

      <h3>Messages received</h3>
      {inbox?.length === 0 && <p className="mute">No messages yet.</p>}
      {(inbox || []).map((m) => (
        <div className="row" key={m.id}><b>{m.from_name}</b> <a href={`mailto:${m.from_email}`}>{m.from_email}</a>
          <div>{m.body}</div><div className="mute">{new Date(m.created_at).toLocaleString('en-IN')}</div></div>
      ))}

      <h3>Donation offers</h3>
      {incoming?.length === 0 && <p className="mute">No offers yet.</p>}
      {(incoming || []).map((d) => (
        <div className="row" key={d.id}>
          <b>{d.quantity} x {d.item_type}</b> from {d.donor_name} (<a href={`mailto:${d.donor_email}`}>{d.donor_email}</a>) <span className="tag">{d.status}</span>
          <div className="mute">{d.handover === 'pickup' ? 'Needs pickup' : 'Will drop off'}{d.note ? ' | ' + d.note : ''}</div>
          {d.status === 'offered' && <><button className="btn2" onClick={() => setStatus(d.id, 'accepted')}>Accept</button> <button className="btn2" onClick={() => setStatus(d.id, 'declined')}>Decline</button></>}
          {d.status === 'accepted' && <button className="btn2" onClick={() => setStatus(d.id, 'collected')}>Mark collected</button>}
        </div>
      ))}

      <h3>Your public page</h3>
      <p className="mute">Fill only what you want to change. <Link to={`/ngo/${ngoId}`}>View your page</Link></p>
      <div className="two"><div>
        <input className="in" placeholder="Website (https://...)" value={f.website} onChange={set('website')} />
        <input className="in" placeholder="Phone" value={f.phone} onChange={set('phone')} />
        <input className="in" placeholder="Contact email (messages are sent here)" value={f.email} onChange={set('email')} />
        <input className="in" placeholder="Full address" value={f.address} onChange={set('address')} />
        <input className="in" placeholder="Description" value={f.description} onChange={set('description')} />
        <button className="go" onClick={save}>Save details</button> {msg && <span className="mute">{msg}</span>}
      </div><div>
        <label>Add a photo (JPG, PNG or WebP, up to 5 MB)<input className="in" type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} /></label>
        <div className="thumbs">
          {(detail?.photos || []).map((p) => (
            <div key={p.id}><img src={asset(p.url)} alt="" /><button className="btn2" onClick={() => removePhoto(p.id)}>Remove</button></div>
          ))}
        </div>
      </div></div>
    </>
  );
}

function MemberPanel() {
  const { data: conns } = useApi('/me/connections');
  const { data: msgs } = useApi('/messages/mine');
  const { data: dons } = useApi('/donations/mine');
  const label = { follow: 'Followed', message: 'Messaged', donation: 'Offered a donation to' };
  const mail = { sent: 'emailed to the NGO', no_address: 'saved, NGO has no email yet', skipped: 'saved', failed: 'saved, email failed', pending: 'saved' };
  return (
    <>
      <h2>Your connections</h2>
      {conns?.length === 0 && <p>You have not contacted any NGO yet. <Link to="/ngos">Browse NGOs</Link></p>}
      {(conns || []).map((c, i) => (
        <div className="row" key={i}>{label[c.type]} <Link to={`/ngo/${c.ngo_id}`}><b>{c.ngo_name}</b></Link>
          <span className="mute"> on {new Date(c.created_at).toLocaleDateString('en-IN')}</span></div>
      ))}
      <h3>Messages you sent</h3>
      {(msgs || []).map((m) => <div className="row" key={m.id}><b>{m.ngo_name}</b> <span className="tag">{mail[m.email_status]}</span><div>{m.body}</div></div>)}
      <h3>Your donation offers</h3>
      {(dons || []).map((d) => <div className="row" key={d.id}>{d.quantity} x {d.item_type} to {d.ngo_name} <span className="tag">{d.status}</span></div>)}
    </>
  );
}

export default function Dashboard() {
  const { profile, loading, openAuth } = useAuth();
  useEffect(() => { if (!loading && !profile) openAuth(); }, [loading, profile, openAuth]);
  if (loading) return <div className="wrap pg"><p className="mute">Loading...</p></div>;
  if (!profile) return <div className="wrap pg"><h1>My dashboard</h1><p>Please sign in to see your dashboard.</p></div>;
  return (
    <div className="wrap pg">
      <h1>My dashboard</h1>
      {profile.user.role === 'ngo' ? <NgoPanel /> : <MemberPanel />}
    </div>
  );
}
