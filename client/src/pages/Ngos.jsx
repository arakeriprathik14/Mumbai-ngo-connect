import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApi } from '../api.js';
import NgoCard from '../components/NgoCard.jsx';

export default function Ngos() {
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [cat, setCat] = useState('');
  const [debounced, setDebounced] = useState(q);
  useEffect(() => { const t = setTimeout(() => setDebounced(q), 250); return () => clearTimeout(t); }, [q]);

  const { data: cats } = useApi('/categories');
  const qs = new URLSearchParams({ ...(debounced && { q: debounced }), ...(cat && { category: cat }) }).toString();
  const { data: ngos, loading, error } = useApi('/ngos' + (qs ? '?' + qs : ''));

  return (
    <div className="wrap pg">
      <h1>All NGOs</h1>
      <input className="in" aria-label="Search NGOs" placeholder="Search by name, area or cause" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="chips">
        <button className={'chip' + (!cat ? ' on' : '')} onClick={() => setCat('')}>All</button>
        {(cats || []).map((c) => (
          <button key={c.slug} className={'chip' + (cat === c.slug ? ' on' : '')} onClick={() => setCat(c.slug)}>{c.name}</button>
        ))}
      </div>
      {error && <p className="err">{error}</p>}
      {ngos && <p className="mute">{ngos.length} NGOs shown</p>}
      <div className="grid">{(ngos || []).map((n) => <NgoCard key={n.id} ngo={n} />)}</div>
      {ngos && ngos.length === 0 && !loading && <p>No NGO matches. Clear the search or pick another cause.</p>}
    </div>
  );
}
