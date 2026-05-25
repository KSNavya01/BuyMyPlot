import React from 'react';
import { useNavigate } from 'react-router-dom';
import brandWordmark from '../assets/buymyplot-logo-extracted.png';
import './Welcome.css';

const BuyMyPlotIntro: React.FC = () => {
  const navigate = useNavigate();

  const handleWelcomeClick = () => {
    navigate('/elite');
  };

  return (
    <div className="welcome-page welcome-page-intro">
      <div className="intro-stage">
        <div className="intro-card">
          <div className="intro-copy">
            <img src={brandWordmark} alt="BuyMyPlot" className="intro-wordmark" />
          </div>

          <button className="intro-welcome-pill" onClick={handleWelcomeClick}>
            <span className="intro-welcome-icon">🏠</span>
            <span>Welcome</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default BuyMyPlotIntro;
