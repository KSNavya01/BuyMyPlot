import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import heroBannerImage from '../assets/image.png';
import './Home.css';
import ImageWithFallback from '../components/ImageWithFallback';

const featureItems = [
  {
    icon: '🧠',
    title: 'AI Price Estimator',
    description: 'Suggests approximate land price based on market trends.',
    detail: 'Get a quick estimate for a plot using nearby comparable sales, local demand, and verified seller signals.',
    actionText: 'Estimate price',
    actionLink: '/listings?budget=2000000',
  },
  {
    icon: '📍',
    title: 'Smart Location Score',
    description: 'Nearby schools, hospitals, and civic amenities in Bangalore impact your score.',
    detail: 'Review Bangalore plots with strong commute convenience, school access, and future infrastructure potential.',
    actionText: 'Explore prime zones',
    actionLink: '/listings?location=Bangalore',
  },
  {
    icon: '🛡️',
    title: 'Fraud Risk Indicator',
    description: 'Quick trust score for verified plots and sellers.',
    detail: 'Click to see why verified listings are safer and how our trust score highlights credible owners.',
    actionText: 'View verified plots',
    actionLink: '/listings?nearby=verified',
  },
  {
    icon: '🖼️',
    title: 'Virtual Plot Preview',
    description: 'See a premium 360° preview of each plot before you visit.',
    detail: 'Inspect plot details and preview the land from the comfort of your screen before scheduling a visit.',
    actionText: 'Open a plot',
    actionLink: '/property/plot-1',
  },
  {
    icon: '🤝',
    title: 'AI Buyer-Seller Matching',
    description: 'Connect with buyers and sellers best aligned to your needs.',
    detail: 'Our AI matches the right buyers and sellers based on budget, neighborhood, and listed property type.',
    actionText: 'Find your match',
    actionLink: '/signup',
  },
];

const propertyCards = [
  {
    id: 'plot-1',
    title: 'Bangalore Smart Plot',
    location: 'Bangalore, Karnataka',
    address: 'HSR Layout, Bangalore, Karnataka',
    price: 1950000,
    area: '1200 sq ft',
    plotSize: '30x40 ft',
    trustScore: 93,
    verified: true,
    images: ['https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80'],
  },
  {
    id: 'plot-2',
    title: 'Whitefield Family House',
    location: 'Whitefield, Bangalore',
    price: 1180000,
    area: '900 sq ft',
    plotSize: '24x38 ft',
    trustScore: 88,
    verified: true,
    images: ['https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=900&q=80'],
  },
  {
    id: 'plot-3',
    title: 'JP Nagar Plot',
    location: 'JP Nagar, Bangalore',
    price: 1560000,
    area: '1050 sq ft',
    plotSize: '28x40 ft',
    trustScore: 91,
    verified: true,
    images: ['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=80'],
  },
];

const hotspots = [
  { label: 'Bangalore', value: 'South India', color: '#22c55e' },
  { label: 'Whitefield', value: 'East Bangalore', color: '#38bdf8' },
  { label: 'HSR Layout', value: 'South Bangalore', color: '#f97316' },
  { label: 'JP Nagar', value: 'South Bangalore', color: '#a855f7' },
];

