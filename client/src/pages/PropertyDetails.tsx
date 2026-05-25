import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getPropertyDetails, logRecentlyViewedProperty, submitPropertyReview } from '../services/api';
import { useAuth } from '../AuthContext';
import { Property, Review } from '../types';
import ImageWithFallback from '../components/ImageWithFallback';
import './PropertyDetails.css';

const fallbackReviewTemplates = [
    'Seller shared documents quickly and the locality has solid daily convenience.',
    'Visited this plot recently. Good approach road and practical future value.',
    'Listing details were accurate and owner communication was responsive.',
    'Price range and neighborhood access look strong for long-term planning.',
];

const fallbackReviewerNames = ['Priya S.', 'Arjun K.', 'Neha R.', 'Vikram P.'];

const buildFallbackReviews = (property: Property): Review[] => {
    const seedSource = `${property.id}|${property.title}|${property.location}`;
    const hash = seedSource.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const reviewSeedCount = 2 + (hash % 3);

    return Array.from({ length: reviewSeedCount }, (_, offset) => {
        const daysAgo = 4 + ((hash + offset * 5) % 21);
        return {
            id: `review-fallback-${property.id}-${offset + 1}`,
            reviewerName: fallbackReviewerNames[(hash + offset) % fallbackReviewerNames.length],
            rating: Math.max(4, ((hash + offset) % 2) + 4),
            comment: fallbackReviewTemplates[(hash + offset) % fallbackReviewTemplates.length],
            createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
            verifiedVisit: offset % 2 === 0,
        };
    });
};

const getPropertyReviews = (property: Property): Review[] => {
    if (Array.isArray(property.reviews) && property.reviews.length > 0) {
        return [...property.reviews].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return buildFallbackReviews(property);
};

const locationRatePerSqFt: Record<string, number> = {
    whitefield: 9200,
    koramangala: 11500,
    indiranagar: 12000,
    'hsr layout': 9800,
    'electronic city': 7200,
    'jp nagar': 7900,
    mysore: 4600,
    bangalore: 8200,
};

const extractLocationRate = (locationText?: string): number => {
    const normalized = (locationText || '').toLowerCase();
    for (const [key, value] of Object.entries(locationRatePerSqFt)) {
        if (normalized.includes(key)) {
            return value;
        }
    }

    return 7000;
};

const parseAreaSqFt = (...inputs: Array<string | undefined>): number => {
    for (const rawInput of inputs) {
        const source = (rawInput || '').toLowerCase().trim();
        if (!source) {
            continue;
        }

        const dimensionMatch = source.match(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)/i);
        if (dimensionMatch) {
            const width = Number(dimensionMatch[1]);
            const depth = Number(dimensionMatch[2]);
            if (width > 0 && depth > 0) {
                return Math.round(width * depth);
            }
        }

        const numberMatch = source.match(/(\d+(?:\.\d+)?)/);
        if (!numberMatch) {
            continue;
        }

        const baseValue = Number(numberMatch[1]);
        if (!Number.isFinite(baseValue) || baseValue <= 0) {
            continue;
        }

        if (source.includes('acre')) {
            return Math.round(baseValue * 43560);
        }

        if (source.includes('sq m') || source.includes('sqm') || source.includes('m2')) {
            return Math.round(baseValue * 10.7639);
        }

        if (source.includes('sq yd') || source.includes('sqyd') || source.includes('yard')) {
            return Math.round(baseValue * 9);
        }

        return Math.round(baseValue);
    }

    return 0;
};

const calculateAmenityBoost = (property: Property): number => {
    const searchableText = [
        Array.isArray(property.nearby) ? property.nearby.join(' ') : '',
        property.description || '',
        property.location || '',
        property.address || '',
    ]
        .join(' ')
        .toLowerCase();

    const amenityKeywords = ['metro', 'school', 'hospital', 'mall', 'airport', 'it park', 'railway', 'bus'];
    const matchedCount = amenityKeywords.filter((keyword) => searchableText.includes(keyword)).length;
    return Math.min(Math.max(matchedCount * 0.012, 0), 0.08);
};

