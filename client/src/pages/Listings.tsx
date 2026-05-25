import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchListings } from '../services/api';
import ListingCard from '../components/listings/ListingCard';
import { Property } from '../types';
import './Listings.css';

const LOCATION_OPTIONS = ['Bangalore', 'Whitefield', 'Electronic City', 'JP Nagar', 'HSR Layout', 'Koramangala', 'Indiranagar', 'Mysore'];
const MAX_PRICE_OPTIONS = ['5000000', '10000000', '20000000', '50000000'];
const PLOT_SIZE_OPTIONS = ['20x30', '30x40', '30x50', '40x60', '1200 sq ft', '1500 sq ft', '2400 sq ft', '1 acre'];
const NEARBY_OPTIONS = ['Metro Station', 'Railway Station', 'Bus Stand', 'Schools', 'Hospitals', 'IT Park', 'Airport', 'Shopping Mall'];

const mockListings: Property[] = [
    {
        id: 'elite-1',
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
        createdAt: new Date(),
        updatedAt: new Date(),
    },
    {
        id: 'elite-2',
        title: 'Whitefield Family House',
        description: 'A Bangalore home with curated amenities and investor-ready access.',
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
        createdAt: new Date(),
        updatedAt: new Date(),
    },
    {
        id: 'elite-3',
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
        createdAt: new Date(),
        updatedAt: new Date(),
    },
    {
        id: 'elite-4',
        title: 'Electronic City Plot',
        description: 'Well-connected Bangalore land near schools, malls, and transit corridors.',
        price: 1320000,
        location: 'Electronic City, Bangalore',
        address: 'Electronic City, Bangalore, Karnataka',
        area: '1100 sq ft',
        plotSize: '30x36 ft',
        trustScore: 89,
        rating: 4.2,
        reviewCount: 9,
        propertyType: 'Gated Community Plot',
        possessionStatus: 'Under Development',
        listedBy: 'Owner',
        verified: false,
        images: ['https://images.unsplash.com/photo-1560448075-bb7b5d3f7a07?auto=format&fit=crop&w=1200&q=80'],
        createdAt: new Date(),
        updatedAt: new Date(),
    },
];

