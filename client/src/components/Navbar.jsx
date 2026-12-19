import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function Navbar() {
  const { profile, openAuth, logout } = useAuth();
  const link = ({ isActive }) => (isActive ? 'on' : '');
  return (
    <div className="top">
      <div className="wrap bar">
        <Link className="logo" to="/"><span className="mark" aria-hidden="true" />Mumbai NGO Connect</Link>
        <nav className="nl">
          <NavLink to="/" end className={link}>Home</NavLink>
          <NavLink to="/ngos" className={link}>NGOs</NavLink>
          <NavLink to="/events" className={link}>Events</NavLink>
          <NavLink to="/donate" className={link}>Donate items</NavLink>
          <NavLink to="/about" className={link}>About</NavLink>
          {profile && <NavLink to="/dashboard" className={link}>My dashboard</NavLink>}
          {profile?.user.role === 'admin' && <NavLink to="/admin" className={link}>Admin</NavLink>}
        </nav>
        <div>
          {profile ? (
            <>
              <span className="mute">{profile.user.name}{profile.user.role === 'ngo' ? ' (NGO)' : ''} </span>
              <button className="btn2" onClick={logout}>Sign out</button>
            </>
          ) : (
            <button className="go" onClick={openAuth}>Sign in</button>
          )}
        </div>
      </div>
    </div>
  );
}
