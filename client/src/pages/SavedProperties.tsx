import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchSavedProperties } from '../services/api';
import { useAuth } from '../AuthContext';
import ListingCard from '../components/listings/ListingCard';
import { Property } from '../types';
import './SavedProperties.css';

const SavedProperties: React.FC = () => {
  const { user } = useAuth();
  const [savedProperties, setSavedProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSaved = async () => {
      setLoading(true);
      const saved = await fetchSavedProperties();
      setSavedProperties(saved);
      setLoading(false);
    };
    loadSaved();
  }, []);

  if (!user) {
    return (
      <div className="saved-shell page-content">
        <div className="saved-empty-card card">
          <h2>Sign in to view your wishlist</h2>
          <p>Your wishlist listings are stored securely in your profile.</p>
          <Link to="/login" className="btn btn-primary">Login</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="saved-shell page-content">
      <div className="saved-header card fade-in-up">
        <div>
          <span className="eyebrow">My Wishlist</span>
          <h1>Wishlist Properties</h1>
          <p>These properties are in your wishlist and persist across refreshes.</p>
        </div>
        <div>
          <Link to="/listings" className="btn btn-outline">Browse more listings</Link>
        </div>
      </div>

      {loading ? (
        <div className="saved-loading">Loading your wishlist...</div>
      ) : savedProperties.length === 0 ? (
        <div className="saved-empty-state card">
          <h2>No wishlist properties yet</h2>
          <p>Use the heart icon on listings to add them to your wishlist.</p>
          <Link to="/listings" className="btn btn-primary">Browse Listings</Link>
        </div>
      ) : (
        <div className="saved-grid">
          {savedProperties.map((property) => (
            <ListingCard key={property.id} listing={property} />
          ))}
        </div>
      )}
    </div>
  );
};

export default SavedProperties;