const Listings: React.FC = () => {
    const [searchParams] = useSearchParams();
    const [listings, setListings] = useState<Property[]>([]);
    const [loading, setLoading] = useState(true);
    const [warning, setWarning] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [locationFilter, setLocationFilter] = useState('');
    const [locationChoice, setLocationChoice] = useState('');
    const [minPrice, setMinPrice] = useState('1000000');
    const [maxPrice, setMaxPrice] = useState('');
    const [maxPriceChoice, setMaxPriceChoice] = useState('');
    const [plotSizeFilter, setPlotSizeFilter] = useState('');
    const [plotSizeChoice, setPlotSizeChoice] = useState('');
    const [nearbyFilter, setNearbyFilter] = useState('');
    const [nearbyChoice, setNearbyChoice] = useState('');
    const itemsPerPage = 12;

    useEffect(() => {
        const loadListings = async () => {
            setLoading(true);
            setWarning(null);

            try {
                const response = await fetchListings();
                if (Array.isArray(response)) {
                    setListings(response);
                } else {
                    setListings(mockListings);
                    setWarning('Showing demo listings while server data is unavailable.');
                }
            } catch (err) {
                console.warn('Listings fetch failed, using demo data.', err);
                setListings(mockListings);
                setWarning('Loaded demo listings because the server is unavailable.');
            } finally {
                setLoading(false);
            }
        };

        loadListings();
    }, []);

    useEffect(() => {
        const location = searchParams.get('location') ?? '';
        const budget = searchParams.get('budget') ?? '';
        const plotSize = searchParams.get('plotSize') ?? '';
        const nearby = searchParams.get('nearby') ?? '';
        const sanitizedBudget = budget.replace(/[^0-9]/g, '');

        setLocationFilter(location);
        setLocationChoice(location ? (LOCATION_OPTIONS.includes(location) ? location : 'other') : '');
        setPlotSizeFilter(plotSize);
        setPlotSizeChoice(plotSize ? (PLOT_SIZE_OPTIONS.includes(plotSize) ? plotSize : 'other') : '');
        setNearbyFilter(nearby);
        setNearbyChoice(nearby ? (NEARBY_OPTIONS.includes(nearby) ? nearby : 'other') : '');
        setMaxPrice(sanitizedBudget);
        setMaxPriceChoice(sanitizedBudget ? (MAX_PRICE_OPTIONS.includes(sanitizedBudget) ? sanitizedBudget : 'other') : '');
    }, [searchParams.toString()]);

    useEffect(() => {
        setCurrentPage(1);
    }, [locationFilter, minPrice, maxPrice, plotSizeFilter, nearbyFilter]);

    const filteredListings = listings.filter((listing) => {
        const matchesLocation = locationFilter
            ? listing.location.toLowerCase().includes(locationFilter.toLowerCase())
            : true;

        const minValue = Math.max(1000000, Number(minPrice) || 1000000);
        const maxValue = Number(maxPrice) || Number.MAX_SAFE_INTEGER;
        const matchesPrice = listing.price >= minValue && listing.price <= maxValue;

        const matchesPlotSize = plotSizeFilter
            ? listing.plotSize?.toLowerCase().includes(plotSizeFilter.toLowerCase())
            : true;

        const nearbyTerms = nearbyFilter
            .toLowerCase()
            .split(',')
            .map((term) => term.trim())
            .filter(Boolean);

        const nearbyHaystack = [
            listing.description,
            listing.location,
            listing.address,
            Array.isArray(listing.nearby) ? listing.nearby.join(' ') : listing.nearby,
        ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();

        const matchesNearby = nearbyTerms.length > 0
            ? nearbyTerms.every((term) => nearbyHaystack.includes(term))
            : true;

        return matchesLocation && matchesPrice && matchesPlotSize && matchesNearby;
    });

    const activeFilters = [
        locationFilter && `Location: ${locationFilter}`,
        minPrice && `Min Price: ₹${Number(minPrice).toLocaleString('en-IN')}`,
        maxPrice && `Max Price: ₹${Number(maxPrice).toLocaleString('en-IN')}`,
        plotSizeFilter && `Plot Size: ${plotSizeFilter}`,
        nearbyFilter && `Nearby: ${nearbyFilter}`,
    ].filter(Boolean) as string[];

    const totalPages = Math.max(1, Math.ceil(filteredListings.length / itemsPerPage));
    const pageListings = filteredListings.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const handleNextPage = () => {
        if (currentPage < totalPages) {
            setCurrentPage(currentPage + 1);
        }
    };

    const handlePreviousPage = () => {
        if (currentPage > 1) {
            setCurrentPage(currentPage - 1);
        }
    };

    if (loading) {
        return <div className="listings-loading">Loading listings...</div>;
    }

    return (
        <div className="listings-container">
            <div className="listings-header">
                <div>
                    <p className="eyebrow">Property Listings</p>
                    <h1>Find the perfect plot with AI-backed filters.</h1>
                    <p className="listing-subtitle">Filter by price, area, district, and nearby facilities.</p>
                </div>
                {warning && <div className="listings-warning">{warning}</div>}
            </div>

            {activeFilters.length > 0 && (
                <div className="listings-active-filters">
                    <span>Active filters:</span>
                    <div className="active-filter-tags">
                        {activeFilters.map((filter) => (
                            <span key={filter} className="filter-tag">{filter}</span>
                        ))}
                    </div>
                </div>
            )}

            <div className="listings-filters">
                <div className="filter-group">
                    <label>Location</label>
                    <select
                        value={locationChoice}
                        onChange={(e) => {
                            const nextChoice = e.target.value;
                            setLocationChoice(nextChoice);
                            if (nextChoice === '' || nextChoice === 'other') {
                                setLocationFilter('');
                                return;
                            }
                            setLocationFilter(nextChoice);
                        }}
                    >
                        <option value="">Select location</option>
                        {LOCATION_OPTIONS.map((option) => (
                            <option key={option} value={option}>{option}</option>
                        ))}
                        <option value="other">Other</option>
                    </select>
                    {locationChoice === 'other' && (
                        <input
                            value={locationFilter}
                            onChange={(e) => setLocationFilter(e.target.value)}
                            placeholder="Enter other location"
                        />
                    )}
                </div>
                <div className="filter-group">
                    <label>Min Price (Above ₹10,00,000)</label>
                    <input
                        type="number"
                        value={minPrice}
                        min={1000000}
                        step={100000}
                        onChange={(e) => {
                            const value = e.target.value;
                            if (!value) {
                                setMinPrice('1000000');
                                return;
                            }
                            const parsed = Number(value);
                            if (!Number.isFinite(parsed)) {
                                setMinPrice('1000000');
                                return;
                            }
                            setMinPrice(String(Math.max(1000000, parsed)));
                        }}
                        placeholder="1000000"
                    />
                </div>
                <div className="filter-group">
                    <label>Max Price</label>
                    <select
                        value={maxPriceChoice}
                        onChange={(e) => {
                            const nextChoice = e.target.value;
                            setMaxPriceChoice(nextChoice);
                            if (nextChoice === '' || nextChoice === 'other') {
                                setMaxPrice('');
                                return;
                            }
                            setMaxPrice(nextChoice);
                        }}
                    >
                        <option value="">Any max price</option>
                        {MAX_PRICE_OPTIONS.map((option) => (
                            <option key={option} value={option}>₹{Number(option).toLocaleString('en-IN')}</option>
                        ))}
                        <option value="other">Other</option>
                    </select>
                    {maxPriceChoice === 'other' && (
                        <input
                            type="number"
                            value={maxPrice}
                            min={1000000}
                            step={100000}
                            onChange={(e) => setMaxPrice(e.target.value)}
                            placeholder="Enter other max price"
                        />
                    )}
                </div>
                <div className="filter-group">
                    <label>Plot Size</label>
                    <select
                        value={plotSizeChoice}
                        onChange={(e) => {
                            const nextChoice = e.target.value;
                            setPlotSizeChoice(nextChoice);
                            if (nextChoice === '' || nextChoice === 'other') {
                                setPlotSizeFilter('');
                                return;
                            }
                            setPlotSizeFilter(nextChoice);
                        }}
                    >
                        <option value="">Any plot size</option>
                        {PLOT_SIZE_OPTIONS.map((option) => (
                            <option key={option} value={option}>{option}</option>
                        ))}
                        <option value="other">Other</option>
                    </select>
                    {plotSizeChoice === 'other' && (
                        <input
                            value={plotSizeFilter}
                            onChange={(e) => setPlotSizeFilter(e.target.value)}
                            placeholder="Enter other plot size"
                        />
                    )}
                </div>
                <div className="filter-group">
                    <label>Nearby Facility</label>
                    <select
                        value={nearbyChoice}
                        onChange={(e) => {
                            const nextChoice = e.target.value;
                            setNearbyChoice(nextChoice);
                            if (nextChoice === '' || nextChoice === 'other') {
                                setNearbyFilter('');
                                return;
                            }
                            setNearbyFilter(nextChoice);
                        }}
                    >
                        <option value="">Any nearby facility</option>
                        {NEARBY_OPTIONS.map((option) => (
                            <option key={option} value={option}>{option}</option>
                        ))}
                        <option value="other">Other</option>
                    </select>
                    {nearbyChoice === 'other' && (
                        <input
                            value={nearbyFilter}
                            onChange={(e) => setNearbyFilter(e.target.value)}
                            placeholder="Enter other nearby place"
                        />
                    )}
                </div>
            </div>

            <div className="listings-grid">
                {pageListings.length > 0 ? (
                    pageListings.map((listing) => (
                        <ListingCard key={listing.id} listing={listing} />
                    ))
                ) : (
                    <div className="listings-empty">No listings match your filters.</div>
                )}
            </div>

            <div className="listings-pagination">
                <button onClick={handlePreviousPage} disabled={currentPage === 1} className="btn btn-secondary">
                    ← Previous
                </button>
                <span className="page-info">Page {currentPage} of {totalPages}</span>
                <button onClick={handleNextPage} disabled={currentPage === totalPages} className="btn btn-secondary">
                    Next →
                </button>
            </div>
        </div>
    );
};

export default Listings;