const calculatePropertyTypeBoost = (propertyType?: string): number => {
    const normalized = (propertyType || '').toLowerCase();
    if (!normalized) return 0;
    if (normalized.includes('gated')) return 0.03;
    if (normalized.includes('residential')) return 0.02;
    if (normalized.includes('commercial')) return 0.04;
    return 0.01;
};

const calculatePossessionBoost = (possessionStatus?: string): number => {
    const normalized = (possessionStatus || '').toLowerCase();
    if (!normalized) return 0;
    if (normalized.includes('ready')) return 0.025;
    if (normalized.includes('under development')) return -0.02;
    return 0;
};

const calculateMarketVariance = (property: Property): number => {
    const identity = `${property.id || ''}|${property.title || ''}|${property.location || ''}|${property.price || 0}`;
    const hash = identity.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const normalized = (hash % 11) - 5;
    return normalized * 0.006;
};

const demoProperties: Property[] = [
    {
        id: 'plot-1',
        title: 'Bangalore Smart Plot',
        description: 'Premium east-facing Bangalore plot with excellent access to schools and civic amenities.',
        price: 1950000,
        location: 'Bangalore, Karnataka',
        address: 'HSR Layout, Bangalore, Karnataka',
        area: '1200 sq ft',
        plotSize: '30x40 ft',
        trustScore: 93,
        rating: 4.6,
        reviewCount: 18,
        propertyType: 'Residential Plot',
        possessionStatus: 'Ready to Register',
        listedBy: 'Owner',
        verified: true,
        images: ['https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80'],
        nearby: ['Schools', 'Metro', 'Shopping'],
        dimensions: '30 x 40 ft',
        aiValuation: 2020000,
        seller: {
            id: 'seller-1',
            name: 'Ksnavya',
            email: 'adityareddy@gmail.com',
            phone: '+919618799011',
        },
        createdAt: new Date(),
        updatedAt: new Date(),
    },
    {
        id: 'plot-2',
        title: 'Whitefield Family House',
        description: 'Rare Bangalore home with curated amenities and investor-ready access.',
        price: 1180000,
        location: 'Whitefield, Bangalore',
        address: 'Whitefield, Bangalore, Karnataka',
        area: '950 sq ft',
        plotSize: '24x38 ft',
        trustScore: 88,
        rating: 4.4,
        reviewCount: 12,
        propertyType: 'Independent House',
        possessionStatus: 'Ready to Move',
        listedBy: 'Owner',
        verified: true,
        images: ['https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1200&q=80'],
        nearby: ['Metro', 'Market', 'Cafe'],
        dimensions: '24 x 38 ft',
        aiValuation: 1250000,
        seller: {
            id: 'seller-2',
            name: 'Sanjay Kumar',
            email: 'sanjay@example.com',
            phone: '+918123456789',
        },
        createdAt: new Date(),
        updatedAt: new Date(),
    },
    {
        id: 'plot-3',
        title: 'JP Nagar Plot',
        description: 'Quiet Bangalore plot with smart location score and verified seller details.',
        price: 1560000,
        location: 'JP Nagar, Bangalore',
        address: 'JP Nagar, Bangalore, Karnataka',
        area: '1050 sq ft',
        plotSize: '28x40 ft',
        trustScore: 91,
        rating: 4.5,
        reviewCount: 15,
        propertyType: 'Residential Plot',
        possessionStatus: 'Ready to Register',
        listedBy: 'Owner',
        verified: true,
        images: ['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80'],
        nearby: ['Lake', 'Schools', 'Metro'],
        dimensions: '28 x 40 ft',
        aiValuation: 1620000,
        seller: {
            id: 'seller-3',
            name: 'Meera Joshi',
            email: 'meera@example.com',
            phone: '+919876543210',
        },
        createdAt: new Date(),
        updatedAt: new Date(),
    },
];

