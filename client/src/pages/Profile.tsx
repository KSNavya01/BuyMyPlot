import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { fetchSavedProperties, fetchUserProperties, getRecentlyViewedProperties } from '../services/api';
import ListingCard from '../components/listings/ListingCard';
import { Property } from '../types';
import './Profile.css';

const Profile: React.FC = () => {
  const { user, updateProfile, savedCount, logout } = useAuth();
  const [editedName, setEditedName] = useState(user?.name || '');
  const [editedPhone, setEditedPhone] = useState(user?.phone || '');
  const [editedPhotoUrl, setEditedPhotoUrl] = useState(user?.photoUrl || '');
  const [uploadedProperties, setUploadedProperties] = useState<Property[]>([]);
  const [savedProperties, setSavedProperties] = useState<Property[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<Property[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      if (!user) return;
      const uploaded = await fetchUserProperties(user.id);
      setUploadedProperties(uploaded);
      const saved = await fetchSavedProperties();
      setSavedProperties(saved);
      const recent = await getRecentlyViewedProperties();
      setRecentlyViewed(recent);
    };
    loadData();
  }, [user]);

  if (!user) {
    return (
      <div className="profile-shell">
        <div className="profile-empty-card">
          <h2>Profile unavailable</h2>
          <p>Please log in to see your profile, saved properties, and uploads.</p>
          <Link to="/login" className="btn btn-primary">Login Now</Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setSuccessMessage(null);

    try {
      await updateProfile({ name: editedName, phone: editedPhone, photoUrl: editedPhotoUrl });
      setSuccessMessage('Profile updated successfully.');
    } catch (error) {
      console.error('Profile update failed', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="profile-container">
      <div className="profile-header-card card fade-in-up">
        <div className="profile-avatar">
          <img
            src={user.photoUrl || 'https://via.placeholder.com/220x220?text=BuyMyPlot+User'}
            alt={user.name}
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = 'https://via.placeholder.com/220x220?text=BuyMyPlot+User';
            }}
          />
        </div>
        <div className="profile-header-details">
          <span className="eyebrow">Your profile</span>
          <h1>{user.name}</h1>
          <p className="profile-role">{user.userType === 'seller' ? 'Seller' : 'Buyer'} • BuyMyPlot member</p>
          <div className="profile-stats-grid">
            <div>
              <span>{savedCount}</span>
              <p>Saved Properties</p>
            </div>
            <div>
              <span>{uploadedProperties.length}</span>
              <p>Uploaded Listings</p>
            </div>
            <div>
              <span>{recentlyViewed.length}</span>
              <p>Recently Viewed</p>
            </div>
          </div>
          <div className="profile-cta-row">
            <Link to="/saved" className="btn btn-primary">View Wishlist</Link>
            <button type="button" className="btn btn-secondary" onClick={logout}>Logout</button>
          </div>
        </div>
      </div>

      <div className="profile-grid">
        <section className="profile-edit-card card">
          <div className="section-heading">
            <span className="eyebrow">Edit profile</span>
            <h2>Update your public profile and contact details.</h2>
          </div>
          <form className="profile-form" onSubmit={handleSubmit}>
            <div className="form-row">
              <label>Name</label>
              <input value={editedName} onChange={(event) => setEditedName(event.target.value)} />
            </div>
            <div className="form-row">
              <label>Email</label>
              <input value={user.email} disabled />
            </div>
            <div className="form-row">
              <label>Phone</label>
              <input value={editedPhone} onChange={(event) => setEditedPhone(event.target.value)} />
            </div>
            <div className="form-row">
              <label>Profile Image URL</label>
              <input value={editedPhotoUrl} onChange={(event) => setEditedPhotoUrl(event.target.value)} placeholder="https://..." />
            </div>
            {successMessage && <div className="alert alert-success">{successMessage}</div>}
            <button type="submit" className="btn btn-primary" disabled={isSaving}>{isSaving ? 'Saving...' : 'Save Profile'}</button>
          </form>
        </section>

        <section className="profile-properties-card card">
          <div className="section-heading">
            <span className="eyebrow">Your activity</span>
            <h2>Saved and recently viewed properties</h2>
          </div>
          <div className="profile-property-summary">
            <div>
              <span className="profile-summary-label">Saved Listings</span>
              <strong>{savedProperties.length}</strong>
            </div>
            <div>
              <span className="profile-summary-label">Uploaded Listings</span>
              <strong>{uploadedProperties.length}</strong>
            </div>
            <div>
              <span className="profile-summary-label">Recent Views</span>
              <strong>{recentlyViewed.length}</strong>
            </div>
          </div>
          <div className="profile-property-list">
            {savedProperties.slice(0, 3).map((property) => (
              <ListingCard key={property.id} listing={property} />
            ))}
            {savedProperties.length === 0 && (
              <div className="profile-empty-state">
                <p>No saved properties yet. Tap the heart icon on a listing to bookmark your favorites.</p>
                <Link to="/listings" className="btn btn-outline">Browse Listings</Link>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Profile;
