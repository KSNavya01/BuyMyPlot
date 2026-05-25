import axios from 'axios';
import { Property, Review } from '../types';

const envApiUrl = (globalThis as any)?.process?.env?.REACT_APP_API_URL as string | undefined;
const API_BASE_URL = (
    envApiUrl ||
    (window.location.hostname === 'localhost' ? 'http://localhost:5000/api' : '/api')
).replace(/\/$/, '');
const LOCAL_PROPERTIES_KEY = 'byMyPlotLocalProperties';
const LOCAL_SAVED_KEY = 'byMyPlotSavedProperties';
const LOCAL_RECENTLY_VIEWED_KEY = 'byMyPlotRecentlyViewed';
const LOCAL_MIGRATION_TRACKER_KEY = 'byMyPlotListingsMigrationTracker';
const LOCAL_PENDING_LISTINGS_KEY = 'byMyPlotPendingListings';
const LOCAL_LISTING_STORE_VERSION_KEY = 'byMyPlotListingStoreVersion';
const CURRENT_LISTING_STORE_VERSION = '2026-05-fresh-reset-v2';
const SHARED_STORAGE_COOKIE_DAYS = 30;

const buildCookieName = (key: string): string => `bmp_${encodeURIComponent(key)}`;

const writeCookie = (key: string, value: string): void => {
    const expires = new Date(Date.now() + SHARED_STORAGE_COOKIE_DAYS * 24 * 60 * 60 * 1000).toUTCString();
    document.cookie = `${buildCookieName(key)}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
};

const readCookie = (key: string): string | null => {
    const cookieName = `${buildCookieName(key)}=`;
    const cookies = document.cookie ? document.cookie.split('; ') : [];

    for (const cookieEntry of cookies) {
        if (cookieEntry.startsWith(cookieName)) {
            return decodeURIComponent(cookieEntry.slice(cookieName.length));
        }
    }

    return null;
};

const removeCookie = (key: string): void => {
    document.cookie = `${buildCookieName(key)}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
};

const getStoredValue = (key: string): string | null => {
    const fromLocalStorage = localStorage.getItem(key);
    if (fromLocalStorage !== null) {
        return fromLocalStorage;
    }

    const fromCookie = readCookie(key);
    if (fromCookie !== null) {
        localStorage.setItem(key, fromCookie);
    }

    return fromCookie;
};

const setStoredValue = (key: string, value: string): void => {
    localStorage.setItem(key, value);
    writeCookie(key, value);
};

const removeStoredValue = (key: string): void => {
    localStorage.removeItem(key);
    removeCookie(key);
};

let listingStoreInitialized = false;

const ensureListingStoreVersion = (): void => {
    if (listingStoreInitialized) {
        return;
    }

    const version = getStoredValue(LOCAL_LISTING_STORE_VERSION_KEY);
    if (version !== CURRENT_LISTING_STORE_VERSION) {
        removeStoredValue(LOCAL_PROPERTIES_KEY);
        removeStoredValue(LOCAL_PENDING_LISTINGS_KEY);
        removeStoredValue(LOCAL_SAVED_KEY);
        removeStoredValue(LOCAL_RECENTLY_VIEWED_KEY);
        removeStoredValue(LOCAL_MIGRATION_TRACKER_KEY);
        setStoredValue(LOCAL_LISTING_STORE_VERSION_KEY, CURRENT_LISTING_STORE_VERSION);
    }

    listingStoreInitialized = true;
};

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const toNumber = (value: unknown): number => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
};

const listingFallbackImages = [
    'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1560448075-bb7b5d3f7a07?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
];