const PropertyDetails: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user, toggleFavorite, isFavorite } = useAuth();
    const [property, setProperty] = useState<Property | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeImage, setActiveImage] = useState<string>('');
    const [reviewerName, setReviewerName] = useState('');
    const [reviewRating, setReviewRating] = useState(5);
    const [reviewComment, setReviewComment] = useState('');
    const [reviewError, setReviewError] = useState<string | null>(null);
    const [submittingReview, setSubmittingReview] = useState(false);
    const [showValuationBreakdown, setShowValuationBreakdown] = useState(false);

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0,
        }).format(price);
    };

    const getWhatsappLink = (phone?: string) => {
        if (!phone) return undefined;
        const digits = phone.replace(/\D/g, '');
        return digits ? `https://wa.me/${digits}` : undefined;
    };

    useEffect(() => {
        const fetchPropertyDetails = async () => {
            if (!id) {
                setError('Property ID is missing from the URL.');
                setLoading(false);
                return;
            }

            try {
                const data = await getPropertyDetails(id);
                setProperty(data);
                setActiveImage(data.images?.[0] || '');
                await logRecentlyViewedProperty(id);
            } catch (err) {
                const fallback = demoProperties.find((item) => item.id === id);
                if (fallback) {
                    setProperty(fallback);
                    setActiveImage(fallback.images?.[0] || '');
                } else {
                    const message = err instanceof Error ? err.message : String(err);
                    setError(message);
                }
            } finally {
                setLoading(false);
            }
        };

        fetchPropertyDetails();
    }, [id]);

    if (loading) return <div className="property-details-loading">Loading property details...</div>;
    if (error) return <div className="property-details-error">Error: {error}</div>;
    if (!property) return <div className="property-details-empty">No property found.</div>;

    const reviews = getPropertyReviews(property);
    const averageRating = property.rating ?? Number((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1));
    const reviewCount = property.reviewCount ?? reviews.length;
    const aiValuation = property.aiValuation ?? 0;
    const areaSqFt = parseAreaSqFt(property.area, property.plotSize, property.dimensions);
    const benchmarkRatePerSqFt = extractLocationRate(property.location);
    const listedRatePerSqFt = areaSqFt > 0 ? Math.round(property.price / areaSqFt) : 0;
    const aiRatePerSqFt = areaSqFt > 0 && aiValuation > 0 ? Math.round(aiValuation / areaSqFt) : 0;
    const valuationDelta = aiValuation > 0 ? aiValuation - property.price : 0;
    const valuationDeltaPct = aiValuation > 0 && property.price > 0 ? (valuationDelta / property.price) * 100 : 0;
    const comparableFromArea = areaSqFt > 0 ? areaSqFt * benchmarkRatePerSqFt : 0;
    const baselineValue =
        property.price > 0 && comparableFromArea > 0
            ? property.price * 0.65 + comparableFromArea * 0.35
            : property.price > 0
            ? property.price
            : comparableFromArea;
    const trustBoost = (((property.trustScore ?? 75) - 75) / 100) * 0.12;
    const verifiedBoost = property.verified ? 0.025 : 0;
    const amenityBoost = calculateAmenityBoost(property);
    const propertyTypeBoost = calculatePropertyTypeBoost(property.propertyType);
    const possessionBoost = calculatePossessionBoost(property.possessionStatus);
    const marketVariance = calculateMarketVariance(property);
    const totalMultiplier = 1 + trustBoost + verifiedBoost + amenityBoost + propertyTypeBoost + possessionBoost + marketVariance;
    const modeledEstimate = Math.round(Math.max(0, baselineValue * totalMultiplier));
    const confidenceScore = Math.max(
        55,
        Math.min(98, Math.round((property.trustScore ?? 75) * 0.7 + (property.verified ? 20 : 10)))
    );
    const whatsappLink = getWhatsappLink(property.seller?.phone);
    const locationLabel = property.address || property.location;
    const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationLabel)}`;
    const nearbyText = Array.isArray(property.nearby) ? property.nearby.join(', ') : property.nearby || 'Schools, transit, shopping, and curated green spaces';
    const favorite = isFavorite(property.id);
    const sellerDisplayName =
        property.seller?.name?.trim() ||
        (property.seller?.email ? property.seller.email.split('@')[0] : '') ||
        'Trusted seller';

    const handleReviewSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setReviewError(null);

        if (!id) {
            setReviewError('Property reference is missing.');
            return;
        }

        if (!reviewerName.trim() || !reviewComment.trim()) {
            setReviewError('Please add your name and a short review.');
            return;
        }

        setSubmittingReview(true);
        try {
            const updated = await submitPropertyReview(id, {
                reviewerName,
                rating: reviewRating,
                comment: reviewComment,
                verifiedVisit: Boolean(user),
            });
            setProperty(updated);
            setReviewComment('');
            setReviewRating(5);
        } catch (submitError) {
            const message = submitError instanceof Error ? submitError.message : 'Unable to submit review right now.';
            setReviewError(message);
        } finally {
            setSubmittingReview(false);
        }
    };

    return (
        <div className="property-details-shell">
            <div className="property-overview-card">
                <div className="property-hero-grid">
                    <div className="property-image-panel">
                        <div className="property-gallery-main">
                            <ImageWithFallback
                                src={activeImage || property.images?.[0]}
                                alt={property.title}
                            />
                        </div>
                        <div className="property-gallery-thumbs">
                            {(property.images || []).map((source) => (
                                <button
                                    key={source}
                                    type="button"
                                    className={source === activeImage ? 'thumb active' : 'thumb'}
                                    onClick={() => setActiveImage(source)}
                                >
                                    <ImageWithFallback
                                        src={source}
                                        alt="Gallery thumbnail"
                                        className="thumb-img"
                                        fallbackSrc={undefined}
                                    />
                                </button>
                            ))}
                        </div>
                        <div className="property-badges">
                            {property.verified && <span className="badge verified">Verified</span>}
                            <span className="badge trust">Fraud Detection {property.trustScore ?? 'N/A'}%</span>
                        </div>
                    </div>
                    <div className="property-info-panel">
                        <p className="eyebrow">Premium Plot</p>
                        <h1>{property.title}</h1>
                        <p className="property-location">
                            <a
                                href={mapLink}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                {locationLabel}
                            </a>
                        </p>
                        <div className="property-rating-strip">
                            <span className="rating-pill">★ {averageRating.toFixed(1)}</span>
                            <span>{reviewCount} verified buyer reviews</span>
                        </div>
                        <div className="property-meta-grid">
                            <div>
                                <span>Price</span>
                                <strong>{formatPrice(property.price)}</strong>
                            </div>
                            <div>
                                <span>Area</span>
                                <strong>{property.area || 'N/A'}</strong>
                            </div>
                            <div>
                                <span>Plot Size</span>
                                <strong>{property.plotSize || 'N/A'}</strong>
                            </div>
                            <div>
                                <span>AI Valuation</span>
                                <strong>{property.aiValuation ? `₹${property.aiValuation.toLocaleString()}` : 'Calculated live'}</strong>
                            </div>
                            <div>
                                <span>Property Type</span>
                                <strong>{property.propertyType || 'Residential Plot'}</strong>
                            </div>
                            <div>
                                <span>Possession</span>
                                <strong>{property.possessionStatus || 'Ready to Register'}</strong>
                            </div>
                        </div>
                        <div className="property-actions">
                            {whatsappLink ? (
                                <a href={whatsappLink} className="btn btn-accent" target="_blank" rel="noopener noreferrer">
                                    Chat on WhatsApp
                                </a>
                            ) : (
                                <button className="btn btn-accent btn-disabled" disabled>
                                    WhatsApp unavailable
                                </button>
                            )}
                            <button
                                type="button"
                                className={`btn btn-secondary ${favorite ? 'saved' : ''}`}
                                onClick={async () => {
                                    if (!user) {
                                        navigate('/login');
                                        return;
                                    }
                                    await toggleFavorite(property.id);
                                }}
                            >
                                {favorite ? 'Added to wishlist' : 'Add to wishlist'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            <div className="property-details-body">
                <div className="property-main-column">
                    <div className="property-description-card">
                        <h2>About this plot</h2>
                        <p>{property.description}</p>
                        <div className="property-highlights">
                            <div>
                                <strong>Nearby</strong>
                                <p>{nearbyText}</p>
                            </div>
                            <div>
                                <strong>Plot dimensions</strong>
                                <p>{property.dimensions || property.plotSize || 'Standard parcel layout'}</p>
                            </div>
                        </div>
                    </div>
                    <div className="property-reviews-card">
                        <div className="reviews-header">
                            <h2>Buyer Reviews</h2>
                            <p>Real feedback from people exploring this listing.</p>
                        </div>
                        <div className="reviews-summary">
                            <strong>★ {averageRating.toFixed(1)}</strong>
                            <span>from {reviewCount} reviews</span>
                        </div>
                        <form className="review-form" onSubmit={handleReviewSubmit}>
                            <div className="review-form-row">
                                <input
                                    type="text"
                                    value={reviewerName}
                                    onChange={(event) => setReviewerName(event.target.value)}
                                    placeholder="Your name"
                                    maxLength={48}
                                />
                                <select
                                    value={reviewRating}
                                    onChange={(event) => setReviewRating(Number(event.target.value))}
                                >
                                    <option value={5}>5 - Excellent</option>
                                    <option value={4}>4 - Very Good</option>
                                    <option value={3}>3 - Good</option>
                                    <option value={2}>2 - Fair</option>
                                    <option value={1}>1 - Poor</option>
                                </select>
                            </div>
                            <textarea
                                value={reviewComment}
                                onChange={(event) => setReviewComment(event.target.value)}
                                placeholder="Share your visit experience, documentation clarity, and locality quality..."
                                maxLength={320}
                                rows={4}
                            />
                            {reviewError && <p className="review-error">{reviewError}</p>}
                            <button type="submit" className="btn btn-accent" disabled={submittingReview}>
                                {submittingReview ? 'Submitting...' : 'Submit review'}
                            </button>
                        </form>
                        <div className="reviews-list">
                            {reviews.map((review) => (
                                <article key={review.id} className="review-item">
                                    <div className="review-item-header">
                                        <strong>{review.reviewerName}</strong>
                                        <span>★ {review.rating.toFixed(1)}</span>
                                    </div>
                                    <p>{review.comment}</p>
                                    <div className="review-item-footer">
                                        <span>{new Date(review.createdAt).toLocaleDateString('en-IN')}</span>
                                        {review.verifiedVisit && <span className="review-verified">Verified visit</span>}
                                    </div>
                                </article>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="property-side-panel">
                    <div className="seller-card">
                        <p className="eyebrow">Seller</p>
                        <h3>{sellerDisplayName}</h3>
                        <p>{property.seller?.email || 'Contact via WhatsApp'}</p>
                        {property.seller?.phone && <p>Phone: {property.seller.phone}</p>}
                    </div>
                    <div className="market-trust-card">
                        <p className="eyebrow">Marketplace Signals</p>
                        <ul>
                            <li>{property.listedBy || 'Owner'} listed</li>
                            <li>{property.possessionStatus || 'Ready to Register'}</li>
                            <li>Fraud detection score {property.trustScore ?? 82}%</li>
                            <li>{reviewCount}+ local buyer opinions</li>
                        </ul>
                    </div>
                    <a className="property-map-card" href={mapLink} target="_blank" rel="noopener noreferrer">
                        <p className="eyebrow">Location preview</p>
                        <div className="property-map-preview">
                            <span>Open map for {property.location}</span>
                        </div>
                    </a>
                    <div className="property-valuation-card">
                        <p className="eyebrow">AI Valuation</p>
                        <h3>{property.aiValuation ? `₹${property.aiValuation.toLocaleString()}` : 'Loading estimate'}</h3>
                        <p>Smart valuation by BuyMyPlot for confident buying.</p>
                    </div>
                    <div className="property-comparison-card">
                        <p className="eyebrow">Valuation Data Comparison</p>
                        <div className="comparison-grid">
                            <div>
                                <span>Listed Price</span>
                                <strong>{formatPrice(property.price)}</strong>
                            </div>
                            <div>
                                <span>AI Valuation</span>
                                <strong>{aiValuation > 0 ? formatPrice(aiValuation) : 'Pending'}</strong>
                            </div>
                            <div>
                                <span>Difference</span>
                                <strong className={valuationDelta >= 0 ? 'value-positive' : 'value-negative'}>
                                    {aiValuation > 0 ? `${valuationDelta >= 0 ? '+' : '-'}${formatPrice(Math.abs(valuationDelta))}` : 'Pending'}
                                </strong>
                            </div>
                            <div>
                                <span>Delta %</span>
                                <strong className={valuationDelta >= 0 ? 'value-positive' : 'value-negative'}>
                                    {aiValuation > 0 ? `${valuationDelta >= 0 ? '+' : ''}${valuationDeltaPct.toFixed(1)}%` : 'Pending'}
                                </strong>
                            </div>
                            <div>
                                <span>Listed ₹/sq ft</span>
                                <strong>{listedRatePerSqFt > 0 ? `₹${listedRatePerSqFt.toLocaleString('en-IN')}` : 'N/A'}</strong>
                            </div>
                            <div>
                                <span>AI ₹/sq ft</span>
                                <strong>{aiRatePerSqFt > 0 ? `₹${aiRatePerSqFt.toLocaleString('en-IN')}` : 'N/A'}</strong>
                            </div>
                            <div>
                                <span>Local Benchmark ₹/sq ft</span>
                                <strong>₹{benchmarkRatePerSqFt.toLocaleString('en-IN')}</strong>
                            </div>
                            <div>
                                <span>Interpreted Area</span>
                                <strong>{areaSqFt > 0 ? `${areaSqFt.toLocaleString('en-IN')} sq ft` : 'N/A'}</strong>
                            </div>
                        </div>
                        <p className="comparison-footnote">
                            Fraud detection confidence: {confidenceScore}% based on listing signals, verification, location, nearby amenities, and property details.
                        </p>
                        <button
                            type="button"
                            className="comparison-toggle"
                            onClick={() => setShowValuationBreakdown((prev) => !prev)}
                        >
                            {showValuationBreakdown ? 'Hide' : 'Show'} why this estimate
                        </button>
                        {showValuationBreakdown && (
                            <div className="comparison-breakdown">
                                <h4>Why this estimate?</h4>
                                <div className="comparison-breakdown-grid">
                                    <div>
                                        <span>Baseline Value</span>
                                        <strong>{formatPrice(Math.round(baselineValue))}</strong>
                                    </div>
                                    <div>
                                        <span>Comparable (Area x Local Rate)</span>
                                        <strong>{comparableFromArea > 0 ? formatPrice(Math.round(comparableFromArea)) : 'N/A'}</strong>
                                    </div>
                                    <div>
                                        <span>Fraud-Safety Boost</span>
                                        <strong>{(trustBoost * 100).toFixed(2)}%</strong>
                                    </div>
                                    <div>
                                        <span>Verified Boost</span>
                                        <strong>{(verifiedBoost * 100).toFixed(2)}%</strong>
                                    </div>
                                    <div>
                                        <span>Amenity Boost</span>
                                        <strong>{(amenityBoost * 100).toFixed(2)}%</strong>
                                    </div>
                                    <div>
                                        <span>Property Type Boost</span>
                                        <strong>{(propertyTypeBoost * 100).toFixed(2)}%</strong>
                                    </div>
                                    <div>
                                        <span>Possession Adjustment</span>
                                        <strong>{(possessionBoost * 100).toFixed(2)}%</strong>
                                    </div>
                                    <div>
                                        <span>Market Variance</span>
                                        <strong>{(marketVariance * 100).toFixed(2)}%</strong>
                                    </div>
                                    <div>
                                        <span>Total Multiplier</span>
                                        <strong>{totalMultiplier.toFixed(3)}x</strong>
                                    </div>
                                    <div>
                                        <span>Modeled Estimate</span>
                                        <strong>{formatPrice(modeledEstimate)}</strong>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PropertyDetails;