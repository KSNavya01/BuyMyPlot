import React from 'react';
import { useNavigate } from 'react-router-dom';
import brandWordmark from '../assets/buymyplot-logo-extracted.png';
import './Welcome.css';

const Welcome: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="welcome-page">
      <div className="welcome-card">
        <div className="welcome-content">
          <img src={brandWordmark} alt="BuyMyPlot" className="welcome-wordmark" />
          <div>
            <h1>Welcome to BuyMyPlot</h1>
            <p className="welcome-note">Explore verified plots, compare valuation signals, and connect faster with trusted sellers.</p>
          </div>
        

          <div className="welcome-details">
            <div className="welcome-detail-item">
              <span className="welcome-detail-icon">🏡</span>
              <div className="welcome-detail-text">
                <h3 className="welcome-detail-title">Verified Plot Discovery</h3>
                <p className="welcome-detail-description">Explore curated listings with complete details and trust score signals.</p>
              </div>
            </div>
            <div className="welcome-detail-item">
              <span className="welcome-detail-icon">✨</span>
              <div className="welcome-detail-text">
                <h3 className="welcome-detail-title">Buyer + Seller Dashboards</h3>
                <p className="welcome-detail-description">Dedicated workflows for both account types after sign in.</p>
              </div>
            </div>
            <div className="welcome-detail-item">
              <span className="welcome-detail-icon">🚀</span>
              <div className="welcome-detail-text">
                <h3 className="welcome-detail-title">Fast Shortlisting</h3>
                <p className="welcome-detail-description">Build your wishlist and reach sellers instantly on WhatsApp.</p>
              </div>
            </div>
          </div>

          <div className="credentials-panel">
            <div className="credentials-header">
              <h2>Quick Test Credentials</h2>
              <p>Use these accounts to verify buyer and seller login instantly.</p>
            </div>
            <div className="credentials-grid">
              <div className="credential-card">
                <span className="credential-badge">Buyer</span>
                <p>Email: buyer@buymyplot.com</p>
                <p>Password: Buyer@123</p>
              </div>
              <div className="credential-card">
                <span className="credential-badge">Seller</span>
                <p>Email: seller@buymyplot.com</p>
                <p>Password: Seller@123</p>
              </div>
            </div>
          </div>

          <div className="welcome-actions">
            <button className="welcome-btn welcome-btn-secondary" onClick={() => navigate('/signup')}>
              Create Account
            </button>
            <button className="welcome-btn welcome-btn-primary" onClick={() => navigate('/login')}>
              Proceed to Login
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Welcome;