const sanitizeImageUrl = (value: unknown): string | null => {
    if (typeof value !== 'string') {
        return null;
    }

    const trimmed = value.trim();
    if (!trimmed) {
        return null;
    }

    const extracted = trimmed.match(/https?:\/\/[^\s"')]+/i)?.[0] || trimmed;
    return /^https?:\/\//i.test(extracted) ? extracted : null;
};

const createImageSeed = (property: Partial<Property>): string => {
    return `${property.id || ''}|${property.title || ''}|${property.location || ''}`;
};

const getFallbackImages = (seed: string, count = 3): string[] => {
    const hash = seed.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return Array.from({ length: count }, (_, index) => {
        const imageIndex = (hash + index) % listingFallbackImages.length;
        return listingFallbackImages[imageIndex];
    });
};

const resolveListingImages = (property: Partial<Property>): string[] => {
    const source = Array.isArray(property.images) ? property.images : [];
    const clean = source
        .map(sanitizeImageUrl)
        .filter((url): url is string => Boolean(url))
        .filter((url, index, arr) => arr.indexOf(url) === index);

    if (clean.length > 0) {
        return clean;
    }

    return getFallbackImages(createImageSeed(property));
};

const normalizeTrustScore = (value: unknown): number | undefined => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
        return undefined;
    }

    return Math.round(clamp(parsed, 0, 100));
};

const resolveTrustScore = (listingData: Partial<Property>): number => {
    const normalizedScore = normalizeTrustScore(listingData.trustScore);
    // Legacy uploads used a constant fallback score of 82. Recalculate those.
    if (normalizedScore !== undefined && normalizedScore !== 82) {
        return normalizedScore;
    }

    return calculateTrustScore(listingData);
};

const calculateTrustScore = (listingData: Partial<Property>): number => {
    let score = 58;

    const imagesCount = Array.isArray(listingData.images) ? listingData.images.filter(Boolean).length : 0;
    if (imagesCount > 0) score += 6;
    if (imagesCount >= 3) score += 4;

    const descriptionLength = listingData.description?.trim().length || 0;
    if (descriptionLength >= 40) score += 4;
    if (descriptionLength >= 100) score += 4;

    if (listingData.location?.trim()) score += 4;
    if (listingData.address?.trim()) score += 4;
    if (listingData.area?.trim() || listingData.plotSize?.trim()) score += 4;

    if (listingData.seller?.name?.trim()) score += 2;
    if (listingData.seller?.email?.trim()) score += 3;
    if (listingData.seller?.phone?.trim()) score += 2;

    if (listingData.verified) score += 7;
    if ((listingData.nearby?.length || 0) >= 2) score += 2;

    const price = toNumber(listingData.price);
    if (price > 0) score += 4;

    const identity = `${listingData.id || ''}|${listingData.title || ''}|${listingData.location || ''}|${price}`;
    const variance = identity
        .split('')
        .reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 9;

    score += variance;
    return Math.round(clamp(score, 55, 98));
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

const calculateAmenityBoost = (listingData: Partial<Property>): number => {
    const searchableText = [
        Array.isArray(listingData.nearby) ? listingData.nearby.join(' ') : '',
        listingData.description || '',
        listingData.location || '',
        listingData.address || '',
    ]
        .join(' ')
        .toLowerCase();

    const amenityKeywords = ['metro', 'school', 'hospital', 'mall', 'airport', 'it park', 'railway', 'bus'];
    const matchedCount = amenityKeywords.filter((keyword) => searchableText.includes(keyword)).length;
    return clamp(matchedCount * 0.012, 0, 0.08);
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

const calculateMarketVariance = (listingData: Partial<Property>): number => {
    const identity = `${listingData.id || ''}|${listingData.title || ''}|${listingData.location || ''}|${toNumber(listingData.price)}`;
    const hash = identity.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const normalized = (hash % 11) - 5;
    return normalized * 0.006;
};

const calculateAiValuation = (listingData: Partial<Property>): number => {
    const explicitValuation = toNumber(listingData.aiValuation);
    if (explicitValuation > 0) {
        return Math.round(explicitValuation);
    }

    const price = toNumber(listingData.price);
    const areaSqFt = parseAreaSqFt(listingData.area, listingData.plotSize, listingData.dimensions);
    if (price <= 0 && areaSqFt <= 0) {
        return 0;
    }

    const locationRate = extractLocationRate(listingData.location);
    const comparableFromArea = areaSqFt > 0 ? areaSqFt * locationRate : 0;

    const baseline =
        price > 0 && comparableFromArea > 0
            ? price * 0.65 + comparableFromArea * 0.35
            : price > 0
            ? price
            : comparableFromArea;

    const trustScore = resolveTrustScore(listingData);
    const trustBoost = ((trustScore - 75) / 100) * 0.12;
    const verifiedBoost = listingData.verified ? 0.025 : 0;
    const amenityBoost = calculateAmenityBoost(listingData);
    const propertyTypeBoost = calculatePropertyTypeBoost(listingData.propertyType);
    const possessionBoost = calculatePossessionBoost(listingData.possessionStatus);
    const marketVariance = calculateMarketVariance(listingData);

    const totalMultiplier = 1 + trustBoost + verifiedBoost + amenityBoost + propertyTypeBoost + possessionBoost + marketVariance;
    let estimated = baseline * totalMultiplier;

    if (price > 0) {
        estimated = clamp(estimated, price * 0.85, price * 1.35);
    }

    return Math.round(estimated);
};

const normalizeRatingValue = (value: unknown): number | undefined => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
        return undefined;
    }

    return Math.round(clamp(parsed, 1, 5) * 10) / 10;
};

