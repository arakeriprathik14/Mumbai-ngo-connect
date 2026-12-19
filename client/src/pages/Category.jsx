import { Link, useParams } from 'react-router-dom';
import { useApi } from '../api.js';
import NgoCard from '../components/NgoCard.jsx';
import { iconFor } from '../categories.js';

export default function Category() {
  const { slug } = useParams();
  const { data: cats } = useApi('/categories');
  const { data: ngos, error } = useApi(`/ngos?category=${encodeURIComponent(slug)}`);
  const cat = (cats || []).find((c) => c.slug === slug);

  return (
    <div className="wrap pg">
      <p className="crumb"><Link to="/">Home</Link> / <Link to="/ngos">NGOs</Link> / {cat?.name || slug}</p>
      <h1>{iconFor(slug)} {cat?.name || 'Category'}</h1>
      {cat && <p>{cat.description}</p>}
      <div className="chips">
        {(cats || []).map((c) => <Link key={c.slug} className={'chip' + (c.slug === slug ? ' on' : '')} to={`/category/${c.slug}`}>{c.name}</Link>)}
      </div>
      {error && <p className="err">{error}</p>}
      <div className="grid">{(ngos || []).map((n) => <NgoCard key={n.id} ngo={n} />)}</div>
      {ngos && ngos.length === 0 && <p>No NGOs listed here yet. If you run one, register it from the Home page.</p>}
      {cat && <p><Link className="btn" to={`/donate?category=${cat.slug}`}>Donate items to {cat.name} NGOs</Link></p>}
    </div>
  );
}
