import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <div className="ft">
      <div className="wrap">
        <div className="cols">
          <div>
            <b>Mumbai NGO Connect</b>
            <p className="mute">A bridge between Mumbai NGOs and the people who want to reach them. Listings come from public directories. Please confirm details with each NGO.</p>
          </div>
          <div>
            <b>Explore</b>
            <Link to="/ngos">All NGOs</Link>
            <Link to="/category/child-welfare">Child Welfare</Link>
            <Link to="/category/animal-care">Animal Care</Link>
            <Link to="/category/elderly-end-of-life">Elderly & End-of-Life Care</Link>
          </div>
          <div>
            <b>Site</b>
            <Link to="/events">Events</Link>
            <Link to="/donate">Donate items</Link>
            <Link to="/about">About</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
