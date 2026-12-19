import { useState } from 'react';
import { api, useApi } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

export default function Admin() {
  const { profile, loading } = useAuth();
  const isAdmin = profile?.user.role === 'admin';
  const { data: stats, error } = useApi(isAdmin ? '/admin/stats' : null);
  const { data: registered, reload } = useApi(isAdmin ? '/ngos/registered' : null);
  const [owner, setOwner] = useState({ ngoId: '', email: '' });
  const [msg, setMsg] = useState('');

  if (loading) return <div className="wrap pg"><p className="mute">Loading...</p></div>;
  if (!isAdmin) return <div className="wrap pg"><h1>Admin</h1><p>This page is for site admins.</p></div>;

  const decide = async (id, status) => { await api(`/ngos/${id}/approve`, { method: 'PATCH', body: { status } }); reload(); };
  const assign = async () => {
    try { await api(`/ngos/${owner.ngoId}/owner`, { method: 'POST', body: { email: owner.email } }); setMsg('Owner assigned.'); }
    catch (e) { setMsg(e.message); }
  };
  const t = stats?.totals;

  return (
    <div className="wrap pg">
      <h1>Admin</h1>
      {error && <p className="err">{error}</p>}
      {t && (
        <div className="stats">
          <div className="stat"><b>{t.visitors}</b><span>Unique visitors</span></div>
          <div className="stat"><b>{t.page_views}</b><span>Page views</span></div>
          <div className="stat"><b>{t.members}</b><span>Members registered</span></div>
          <div className="stat"><b>{t.members_connected}</b><span>Members who connected with an NGO</span></div>
          <div className="stat"><b>{t.connections}</b><span>Connections</span></div>
          <div className="stat"><b>{t.messages}</b><span>Messages</span></div>
          <div className="stat"><b>{t.donations}</b><span>Donation offers</span></div>
          <div className="stat"><b>{t.ngo_accounts}</b><span>NGO accounts</span></div>
        </div>
      )}

      <h3>NGOs that registered themselves</h3>
      <p className="mute">New NGOs appear on the site as soon as they register. Remove one here if it looks fake.</p>
      {registered?.length === 0 && <p className="mute">No NGO has registered yet.</p>}
      {(registered || []).map((n) => (
        <div className="row" key={n.id}><b>{n.name}</b> <span className="tag">{n.category}</span>
          <span className="tag">{n.status === 'approved' ? 'Shown on site' : 'Hidden'}</span>
          <div className="mute">{n.area} | {n.email}</div><div>{n.description}</div>
          {n.status === 'approved'
            ? <button className="btn2" onClick={() => decide(n.id, 'rejected')}>Remove from site</button>
            : <button className="btn2" onClick={() => decide(n.id, 'approved')}>Show on site</button>}
        </div>
      ))}

      <h3>Give a listed NGO to a registered NGO account</h3>
      <div className="sr">
        <input className="in" placeholder="NGO id (from the table below)" value={owner.ngoId} onChange={(e) => setOwner({ ...owner, ngoId: e.target.value })} />
        <input className="in" placeholder="Account email" value={owner.email} onChange={(e) => setOwner({ ...owner, email: e.target.value })} />
        <button className="go" onClick={assign}>Assign</button>
      </div>
      {msg && <p className="mute">{msg}</p>}

      <h3>Visitors in the last 30 days</h3>
      <div className="bars">
        {(stats?.daily || []).map((d) => (
          <div key={d.day} title={`${d.day}: ${d.visitors}`} className="bar-col">
            <div style={{ height: Math.max(4, d.visitors * 8) }} />
          </div>
        ))}
        {stats?.daily.length === 0 && <p className="mute">No visits recorded yet.</p>}
      </div>

      <h3>Connections by NGO</h3>
      <div className="scroll">
        <table className="tbl">
          <thead><tr><th>ID</th><th>NGO</th><th>Cause</th><th>Viewers</th><th>Followers</th><th>Messages</th><th>Donations</th><th>Members connected</th></tr></thead>
          <tbody>
            {(stats?.perNgo || []).map((n) => (
              <tr key={n.id}><td>{n.id}</td><td>{n.name}</td><td>{n.category}</td><td>{n.unique_viewers}</td><td>{n.followers}</td><td>{n.messages}</td><td>{n.donations}</td><td>{n.members_connected}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
