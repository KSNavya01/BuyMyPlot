import React from 'react';
import { Property } from '../../types';
import ImageWithFallback from '../ImageWithFallback';

interface PropertyCardProps {
  property: Property;
  onDelete?: (propertyId: string) => void;
}

const PropertyCard: React.FC<PropertyCardProps> = ({ property, onDelete }) => {
  const averageRating = property.rating ?? (property.reviews?.length
    ? Number((property.reviews.reduce((sum, review) => sum + review.rating, 0) / property.reviews.length).toFixed(1))
    : 4.2);
  const reviewCount = property.reviewCount ?? property.reviews?.length ?? 0;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const imageSrc = property.images?.[0];
  const locationLabel = property.address || property.location;

  return (
    <div className="property-card">
      <div className="property-card-top">
        <ImageWithFallback src={imageSrc} alt={property.title} className="property-image" />
        <div className="property-card-status">
          <span>{property.verified ? 'Verified' : 'New'}</span>
          <span>{property.trustScore ? `Trust ${property.trustScore}%` : 'AI Trusted'}</span>
        </div>
      </div>

      <div className="property-details">
        <h2>{property.title}</h2>
        <p className="property-rating-line">★ {averageRating.toFixed(1)} ({reviewCount} reviews)</p>
        <p className="property-meta">{property.location}</p>
        <p className="property-meta">{property.area ?? property.plotSize ?? 'Prime land parcel'}</p>
        <p className="property-meta">{property.propertyType || 'Residential Plot'} • {property.possessionStatus || 'Ready to Register'}</p>
        <p className="property-description">{property.description.substring(0, 110)}...</p>
        <div className="property-footer">
          <span className="property-price">{formatPrice(property.price)}</span>
          {onDelete && (
            <button onClick={() => onDelete(property.id)} className="delete-button">
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PropertyCard;
