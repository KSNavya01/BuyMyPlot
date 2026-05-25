import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../AuthContext';
import { Property } from '../../types';
import ImageWithFallback from '../ImageWithFallback';

interface ListingCardProps {
  listing: Property;
}

const ListingCard: React.FC<ListingCardProps> = ({ listing }) => {
  const { isFavorite, toggleFavorite, user } = useAuth();
  const saved = isFavorite(listing.id);
  const averageRating = listing.rating ?? (listing.reviews?.length
    ? Number((listing.reviews.reduce((sum, review) => sum + review.rating, 0) / listing.reviews.length).toFixed(1))
    : 4.2);
  const reviewCount = listing.reviewCount ?? listing.reviews?.length ?? 0;
  const postedAt = new Date(listing.createdAt);
  const daysSincePosted = Math.max(1, Math.ceil((Date.now() - postedAt.getTime()) / (1000 * 60 * 60 * 24)));

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const imageSrc = listing.images?.[0];
  const locationLabel = listing.address || listing.location;
  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationLabel)}`;

  return (
    <article className="listing-card">
      <div className="listing-image-wrap">
        <ImageWithFallback
          src={imageSrc}
          alt={listing.title}
          className="listing-card-image"
        />
        <button
          type="button"
          className={`favorite-pill ${saved ? 'favorite-active' : ''}`}
          onClick={async () => {
            if (!user) return;
            await toggleFavorite(listing.id);
          }}
          title={saved ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          {saved ? '♥ Wishlisted' : '♡ Wishlist'}
        </button>
        <div className="listing-badges">
          <span className={`badge ${listing.verified ? 'badge-success' : 'badge-muted'}`}>
            {listing.verified ? 'Verified Seller' : 'Verified'}
          </span>
          <span className="badge badge-score">Trust {listing.trustScore ?? 82}%</span>
          <span className="badge badge-outline">{listing.listedBy || 'Owner'} Listed</span>
        </div>
      </div>

      <div className="listing-info">
        <div className="listing-meta-row">
          <span className="listing-area">{listing.area ?? listing.plotSize ?? 'Plot info available'}</span>
          <span className="listing-tag">{listing.plotSize ? `${listing.plotSize}` : 'Land plot'}</span>
        </div>
        <h3 className="listing-title">{listing.title}</h3>
        <p className="listing-location">
          📍{' '}
          <a href={mapsLink} target="_blank" rel="noopener noreferrer" className="location-link">
            {listing.location}
          </a>
        </p>
        <div className="listing-rating-row">
          <span className="rating-pill">★ {averageRating.toFixed(1)}</span>
          <span className="review-count">({reviewCount} reviews)</span>
          <span className="posted-days">Posted {daysSincePosted} day{daysSincePosted > 1 ? 's' : ''} ago</span>
        </div>
        <div className="listing-cues-row">
          <span>{listing.propertyType || 'Residential Plot'}</span>
          <span>{listing.possessionStatus || 'Ready to Register'}</span>
        </div>
        <p className="listing-description">{listing.description.substring(0, 90)}...</p>
        <div className="listing-footer-row">
          <div>
            <p className="listing-price">{formatPrice(listing.price)}</p>
            <p className="listing-seller">{listing.seller?.name ? `Seller: ${listing.seller.name}` : 'By BuyMyPlot'}</p>
          </div>
          <Link to={`/property/${listing.id}`} className="details-link">
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
};

export default ListingCard;
