import { Link } from 'react-router-dom';
import { asset } from '../api.js';
import { causeImage, colorFor } from '../categories.js';

// The NGO's own photo, or the illustration for its cause until a real photo is uploaded
export function Photo({ ngo, cover, className = 'ph' }) {
  return (
    <img className={className} src={cover ? asset(cover) : causeImage(ngo.category_slug)}
      alt={cover ? ngo.name : ''} loading="lazy" />
  );
}

export default function NgoCard({ ngo }) {
  return (
    <Link className="card" to={`/ngo/${ngo.id}`} style={{ borderTopColor: colorFor(ngo.category_slug) }}>
      <Photo ngo={ngo} cover={ngo.cover} />
      <b>{ngo.name}</b>
      <span className="tag">{ngo.category}</span>
      <span>{ngo.description}</span>
      <span className="mute">{ngo.area}, Mumbai</span>
    </Link>
  );
}
