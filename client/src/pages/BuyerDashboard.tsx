import React, { useEffect, useState } from 'react';
import { fetchListings } from '../services/api';
import PropertyCard from '../components/listings/PropertyCard';
import AiAssistant from '../components/AiAssistant';
import { Property } from '../types';

const BuyerDashboard: React.FC = () => {
    const [properties, setProperties] = useState<Property[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [errorMessage, setErrorMessage] = useState<string>('');

    useEffect(() => {
        const loadListings = async () => {
            try {
                const listings = await fetchListings();
                setProperties(listings);
            } catch (error: any) {
                setErrorMessage('Unable to load available estates right now.');
                console.error('BuyerDashboard load error:', error);
            } finally {
                setLoading(false);
            }
        };

        loadListings();
    }, []);

    if (loading) {
        return <div>Loading available estates...</div>;
    }

    return (
        <div className="buyer-dashboard">
            <h1>Available Estates</h1>
            {errorMessage && <p className="error-message">{errorMessage}</p>}
            <div className="property-list">
                {properties.length > 0 ? (
                    properties.map((property) => (
                        <PropertyCard key={property.id} property={property} />
                    ))
                ) : (
                    <p>No properties are available yet. Sellers can add listings from the seller dashboard.</p>
                )}
            </div>
            <AiAssistant />
        </div>
    );
};

export default BuyerDashboard;