const reviewNamePool = ['Priya S.', 'Arjun K.', 'Neha R.', 'Vikram P.', 'Asha M.', 'Rohit D.'];

const reviewTemplates = [
    'Clear legal papers and smooth owner communication. Area feels safe and well connected.',
    'Visited recently and found the locality practical for daily commute and long-term value.',
    'Pricing feels competitive for this location bracket and current market conditions.',
    'Listing details matched the site visit and seller response was transparent.',
    'Strong buyer confidence due to road access, essentials nearby, and verified details.',
    'Good micro-market potential with schools, transit, and shopping options close by.',
];

const normalizeReview = (input: any, index: number, listingId: string): Review | null => {
    if (!input || typeof input !== 'object') {
        return null;
    }

    const reviewerName = String(input.reviewerName || input.name || '').trim();
    const comment = String(input.comment || '').trim();
    const rating = normalizeRatingValue(input.rating);

    if (!reviewerName || !comment || rating === undefined) {
        return null;
    }

    return {
        id: String(input.id || `review-${listingId}-${index + 1}`),
        reviewerName: reviewerName.slice(0, 48),
        comment: comment.slice(0, 320),
        rating,
        createdAt: new Date(input.createdAt || Date.now()),
        verifiedVisit: Boolean(input.verifiedVisit),
    };
};

const buildDefaultReviews = (property: Partial<Property>): Review[] => {
    const seedSource = `${property.id || ''}|${property.title || ''}|${property.location || ''}`;
    const hash = seedSource.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const reviewSeedCount = 2 + (hash % 4);

    return Array.from({ length: reviewSeedCount }, (_, offset) => {
        const templateIndex = (hash + offset) % reviewTemplates.length;
        const nameIndex = (hash + offset) % reviewNamePool.length;
        const rating = Math.max(4, ((hash + offset) % 2) + 4);
        const daysAgo = 3 + ((hash + offset * 3) % 24);

        return {
            id: `review-seed-${property.id || 'listing'}-${offset + 1}`,
            reviewerName: reviewNamePool[nameIndex],
            rating,
            comment: reviewTemplates[templateIndex],
            createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
            verifiedVisit: offset % 2 === 0,
        };
    });
};

const resolveListingReviews = (property: Partial<Property>): Review[] => {
    if (!Array.isArray(property.reviews) || property.reviews.length === 0) {
        return buildDefaultReviews(property);
    }

    const normalized = property.reviews
        .map((review, index) => normalizeReview(review, index, property.id || 'listing'))
        .filter((review): review is Review => Boolean(review));

    if (normalized.length === 0) {
        return buildDefaultReviews(property);
    }

    const hasOnlySeededReviews = normalized.every((review) => review.id.startsWith('review-seed-'));
    if (hasOnlySeededReviews) {
        // Refresh legacy seeded sets so each property can have varied review counts.
        return buildDefaultReviews(property);
    }

    return normalized.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
};

