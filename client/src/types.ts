export interface SellerInfo {
    id: string;
    name: string;
    email: string;
    phone?: string;
}

export interface Review {
    id: string;
    reviewerName: string;
    rating: number;
    comment: string;
    createdAt: Date;
    verifiedVisit?: boolean;
}

export interface Property {
    id: string;
    title: string;
    description: string;
    price: number;
    location: string;
    images: string[];
    seller?: SellerInfo;
    createdAt: Date;
    updatedAt: Date;
    trustScore?: number;
    area?: string;
    plotSize?: string;
    verified?: boolean;
    address?: string;
    nearby?: string[];
    dimensions?: string;
    aiValuation?: number;
    reviews?: Review[];
    rating?: number;
    reviewCount?: number;
    propertyType?: string;
    possessionStatus?: string;
    listedBy?: string;
}

export interface User {
    id: string;
    name: string;
    email: string;
    role: 'buyer' | 'seller';
    createdAt: Date;
    updatedAt: Date;
}

export interface ChatMessage {
    id: string;
    senderId: string;
    receiverId: string;
    propertyId: string;
    content: string;
    timestamp: Date;
}

export interface ListingFilter {
    location?: string;
    minPrice?: number;
    maxPrice?: number;
    bedrooms?: number;
    bathrooms?: number;
    propertyType?: string;
}