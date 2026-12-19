import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { colorFor, iconFor } from '../categories.js';

export default function Home() {
  const { data: cats } = useApi('/categories');
  const { data: stats } = useApi('/stats');
  const { openAuth } = useAuth();
  const [q, setQ] = useState('');
  const nav = useNavigate();
  const go = () => nav('/ngos?q=' + encodeURIComponent(q));

  return (
    <div>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <span className="eyebrow">Mumbai | NGOs | Item donations</span>
            <h1>Find an NGO near you, or help one with what you can spare</h1>
            <p>Browse Mumbai NGOs by cause, see where they are on the map, message them directly, and donate clothes, stationery, books and more.</p>
            <div className="sr">
              <input className="in" aria-label="Search NGOs" placeholder="Search by name, area or cause" value={q}
                onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} />
              <button className="go" onClick={go}>Search</button>
            </div>
            <p className="hero-tags">
              Popular: <Link to="/category/child-welfare">Child welfare</Link>
              <Link to="/category/animal-care">Animal care</Link>
              <Link to="/category/elderly-end-of-life">Elderly care</Link>
            </p>
          </div>
          {stats && (
            <div className="hero-cards">
              <div className="hcard"><b>{stats.ngos}</b><span>NGOs across Mumbai</span></div>
              <div className="hcard"><b>{(cats || []).length || 7}</b><span>Causes to choose from</span></div>
              <div className="hcard"><b>{stats.connections}</b><span>Connections made with NGOs</span></div>
            </div>
          )}
        </div>
      </section>

      <section className="band band-soft"><div className="wrap">
          <h2 className="sec-title">Browse by cause</h2>
          <div className="tiles">
            {(cats || []).map((c) => (
              <Link key={c.slug} className="tile" to={`/category/${c.slug}`} style={{ borderTopColor: colorFor(c.slug) }}>
                <span className="ico" style={{ background: colorFor(c.slug) + '22' }}>{iconFor(c.slug)}</span>
                <div>
                  <b>{c.name}</b>
                  <div className="mute">{c.description}</div>
                  <div className="count" style={{ color: colorFor(c.slug) }}>{c.ngo_count} NGOs</div>
                </div>
              </Link>
            ))}
          </div>
        </div></section>

        <section className="band"><div className="wrap">
          <h2 className="sec-title">How it works</h2>
          <div className="steps">
            <div className="step"><span className="num">1</span><h3>Find an NGO</h3><p>Pick a cause, see photos, read what the NGO does and find it on the map.</p></div>
            <div className="step"><span className="num">2</span><h3>Reach out</h3><p>Message the NGO. We email it for you and keep a record you both can see. Follow it to hear about events.</p></div>
            <div className="step"><span className="num">3</span><h3>Donate items</h3><p>Offer clothes, stationery, books or other items to NGOs whose work needs them.</p></div>
          </div>
        </div></section>

        <div className="wrap"><div className="cta">
          <div className="cta-a"><h3>Run an NGO in Mumbai?</h3><p>Register to list your work, add photos, post events and ask for the items you need.</p>
            <button className="go" onClick={openAuth}>Register your NGO</button></div>
          <div className="cta-b"><h3>Have items to give?</h3><p>Choose a cause and see which NGOs can use what you have.</p>
            <Link className="btn" to="/donate">Donate items</Link></div>
        </div>
      </div>
    </div>
  );
}
