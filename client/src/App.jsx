import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { track } from './api.js';
import { useAuth } from './AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import AuthModal from './components/AuthModal.jsx';
import Home from './pages/Home.jsx';
import About from './pages/About.jsx';
import Ngos from './pages/Ngos.jsx';
import Category from './pages/Category.jsx';
import NgoDetail from './pages/NgoDetail.jsx';
import Events from './pages/Events.jsx';
import Donate from './pages/Donate.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Admin from './pages/Admin.jsx';

export default function App() {
  const { pathname } = useLocation();
  const { authOpen } = useAuth();

  useEffect(() => {
    window.scrollTo(0, 0);
    const m = pathname.match(/^\/ngo\/(\d+)/);
    track(pathname, m ? Number(m[1]) : null);
  }, [pathname]);

  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/ngos" element={<Ngos />} />
          <Route path="/category/:slug" element={<Category />} />
          <Route path="/ngo/:id" element={<NgoDetail />} />
          <Route path="/events" element={<Events />} />
          <Route path="/donate" element={<Donate />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      {authOpen && <AuthModal />}
    </>
  );
}
