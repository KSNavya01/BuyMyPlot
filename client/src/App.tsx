import React, { useEffect, useState } from 'react';
import { Route, Routes, Link, useLocation, useNavigate } from 'react-router-dom';
import Home from './pages/Home';
import Listings from './pages/Listings';
import PropertyDetails from './pages/PropertyDetails';
import SellerDashboard from './pages/SellerDashboard';
import BuyerDashboard from './pages/BuyerDashboard';
import Profile from './pages/Profile';
import SavedProperties from './pages/SavedProperties';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ResetPassword from './pages/ResetPassword';
import AiAssistant from './components/AiAssistant';
import { useAuth } from './AuthContext';
import './styles/globals.css';
import BuyMyPlotIntro from './pages/BuyMyPlotIntro';
import Welcome from './pages/Welcome';
import brandWordmark from './assets/buymyplot-logo-extracted.png';

type ThemeMode = 'light' | 'dark';
const THEME_STORAGE_KEY = 'byMyPlotTheme';

const App: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const hideAssistantOnAuthRoutes = ['/login', '/signup', '/reset-password'].includes(location.pathname);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }

    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  });

  useEffect(() => {
    document.body.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <Link to="/home" className="brand" aria-label="BuyMyPlot home">
          <img src={brandWordmark} alt="BuyMyPlot" className="brand-wordmark" />
        </Link>
        <nav className="site-nav">
          <Link to="/home">Home</Link>
          <Link to="/listings">Estates</Link>
          <div className="theme-switch" role="group" aria-label="Theme selector">
            <button
              type="button"
              className={theme === 'light' ? 'theme-btn active' : 'theme-btn'}
              onClick={() => setTheme('light')}
            >
              Light
            </button>
            <button
              type="button"
              className={theme === 'dark' ? 'theme-btn active' : 'theme-btn'}
              onClick={() => setTheme('dark')}
            >
              Dark
            </button>
          </div>
          {!isAuthenticated && (
            <>
              <Link to="/login" className="auth-link">Login</Link>
              <Link to="/signup" className="auth-link-primary">Sign Up</Link>
            </>
          )}
          {isAuthenticated && (
            <>
              <Link to="/saved">Wishlist</Link>
              <Link to="/profile">Profile</Link>
              <button onClick={handleLogout} className="logout-btn">Logout</button>
            </>
          )}
        </nav>
      </header>

      <main className="page-content">
        <div className="page-content-inner">
          <Routes>
            <Route path="/" element={<BuyMyPlotIntro />} />
            <Route path="/elite" element={<Welcome />} />
            <Route path="/home" element={<Home />} />
                <Route path="/listings" element={<Listings />} />
                <Route path="/property/:id" element={<PropertyDetails />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/saved" element={<SavedProperties />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/seller-dashboard" element={<SellerDashboard />} />
                <Route path="/buyer-dashboard" element={<BuyerDashboard />} />
            </Routes>
        </div>
      </main>

      {!hideAssistantOnAuthRoutes && <AiAssistant />}

      <footer className="site-footer">
        <div>Find your next home with BuyMyPlot</div>
        <div>BuyMyPlot © 2026 | All Rights Reserved</div>
      </footer>
    </div>
  );
};

export default App;