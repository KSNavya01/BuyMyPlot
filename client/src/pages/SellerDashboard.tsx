import React, { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import { fetchUserProperties, createListing, deleteProperty } from '../services/api';
import PropertyCard from '../components/listings/PropertyCard';
import AiAssistant from '../components/AiAssistant';
import { Property } from '../types';

const SellerDashboard: React.FC = () => {
    const { user } = useAuth();
    const [properties, setProperties] = useState<Property[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        price: '',
        area: '',
        location: '',
        address: '',
        imageUrls: ['', '', '', '', ''],
        phone: '',
    });

    useEffect(() => {
        const loadProperties = async () => {
            if (!user) {
                setLoading(false);
                return;
            }

            try {
                const userProperties = await fetchUserProperties(user.id, user.email);
                setProperties(userProperties);
            } catch (error: any) {
                console.error('SellerDashboard load error:', error);
                setErrorMessage('Unable to load your properties right now.');
            } finally {
                setLoading(false);
            }
        };

        loadProperties();
    }, [user]);

    const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = event.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleImageUrlChange = (index: number, value: string) => {
        setFormData((prev) => {
            const imageUrls = [...prev.imageUrls];
            imageUrls[index] = value;
            return { ...prev, imageUrls };
        });
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!user) {
            setErrorMessage('Please log in as a seller to upload properties.');
            return;
        }

        const images = formData.imageUrls.filter(Boolean).slice(0, 5);
        const newListing = await createListing({
            title: formData.title,
            description: formData.description,
            price: Number(formData.price),
            area: formData.area,
            plotSize: formData.area,
            location: formData.location,
            address: formData.address,
            images,
            seller: {
                id: user.id,
                name: user.name,
                email: user.email,
                phone: formData.phone || undefined,
            },
        });

        setProperties((prev) => [newListing, ...prev]);
        setFormData({ title: '', description: '', price: '', area: '', location: '', address: '', imageUrls: ['', '', '', '', ''], phone: '' });
        setErrorMessage(null);
    };

    const handleDelete = async (propertyId: string) => {
        await deleteProperty(propertyId);
        setProperties(properties.filter(property => property.id !== propertyId));
    };

    if (!user) {
        return (
            <div className="seller-dashboard">
                <h1>Seller Upload</h1>
                <p>Please login as a seller to upload your homes.</p>
            </div>
        );
    }

    if (user.userType !== 'seller') {
        return (
            <div className="seller-dashboard">
                <h1>Seller Upload</h1>
                <p>Only sellers can upload new properties. Please use a seller account.</p>
            </div>
        );
    }

    if (loading) {
        return <div>Loading your property uploads...</div>;
    }

    return (
        <div className="seller-dashboard">
            <h1>Upload Your Property</h1>
            {errorMessage && <p className="error-message">{errorMessage}</p>}
            <form className="seller-form" onSubmit={handleSubmit}>
                <div className="form-row">
                    <label>Title (Mandatory)</label>
                    <input name="title" value={formData.title} onChange={handleChange} required />
                </div>
                <div className="form-row">
                    <label>Location (Mandatory)</label>
                    <input name="location" value={formData.location} onChange={handleChange} required />
                </div>
                <div className="form-row">
                    <label>Price (INR) (Negotiable)</label>
                    <input name="price" type="number" value={formData.price} onChange={handleChange} required />
                </div>
                <div className="form-row">
                    <label>Area of Land (Mandatory)</label>
                    <input
                        name="area"
                        value={formData.area}
                        onChange={handleChange}
                        placeholder="e.g. 1200 sq ft or 2 acres"
                        required
                    />
                </div>
                <div className="form-row">
                    <label>Plot Address (Mandatory)</label>
                    <input name="address" value={formData.address} onChange={handleChange} placeholder="e.g. 12 MG Road, Bangalore" required />
                </div>
                <div className="form-row image-url-row">
                    <label>Image URLs (up to 5) (Mandatory)</label>
                    <div className="image-url-inputs">
                        {formData.imageUrls.map((url, index) => (
                            <input
                                key={index}
                                type="url"
                                name={`imageUrl-${index}`}
                                value={url}
                                onChange={(event) => handleImageUrlChange(index, event.target.value)}
                                placeholder={`Image URL ${index + 1}`}
                                required={index === 0}
                            />
                        ))}
                    </div>
                    <small className="image-url-help">
                        Accepted: public image links starting with http:// or https://. Preferred formats: JPG, JPEG, PNG, WEBP, GIF. At least 1 URL is required.
                    </small>
                </div>
                <div className="form-row">
                    <label>Seller Phone (Mandatory)</label>
                    <input name="phone" value={formData.phone} onChange={handleChange} placeholder="e.g. +91 9876543210" required />
                </div>
                <div className="form-row">
                    <label>Description (Optional)</label>
                    <textarea name="description" value={formData.description} onChange={handleChange} rows={4} />
                </div>
                <button type="submit" className="cta-button">Upload Property</button>
            </form>

            <section className="seller-listings">
                <h2>Your Listings</h2>
                {properties.length === 0 ? (
                    <p>No properties uploaded yet. Use the form above to add your home.</p>
                ) : (
                    <div className="property-list">
                        {properties.map((property) => (
                            <PropertyCard
                                key={property.id}
                                property={property}
                                onDelete={handleDelete}
                            />
                        ))}
                    </div>
                )}
            </section>
            <AiAssistant />
        </div>
    );
};

export default SellerDashboard;