const Home: React.FC = () => {
  const navigate = useNavigate();
  const [selectedFeature, setSelectedFeature] = useState(featureItems[0]);

  const handleHotspotClick = (label: string) => {
    navigate(`/listings?location=${encodeURIComponent(label)}`);
  };

  const handleFeatureCardClick = (feature: typeof featureItems[number]) => {
    setSelectedFeature(feature);
    navigate(feature.actionLink);
  };

  return (
    <div className="home-landing-page">
      <section className="hero-section">
        <div className="hero-copy">
          {/* Previous hero layout without embedded logos */}

          <h1>Find Your Dream Plot Before Others Do.</h1>
          <p>AI-powered platform connecting land buyers and sellers with smart discovery.</p>

          <div className="hero-actions">
            <Link to="/listings" className="btn btn-primary">Explore Properties</Link>
            <Link to="/seller-dashboard" className="btn btn-outline">Sell Your Plot</Link>
          </div>

          <div className="hero-search-card">
            <div className="hero-image-slot" aria-label="BuyMyPlot showcase images">
              <ImageWithFallback
                src={heroBannerImage}
                alt="BuyMyPlot hero banner"
                className="hero-banner-image"
              />
            </div>
          </div>
        </div>

        <div className="hero-showcase">
          <div className="hero-map-layer"></div>
          <div className="hero-house-card">
            <div className="house-icon">
              <div className="house-roof"></div>
              <div className="house-base"></div>
            </div>
            <div>
              <h3>Smart Plot Preview</h3>
              <p>AI preview and location score in one glance.</p>
            </div>
          </div>
          <div className="hero-floating-card first">
            <span>3D House Icon</span>
            <strong>Premium Bangalore property discovery.</strong>
          </div>
          <div className="hero-floating-card second">
            <span>Glowing map marker</span>
            <strong>Click to explore Bangalore hotspots.</strong>
          </div>
          <div className="hero-hotspot-grid" />
        </div>
      </section>

      <section className="features-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">AI Property Intelligence</p>
            <h2>Judge-ready features built for smart plot discovery.</h2>
          </div>
        </div>
        <div className="features-grid">
          {featureItems.map((feature) => (
            <button
              key={feature.title}
              type="button"
              onClick={() => handleFeatureCardClick(feature)}
              className={`feature-card ${selectedFeature.title === feature.title ? 'active' : ''}`}
            >
              <div className="feature-icon">{feature.icon}</div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </button>
          ))}
        </div>

        <div className="feature-detail-panel">
          <div>
            <span className="eyebrow">Selected feature</span>
            <h3>{selectedFeature.title}</h3>
            <p>{selectedFeature.detail}</p>
          </div>
          <Link to={selectedFeature.actionLink} className="btn btn-outline">
            {selectedFeature.actionText}
          </Link>
        </div>
      </section>

      <section className="stats-strip">
        <div className="stat-block">
          <strong>1200+</strong>
          <span>Properties</span>
        </div>
        <div className="stat-block">
          <strong>850+</strong>
          <span>Verified Sellers</span>
        </div>
        <div className="stat-block">
          <strong>400+</strong>
          <span>Successful Deals</span>
        </div>
      </section>

      <section className="featured-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Featured Properties</p>
            <h2>Premium plots chosen for fast discovery.</h2>
          </div>
        </div>
            <div className="featured-carousel">
          {propertyCards.map((property) => (
            <article key={property.id} className="featured-card">
              <div className="featured-image">
                <ImageWithFallback src={property.images?.[0]} alt={property.title} className="featured-image-img" />
              </div>
              <div className="featured-info">
                <div className="featured-meta">
                  <span>{property.location}</span>
                  <span>{property.plotSize}</span>
                </div>
                <h3>{property.title}</h3>
                <p>{property.area}</p>
                <div className="featured-footer">
                  <strong>₹{property.price.toLocaleString('en-IN')}</strong>
                  <Link to={`/property/${property.id}`} className="details-link small">View Details</Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="interactive-map-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Interactive India Map</p>
            <h2>Click hotspots to explore land zones.</h2>
          </div>
        </div>
        <div className="map-panel">
          <div className="map-card">
            <div className="map-illustration" />
            <div className="map-hotspots">
              {hotspots.map((spot) => (
                <button
                  key={spot.label}
                  type="button"
                  className="map-spot"
                  style={{ borderColor: spot.color }}
                  onClick={() => handleHotspotClick(spot.label)}
                >
                  {spot.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="choose-us-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Why Choose Us</p>
            <h2>Trusted plot discovery with secure transactions.</h2>
          </div>
        </div>
        <div className="choose-grid">
          <div className="choose-card">
            <span className="choose-icon">✔️</span>
            <h3>Verified Listings</h3>
            <p>Every plot is reviewed for accuracy and seller credibility.</p>
          </div>
          <div className="choose-card">
            <span className="choose-icon">📞</span>
            <h3>Direct Owner Contact</h3>
            <p>Connect with owners instantly and securely.</p>
          </div>
          <div className="choose-card">
            <span className="choose-icon">✨</span>
            <h3>AI Recommendations</h3>
            <p>Personalized plot suggestions based on your search preferences.</p>
          </div>
          <div className="choose-card">
            <span className="choose-icon">🔒</span>
            <h3>Safe Transactions</h3>
            <p>Built-in trust signals help you move with confidence.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