const resolveListingRating = (property: Partial<Property>, reviews: Review[]): number => {
    const explicitRating = normalizeRatingValue(property.rating);
    if (explicitRating !== undefined) {
        return explicitRating;
    }

    const average = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
    return Math.round(average * 10) / 10;
};

const resolveListingReviewCount = (property: Partial<Property>, reviews: Review[]): number => {
    const explicitCount = Number(property.reviewCount);
    if (Number.isFinite(explicitCount) && explicitCount > 0) {
        return Math.max(Math.round(explicitCount), reviews.length);
    }

    return reviews.length;
};

const parseProperties = (storedValue: string | null): Property[] => {
    if (!storedValue) {
        return [];
    }

    try {
        const parsed = JSON.parse(storedValue) as any[];
        return parsed.map((property) => normalizeProperty(property));
    } catch (error) {
        console.warn('Failed to parse local property data:', error);
        return [];
    }
};

const normalizeProperty = (property: any): Property => {
    const reviews = resolveListingReviews(property);
    const rating = resolveListingRating(property, reviews);
    const reviewCount = resolveListingReviewCount(property, reviews);

    return {
        ...property,
        images: resolveListingImages(property),
        trustScore: resolveTrustScore(property),
        aiValuation: calculateAiValuation(property),
        reviews,
        rating,
        reviewCount,
        propertyType: property.propertyType || 'Residential Plot',
        possessionStatus: property.possessionStatus || 'Ready to Register',
        listedBy: property.listedBy || (property.seller?.id ? 'Owner' : 'Owner'),
        createdAt: new Date(property.createdAt || Date.now()),
        updatedAt: new Date(property.updatedAt || Date.now()),
    };
};

const getLocalProperties = (): Property[] => {
    ensureListingStoreVersion();
    return parseProperties(getStoredValue(LOCAL_PROPERTIES_KEY));
};

const saveLocalProperties = (properties: Property[]) => {
    setStoredValue(LOCAL_PROPERTIES_KEY, JSON.stringify(properties));
};

const getPendingListings = (): Property[] => {
    return parseProperties(getStoredValue(LOCAL_PENDING_LISTINGS_KEY));
};

const savePendingListings = (properties: Property[]) => {
    setStoredValue(LOCAL_PENDING_LISTINGS_KEY, JSON.stringify(properties));
};

const queuePendingListing = (property: Property) => {
    const existing = getPendingListings();
    const byId = new Map<string, Property>();

    [...existing, property].forEach((item) => {
        byId.set(item.id, item);
    });

    savePendingListings(Array.from(byId.values()));
};

const removePendingListingById = (propertyId: string) => {
    const existing = getPendingListings();
    const filtered = existing.filter((item) => item.id !== propertyId);
    savePendingListings(filtered);
};

const toServerListingPayload = (property: Property) => ({
    ...property,
    createdAt: property.createdAt instanceof Date ? property.createdAt.toISOString() : property.createdAt,
    updatedAt: property.updatedAt instanceof Date ? property.updatedAt.toISOString() : property.updatedAt,
});

const syncPendingListingsToServer = async (): Promise<void> => {
    const pendingListings = getPendingListings();
    if (pendingListings.length === 0) {
        return;
    }

    try {
        await axios.post(`${API_BASE_URL}/listings/migrate`, {
            listings: pendingListings.map(toServerListingPayload),
        });
        savePendingListings([]);
    } catch (error) {
        console.warn('Pending listings sync failed. Will retry automatically.', error);
    }
};

const upsertLocalProperties = (incomingProperties: Property[]) => {
    const existingProperties = getLocalProperties();
    const byId = new Map<string, Property>();

    [...existingProperties, ...incomingProperties].forEach((property) => {
        byId.set(property.id, property);
    });

    saveLocalProperties(Array.from(byId.values()));
};

const getSavedPropertyIds = (): string[] => {
    ensureListingStoreVersion();
    const stored = getStoredValue(LOCAL_SAVED_KEY);
    if (!stored) return [];
    try {
        return JSON.parse(stored) as string[];
    } catch {
        removeStoredValue(LOCAL_SAVED_KEY);
        return [];
    }
};

