import { useState } from 'react';
import { api, asset, useApi } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { causeImage } from '../categories.js';

const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const blank = { title: '', event_date: '', venue: '', description: '' };

export default function Events() {
  const [tab, setTab] = useState('upcoming');
  const { data: events, error, reload } = useApi(tab === 'past' ? '/events?when=past' : '/events');
  const { profile, follows } = useAuth();
  const [f, setF] = useState(blank);
  const [photo, setPhoto] = useState(null);
  const [note, setNote] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const post = async () => {
    try {
      const ev = await api('/events', { method: 'POST', body: f });
      if (photo) {
        const form = new FormData();
        form.append('photo', photo);
        await api(`/events/${ev.id}/photo`, { method: 'POST', form });
      }
      const wasPast = new Date(f.event_date) < new Date(new Date().toDateString());
      setNote(wasPast ? 'Added to Recent events.' : 'Event posted. Followers will be emailed.');
      setF(blank); setPhoto(null);
      setTab(wasPast ? 'past' : 'upcoming');
      reload();
    } catch (e) { setNote(e.message); }
  };

  return (
    <div className="wrap pg">
      <h1>Events</h1>
      <p className="mute">Follow an NGO from its page and we will email you when it posts a new event.</p>
      <div className="chips">
        <button className={'chip' + (tab === 'upcoming' ? ' on' : '')} onClick={() => setTab('upcoming')}>Upcoming events</button>
        <button className={'chip' + (tab === 'past' ? ' on' : '')} onClick={() => setTab('past')}>Recent events</button>
      </div>

      {profile?.user.role === 'ngo' && profile.ngo?.status === 'approved' && (
        <div className="row"><b>Add an event for {profile.ngo.name}</b>
          <p className="mute">Pick a future date for an upcoming event, or a past date to add something you recently carried out.</p>
          <input className="in" placeholder="Event title" value={f.title} onChange={set('title')} />
          <input className="in" type="date" aria-label="Date" value={f.event_date} onChange={set('event_date')} />
          <input className="in" placeholder="Venue" value={f.venue} onChange={set('venue')} />
          <input className="in" placeholder="Short description" value={f.description} onChange={set('description')} />
          <label>Photo (optional, JPG, PNG or WebP, up to 5 MB)
            <input key={photo ? 'chosen' : 'empty'} className="in" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhoto(e.target.files[0] || null)} /></label>
          <button className="go" onClick={post}>Add event</button> {note && <span className="mute">{note}</span>}
        </div>
      )}

      {error && <p className="err">{error}</p>}
      {events && events.length === 0 && <p>{tab === 'past' ? 'No recent events yet.' : 'No upcoming events yet.'}</p>}
      <div className="events">
        {(events || []).map((e) => {
          const d = new Date(e.event_date);
          return (
            <div className="ev" key={e.id}>
              <div className="ev-pic">
                <img src={e.photo_url ? asset(e.photo_url) : causeImage(e.category_slug)} alt={e.photo_url ? e.title : ''} loading="lazy" />
                <div className="date"><b>{d.getDate()}</b><span>{d.toLocaleDateString('en-IN', { month: 'short' })}</span></div>
              </div>
              <div className="ev-body">
                <b>{e.title}</b>
                {tab === 'past' && <span className="tag">Completed</span>}
                {e.is_demo && <span className="tag demo">Sample event</span>}
                {follows.includes(e.ngo_id) && <span className="tag">You follow this NGO</span>}
                <div className="mute">{e.ngo_name} | {fmt(e.event_date)}{e.venue ? ' | ' + e.venue : ''}</div>
                {e.description && <div>{e.description}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
