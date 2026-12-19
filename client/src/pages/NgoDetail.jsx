import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, asset, useApi } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import MapEmbed from '../components/MapEmbed.jsx';
import { Photo } from '../components/NgoCard.jsx';

export default function NgoDetail() {
  const { id } = useParams();
  const { data: n, error, reload } = useApi(`/ngos/${id}`);
  const { profile, follows, toggleFollow, openAuth } = useAuth();
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState('');

  if (error) return <div className="wrap pg"><p className="err">{error}</p><Link to="/ngos">Back to all NGOs</Link></div>;
  if (!n) return <div className="wrap pg"><p className="mute">Loading...</p></div>;
  const following = follows.includes(n.id);
  // Admins, and the NGO's own account, can add and remove photos here
  const canManage = profile && (profile.user.role === 'admin' || profile.ngo?.id === n.id);

  const send = async () => {
    if (!profile) return openAuth();
    if (!text.trim()) return;
    setBusy(true); setMsg('');
    try {
      const r = await api('/messages', { method: 'POST', body: { ngo_id: n.id, body: text } });
      setText('');
      setMsg(r.email_status === 'sent' ? 'Sent. We emailed your message to the NGO and saved a copy in your dashboard.'
        : r.email_status === 'no_address' ? 'Saved in your dashboard. This NGO has no email on file yet, so it will see the message once it joins.'
        : 'Saved in your dashboard, but the email could not be sent right now.');
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };

  const addPhoto = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const form = new FormData();
    form.append('photo', file);
    try { await api(`/ngos/${n.id}/photos`, { method: 'POST', form }); setPhotoMsg('Photo added.'); reload(); }
    catch (er) { setPhotoMsg(er.message); }
    e.target.value = '';
  };
  const removePhoto = async (pid) => { await api(`/ngos/${n.id}/photos/${pid}`, { method: 'DELETE' }); reload(); };

  return (
    <div className="wrap pg">
      <p className="crumb"><Link to="/">Home</Link> / <Link to="/ngos">NGOs</Link> / <Link to={`/category/${n.category_slug}`}>{n.category}</Link></p>
      <h1>{n.name}</h1>
      <span className="tag">{n.category}</span>
      <p>{n.description}</p>

      <div className="gallery">
        {n.photos.length
          ? n.photos.map((p) => (
              <figure className="fig" key={p.id}>
                <img src={asset(p.url)} alt={p.caption || n.name} loading="lazy" />
                {canManage && <button className="btn2" onClick={() => removePhoto(p.id)}>Remove</button>}
              </figure>
            ))
          : <Photo ngo={n} className="ph ph-wide" />}
      </div>
      {n.photos.length === 0 && <p className="mute">This is an illustration for the {n.category} cause. Real photos of {n.name} appear here once they are uploaded.</p>}
      {canManage && (
        <div className="row">
          <label>Add a photo of {n.name} (JPG, PNG or WebP, up to 5 MB)
            <input className="in" type="file" accept="image/jpeg,image/png,image/webp" onChange={addPhoto} /></label>
          {photoMsg && <span className="mute">{photoMsg}</span>}
        </div>
      )}

      <div className="two">
        <div>
          <h3>Details</h3>
          <p className="mute">{n.address ? n.address : `${n.area}, Mumbai`}</p>
          {n.phone && <p>Phone: <a href={`tel:${n.phone.replace(/\s/g, '')}`}>{n.phone}</a></p>}
          {n.website
            ? <p><a className="btn" href={n.website} target="_blank" rel="noopener noreferrer">Visit {n.name} website</a></p>
            : <p className="mute">No website listed for this NGO.</p>}
          <MapEmbed ngo={n} />
          <p><button className="btn2" onClick={() => (profile ? toggleFollow(n.id) : openAuth())}>
            {following ? 'Following (event alerts on)' : 'Follow for event alerts'}
          </button></p>
        </div>
        <div>
          <h3>Contact this NGO</h3>
          <p className="mute">We email your message to the NGO and keep a copy for both of you.</p>
          <textarea className="in" aria-label="Message" placeholder="Write your message" value={text} onChange={(e) => setText(e.target.value)} />
          <button className="go" disabled={busy} onClick={send}>{profile ? 'Send message' : 'Sign in to send'}</button>
          {msg && <p className="mute">{msg}</p>}
          <p><Link className="btn2" to={`/donate?category=${n.category_slug}&ngo=${n.id}`}>Donate items to this NGO</Link></p>
        </div>
      </div>
    </div>
  );
}