export const saveSavedPropertyIds = (propertyIds: string[]) => {
    setStoredValue(LOCAL_SAVED_KEY, JSON.stringify(propertyIds));
};

const getRecentlyViewedPropertyIds = (): string[] => {
    ensureListingStoreVersion();
    const stored = getStoredValue(LOCAL_RECENTLY_VIEWED_KEY);
    if (!stored) return [];
    try {
        return JSON.parse(stored) as string[];
    } catch {
        removeStoredValue(LOCAL_RECENTLY_VIEWED_KEY);
        return [];
    }
};

const saveRecentlyViewedPropertyIds = (propertyIds: string[]) => {
    setStoredValue(LOCAL_RECENTLY_VIEWED_KEY, JSON.stringify(propertyIds));
};

const generateId = () => `local-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

const findLocalProperty = (propertyId: string): Property | undefined => {
    return getLocalProperties().find((property) => property.id === propertyId);
};

const sellerMatch = (property: Property, sellerId?: string, sellerEmail?: string): boolean => {
    if (!sellerId && !sellerEmail) {
        return true;
    }

    const normalizedEmail = sellerEmail?.trim().toLowerCase();
    const propertySellerEmail = property.seller?.email?.trim().toLowerCase();
    const matchesId = Boolean(sellerId && property.seller?.id === sellerId);
    const matchesEmail = Boolean(normalizedEmail && propertySellerEmail === normalizedEmail);
    return matchesId || matchesEmail;
};

const getMigrationTracker = (): Record<string, boolean> => {
    ensureListingStoreVersion();
    const stored = getStoredValue(LOCAL_MIGRATION_TRACKER_KEY);
    if (!stored) {
        return {};
    }

    try {
        return JSON.parse(stored) as Record<string, boolean>;
    } catch {
        removeStoredValue(LOCAL_MIGRATION_TRACKER_KEY);
        return {};
    }
};

const setMigrationTracker = (next: Record<string, boolean>) => {
    setStoredValue(LOCAL_MIGRATION_TRACKER_KEY, JSON.stringify(next));
};

const getMigrationKey = (sellerId?: string, sellerEmail?: string): string => {
    return `${sellerId || 'unknown-id'}::${(sellerEmail || '').trim().toLowerCase() || 'unknown-email'}`;
};

const migrateSellerLocalListingsToServer = async (sellerId?: string, sellerEmail?: string): Promise<void> => {
    const localSellerProperties = getLocalProperties().filter((property) => sellerMatch(property, sellerId, sellerEmail));
    if (localSellerProperties.length === 0) {
        return;
    }

    try {
        await axios.post(`${API_BASE_URL}/listings/migrate`, {
            listings: localSellerProperties,
        });
    } catch (error) {
        console.warn('Unable to migrate local listings to server, local data will still be used.', error);
    }
};

const defaultPropertyData = (listingData: Partial<Property>): Property => {
    const reviews = resolveListingReviews(listingData);

    return {
        id: generateId(),
        title: listingData.title || 'Untitled Home',
        description: listingData.description || 'A premium plot with verified details.',
        price: listingData.price || 0,
        location: listingData.location || 'Unknown location',
        address: listingData.address || listingData.location || 'Unknown address',
        images: resolveListingImages(listingData),
        seller: listingData.seller,
        area: listingData.area || listingData.plotSize || 'N/A',
        plotSize: listingData.plotSize || listingData.area || 'N/A',
        dimensions: listingData.dimensions || listingData.plotSize || 'Standard dimensions',
        trustScore: resolveTrustScore(listingData),
        verified: listingData.verified ?? false,
        nearby: listingData.nearby || ['Schools', 'Transit', 'Shopping'],
        aiValuation: calculateAiValuation(listingData),
        reviews,
        rating: resolveListingRating(listingData, reviews),
        reviewCount: resolveListingReviewCount(listingData, reviews),
        propertyType: listingData.propertyType || 'Residential Plot',
        possessionStatus: listingData.possessionStatus || 'Ready to Register',
        listedBy: listingData.listedBy || 'Owner',
        createdAt: new Date(),
        updatedAt: new Date(),
    };
};

// Function to get all property listings
export const fetchListings = async () => {
    await syncPendingListingsToServer();

    try {
        const response = await axios.get(`${API_BASE_URL}/listings`);
        const serverProperties = (response.data as any[]).map((property) => normalizeProperty(property));
        upsertLocalProperties(serverProperties);
        return serverProperties;
    } catch (error: any) {
        console.warn('Listings fetch failed. Falling back to local listings.', error);
        return getLocalProperties();
    }
};

// Function to get details of a specific property
export const getPropertyDetails = async (propertyId: string) => {
    await syncPendingListingsToServer();

    try {
        const response = await axios.get(`${API_BASE_URL}/listings/${propertyId}`);
        const serverProperty = normalizeProperty(response.data);
        upsertLocalProperties([serverProperty]);
        return serverProperty;
    } catch (error: any) {
        const localProperty = findLocalProperty(propertyId);
        if (localProperty) {
            return localProperty;
        }
        console.warn('Property details fetch failed and no local property was found.', error);
        throw new Error('Unable to load property details.');
    }
};

// Function to create a new property listing
export const createListing = async (listingData: Partial<Property>): Promise<Property> => {
    const newListing = defaultPropertyData(listingData);

    try {
        const response = await axios.post(`${API_BASE_URL}/listings`, {
            ...newListing,
            createdAt: newListing.createdAt.toISOString(),
            updatedAt: newListing.updatedAt.toISOString(),
        });
        const serverProperty = normalizeProperty(response.data);
        removePendingListingById(newListing.id);
        upsertLocalProperties([serverProperty]);
        return serverProperty;
    } catch (error) {
        console.warn('Create listing failed on server. Saving locally as fallback.', error);
        const localProperties = getLocalProperties();
        saveLocalProperties([newListing, ...localProperties]);
        queuePendingListing(newListing);
        return newListing;
    }
};

// Function to update an existing property listing
export const updateListing = async (propertyId: string, listingData: Partial<Property>) => {
    try {
        const response = await axios.put(`${API_BASE_URL}/listings/${propertyId}`, {
            ...listingData,
            updatedAt: new Date().toISOString(),
        });
        const updatedProperty = normalizeProperty(response.data);
        upsertLocalProperties([updatedProperty]);
        return updatedProperty;
    } catch (error) {
        console.warn('Update listing failed on server. Updating locally as fallback.', error);
        const localProperties = getLocalProperties();
        const updatedProperties = localProperties.map((property) => {
            if (property.id !== propertyId) {
                return property;
            }

            return normalizeProperty({
                ...property,
                ...listingData,
                images: listingData.images || property.images,
                updatedAt: new Date(),
            });
        });

        saveLocalProperties(updatedProperties);
        return updatedProperties.find((property) => property.id === propertyId);
    }
};

// Function to delete a property listing
export const deleteListing = async (propertyId: string) => {
    try {
        await axios.delete(`${API_BASE_URL}/listings/${propertyId}`);
    } catch (error) {
        console.warn('Delete listing failed on server. Removing locally as fallback.', error);
    }

    const localProperties = getLocalProperties();
    const remainingProperties = localProperties.filter((property) => property.id !== propertyId);
    saveLocalProperties(remainingProperties);
    removePendingListingById(propertyId);
    return { success: true };
};

export const deleteProperty = async (propertyId: string) => {
    return deleteListing(propertyId);
};

export const fetchSavedProperties = async (): Promise<Property[]> => {
    const savedIds = getSavedPropertyIds();
    if (savedIds.length === 0) {
        return [];
    }

    try {
        const response = await axios.get(`${API_BASE_URL}/properties/saved`, {
            params: { ids: savedIds.join(',') },
        });
        const serverProperties = (response.data as any[]).map((property) => normalizeProperty(property));
        if (serverProperties.length > 0) {
            upsertLocalProperties(serverProperties);
            return serverProperties;
        }
    } catch (error) {
        console.warn('Fetching saved properties from server failed. Falling back to local.', error);
    }

    const allProperties = getLocalProperties();
    return savedIds
        .map((id) => allProperties.find((property) => property.id === id))
        .filter((property): property is Property => Boolean(property));
};

export const fetchUserProperties = async (sellerId?: string, sellerEmail?: string): Promise<Property[]> => {
    await syncPendingListingsToServer();
    await migrateSellerLocalListingsToServer(sellerId, sellerEmail);
    const localSellerProperties = getLocalProperties().filter((property) => sellerMatch(property, sellerId, sellerEmail));

    try {
        const response = await axios.get(`${API_BASE_URL}/properties/user`, {
            params: { sellerId, sellerEmail },
        });
        const serverProperties = (response.data as any[]).map((property) => normalizeProperty(property));
        const mergedById = new Map<string, Property>();

        [...serverProperties, ...localSellerProperties].forEach((property) => {
            mergedById.set(property.id, property);
        });

        const mergedProperties = Array.from(mergedById.values());
        if (mergedProperties.length > 0) {
            upsertLocalProperties(mergedProperties);
        }

        return mergedProperties;
    } catch (error) {
        console.warn('Fetching seller properties from server failed. Falling back to local.', error);
        return localSellerProperties;
    }
};

export const toggleSavedProperty = async (propertyId: string): Promise<string[]> => {
    const savedIds = getSavedPropertyIds();
    const nextIds = savedIds.includes(propertyId)
        ? savedIds.filter((id) => id !== propertyId)
        : [...savedIds, propertyId];
    saveSavedPropertyIds(nextIds);
    return nextIds;
};

export const isPropertySaved = (propertyId: string): boolean => {
    return getSavedPropertyIds().includes(propertyId);
};

export const logRecentlyViewedProperty = async (propertyId: string): Promise<string[]> => {
    const viewedIds = getRecentlyViewedPropertyIds();
    const uniqueIds = [propertyId, ...viewedIds.filter((id) => id !== propertyId)].slice(0, 10);
    saveRecentlyViewedPropertyIds(uniqueIds);
    return uniqueIds;
};

export const getRecentlyViewedProperties = async (): Promise<Property[]> => {
    const ids = getRecentlyViewedPropertyIds();
    const allProperties = getLocalProperties();
    return ids
        .map((id) => allProperties.find((property) => property.id === id))
        .filter((property): property is Property => Boolean(property));
};

export const submitPropertyReview = async (
    propertyId: string,
    reviewData: { reviewerName: string; rating: number; comment: string; verifiedVisit?: boolean }
): Promise<Property> => {
    const payload = {
        reviewerName: reviewData.reviewerName.trim(),
        rating: Number(reviewData.rating),
        comment: reviewData.comment.trim(),
        verifiedVisit: Boolean(reviewData.verifiedVisit),
    };

    try {
        const response = await axios.post(`${API_BASE_URL}/listings/${propertyId}/reviews`, payload);
        const updatedProperty = normalizeProperty(response.data);
        upsertLocalProperties([updatedProperty]);
        return updatedProperty;
    } catch (error) {
        console.warn('Review submission failed on server. Saving locally as fallback.', error);
        const localProperties = getLocalProperties();
        const updatedProperties = localProperties.map((property) => {
            if (property.id !== propertyId) {
                return property;
            }

            const newReview: Review = {
                id: `review-local-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
                reviewerName: payload.reviewerName,
                rating: Math.round(clamp(payload.rating, 1, 5) * 10) / 10,
                comment: payload.comment,
                createdAt: new Date(),
                verifiedVisit: payload.verifiedVisit,
            };

            return normalizeProperty({
                ...property,
                reviews: [newReview, ...(property.reviews || [])].slice(0, 20),
                updatedAt: new Date(),
            });
        });

        saveLocalProperties(updatedProperties);
        const matchedProperty = updatedProperties.find((property) => property.id === propertyId);
        if (!matchedProperty) {
            throw new Error('Unable to save review for this property.');
        }

        return matchedProperty;
    }
};
