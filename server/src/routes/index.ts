import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import authRoutes from './auth';
import propertiesRoutes from './properties';

const router = Router();

interface SellerInfo {
  id?: string;
  name?: string;
  email?: string;
  phone?: string;
}

interface ListingReview {
  id: string;
  reviewerName: string;
  rating: number;
  comment: string;
  createdAt: string;
  verifiedVisit?: boolean;
}

interface Listing {
  id: string;
  title: string;
  description: string;
  price: number;
  location: string;
  address?: string;
  images: string[];
  seller?: SellerInfo;
  createdAt: string;
  updatedAt: string;
  trustScore?: number;
  area?: string;
  plotSize?: string;
  verified?: boolean;
  nearby?: string[];
  dimensions?: string;
  aiValuation?: number;
  reviews: ListingReview[];
  rating: number;
  reviewCount: number;
  propertyType?: string;
  possessionStatus?: string;
  listedBy?: string;
}

const defaultListings: Partial<Listing>[] = [
  {
    id: '1',
    title: 'Bangalore Smart Plot',
    description: 'A spacious Bangalore plot with strong access to schools, transit, and growth corridors.',
    price: 6500000,
    location: 'Electronic City, Bangalore',
    images: ['https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '2',
    title: 'Whitefield Family House',
    description: 'A modern Bangalore home with curated amenities and investor-ready access.',
    price: 4200000,
    location: 'Whitefield, Bangalore',
    images: ['https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1200&q=80'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '3',
    title: 'JP Nagar Plot',
    description: 'A quiet Bangalore plot with verified seller details and strong location value.',
    price: 3100000,
    location: 'JP Nagar, Bangalore',
    images: ['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const dataDir = path.join(__dirname, '../../data');
const listingsFilePath = path.join(dataDir, 'listings.json');
const listingsBackupFilePath = path.join(dataDir, 'listings.backup.json');

const ensureListingsFile = (): void => {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  if (!fs.existsSync(listingsFilePath)) {
    fs.writeFileSync(listingsFilePath, JSON.stringify(defaultListings, null, 2), 'utf-8');
  }
};

const parseDateString = (value?: string): string => {
  if (!value) {
    return new Date().toISOString();
  }

  const parsedDate = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) {
    return new Date().toISOString();
  }

  return parsedDate.toISOString();
};

const clamp = (value: number, min: number, max: number): number => {
  return Math.min(Math.max(value, min), max);
};

const toNumber = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const listingFallbackImages = [
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1524813686514-a57563d77965?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1592595896551-12b371d546d5?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1472224371017-08207f84aaae?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1464146072230-91cabc968266?auto=format&fit=crop&w=1200&q=80',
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

const buildImageSeed = (listing: Partial<Listing>): string => {
  return `${listing.id || ''}|${listing.title || ''}|${listing.location || ''}`;
};

const getFallbackImages = (seed: string, count = 3): string[] => {
  const hash = seed.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return Array.from({ length: count }, (_, index) => {
    const imageIndex = (hash + index) % listingFallbackImages.length;
    return listingFallbackImages[imageIndex];
  });
};

const resolveListingImages = (listing: Partial<Listing>): string[] => {
  const source = Array.isArray(listing.images) ? listing.images : [];
  const cleaned = source
    .map(sanitizeImageUrl)
    .filter((url): url is string => Boolean(url))
    .filter((url, index, arr) => arr.indexOf(url) === index);

  if (cleaned.length > 0) {
    return cleaned;
  }

  return getFallbackImages(buildImageSeed(listing));
};

const normalizeTrustScore = (value: unknown): number | undefined => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return undefined;
  }

  return Math.round(clamp(parsed, 0, 100));
};

const resolveTrustScore = (input: Partial<Listing>): number => {
  const normalizedScore = normalizeTrustScore(input.trustScore);
  // Legacy uploads used a constant fallback score of 82. Recalculate those.
  if (normalizedScore !== undefined && normalizedScore !== 82) {
    return normalizedScore;
  }

  return calculateTrustScore(input);
};

const calculateTrustScore = (input: Partial<Listing>): number => {
  let score = 58;

  const imageCount = resolveListingImages(input).length;
  if (imageCount > 0) score += 6;
  if (imageCount >= 3) score += 4;

  const descriptionLength = input.description?.trim().length || 0;
  if (descriptionLength >= 40) score += 4;
  if (descriptionLength >= 100) score += 4;

  if (input.location?.trim()) score += 4;
  if (input.address?.trim()) score += 4;
  if (input.area?.trim() || input.plotSize?.trim()) score += 4;

  if (input.seller?.name?.trim()) score += 2;
  if (input.seller?.email?.trim()) score += 3;
  if (input.seller?.phone?.trim()) score += 2;

  if (input.verified) score += 7;
  if ((input.nearby?.length || 0) >= 2) score += 2;

  const price = toNumber(input.price);
  if (price > 0) score += 4;

  const identity = `${input.id || ''}|${input.title || ''}|${input.location || ''}|${price}`;
  const variance = identity.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 9;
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

const calculateAmenityBoost = (input: Partial<Listing>): number => {
  const searchableText = [
    Array.isArray(input.nearby) ? input.nearby.join(' ') : '',
    input.description || '',
    input.location || '',
    input.address || '',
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

const calculateMarketVariance = (input: Partial<Listing>): number => {
  const identity = `${input.id || ''}|${input.title || ''}|${input.location || ''}|${toNumber(input.price)}`;
  const hash = identity.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const normalized = (hash % 11) - 5;
  return normalized * 0.006;
};

const calculateAiValuation = (input: Partial<Listing>): number | undefined => {
  const explicitValuation = toNumber(input.aiValuation);
  if (explicitValuation > 0) {
    return Math.round(explicitValuation);
  }

  const price = toNumber(input.price);
  const areaSqFt = parseAreaSqFt(input.area, input.plotSize, input.dimensions);
  if (price <= 0 && areaSqFt <= 0) {
    return undefined;
  }

  const locationRate = extractLocationRate(input.location);
  const comparableFromArea = areaSqFt > 0 ? areaSqFt * locationRate : 0;

  const baseline =
    price > 0 && comparableFromArea > 0
      ? price * 0.65 + comparableFromArea * 0.35
      : price > 0
      ? price
      : comparableFromArea;

  const trustScore = resolveTrustScore(input);
  const trustBoost = ((trustScore - 75) / 100) * 0.12;
  const verifiedBoost = input.verified ? 0.025 : 0;
  const amenityBoost = calculateAmenityBoost(input);
  const propertyTypeBoost = calculatePropertyTypeBoost(input.propertyType);
  const possessionBoost = calculatePossessionBoost(input.possessionStatus);
  const marketVariance = calculateMarketVariance(input);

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
  'Visited this plot recently. Pricing is fair for this micro-market and locality demand.',
  'Good road access and daily convenience stores nearby. Suitable for family investment.',
  'Documentation looked transparent and the listing details matched the on-site condition.',
  'Strong rental and resale potential compared to nearby options in this budget segment.',
  'Public transport and school access are practical. Seller response was quick and helpful.',
];

const normalizeReview = (input: any, index: number, listingId: string): ListingReview | null => {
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
    rating,
    comment: comment.slice(0, 320),
    createdAt: parseDateString(input.createdAt),
    verifiedVisit: Boolean(input.verifiedVisit),
  };
};

const buildDefaultReviews = (input: Partial<Listing>): ListingReview[] => {
  const seedSource = `${input.id || ''}|${input.title || ''}|${input.location || ''}`;
  const hash = seedSource.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const reviewSeedCount = 2 + (hash % 4);

  return Array.from({ length: reviewSeedCount }, (_, offset) => {
    const templateIndex = (hash + offset) % reviewTemplates.length;
    const nameIndex = (hash + offset) % reviewNamePool.length;
    const rating = Math.max(4, ((hash + offset) % 2) + 4);
    const daysAgo = 3 + ((hash + offset * 3) % 24);
    const createdAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

    return {
      id: `review-seed-${input.id || 'listing'}-${offset + 1}`,
      reviewerName: reviewNamePool[nameIndex],
      rating,
      comment: reviewTemplates[templateIndex],
      createdAt,
      verifiedVisit: offset % 2 === 0,
    };
  });
};

const resolveReviews = (input: Partial<Listing>): ListingReview[] => {
  if (!Array.isArray(input.reviews) || input.reviews.length === 0) {
    return buildDefaultReviews(input);
  }

  const normalized = input.reviews
    .map((review, index) => normalizeReview(review, index, input.id || 'listing'))
    .filter((review): review is ListingReview => Boolean(review));

  if (normalized.length === 0) {
    return buildDefaultReviews(input);
  }

  const hasOnlySeededReviews = normalized.every((review) => review.id.startsWith('review-seed-'));
  if (hasOnlySeededReviews) {
    // Refresh legacy seeded sets so each plot can have varied review counts.
    return buildDefaultReviews(input);
  }

  return normalized.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
};

const resolveRating = (input: Partial<Listing>, reviews: ListingReview[]): number => {
  const explicitRating = normalizeRatingValue(input.rating);
  if (explicitRating !== undefined) {
    return explicitRating;
  }

  const average = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
  return Math.round(average * 10) / 10;
};

const normalizeListing = (input: Partial<Listing>): Listing => {
  const createdAt = parseDateString(input.createdAt);
  const reviews = resolveReviews(input);
  const rating = resolveRating(input, reviews);
  const reviewCount = Math.max(reviews.length, Number(input.reviewCount) || 0);

  return {
    id: input.id || `listing-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    title: input.title || 'Untitled Home',
    description: input.description || 'No description provided.',
    price: Number(input.price) || 0,
    location: input.location || 'Unknown location',
    address: input.address,
    images: resolveListingImages(input),
    seller: input.seller,
    createdAt,
    updatedAt: parseDateString(input.updatedAt) || createdAt,
    trustScore: resolveTrustScore(input),
    area: input.area,
    plotSize: input.plotSize,
    verified: input.verified,
    nearby: input.nearby,
    dimensions: input.dimensions,
    aiValuation: calculateAiValuation(input),
    reviews,
    rating,
    reviewCount,
    propertyType: input.propertyType || 'Residential Plot',
    possessionStatus: input.possessionStatus || 'Ready to Register',
    listedBy: input.listedBy || (input.seller?.id ? 'Owner' : 'Owner'),
  };
};

const getListingIdentityKey = (listing: Listing): string => {
  const sellerEmail = listing.seller?.email?.trim().toLowerCase() || 'unknown';
  const title = listing.title.trim().toLowerCase();
  const location = listing.location.trim().toLowerCase();
  return `${sellerEmail}::${title}::${location}::${listing.price}`;
};

const readListings = (): Listing[] => {
  ensureListingsFile();
  const fileContent = fs.readFileSync(listingsFilePath, 'utf-8');

  try {
    const parsed = JSON.parse(fileContent);
    if (!Array.isArray(parsed)) {
      return defaultListings.map((item) => normalizeListing(item));
    }
    return parsed.map((item) => normalizeListing(item));
  } catch (error) {
    return defaultListings.map((item) => normalizeListing(item));
  }
};

const writeListings = (listings: Listing[]): void => {
  const serialized = JSON.stringify(listings, null, 2);
  fs.writeFileSync(listingsFilePath, serialized, 'utf-8');

  try {
    fs.writeFileSync(listingsBackupFilePath, serialized, 'utf-8');
  } catch (error) {
    console.warn('Unable to write listings backup file.', error);
  }
};

let listingsStore: Listing[] = readListings();

router.use('/auth', authRoutes);

router.get('/', (req, res) => {
  res.json({ message: 'API is running.' });
});

router.get('/listings', (req: Request, res: Response) => {
  const sortedListings = [...listingsStore].sort((a, b) => {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  res.json(sortedListings);
});

router.get('/properties/user', (req: Request, res: Response) => {
  const sellerId = String(req.query.sellerId || '').trim();
  const sellerEmail = String(req.query.sellerEmail || '').trim().toLowerCase();

  if (!sellerId && !sellerEmail) {
    return res.json(listingsStore);
  }

  const filteredListings = listingsStore.filter((listing) => {
    const matchesId = Boolean(sellerId && listing.seller?.id === sellerId);
    const matchesEmail = Boolean(sellerEmail && listing.seller?.email?.trim().toLowerCase() === sellerEmail);
    return matchesId || matchesEmail;
  });

  return res.json(filteredListings);
});

router.post('/listings/migrate', (req: Request, res: Response) => {
  const incomingListings = req.body?.listings;
  if (!Array.isArray(incomingListings)) {
    return res.status(400).json({ message: 'listings must be an array' });
  }

  const existingIds = new Set(listingsStore.map((listing) => listing.id));
  const existingKeys = new Set(listingsStore.map((listing) => getListingIdentityKey(listing)));
  const newListings: Listing[] = [];

  incomingListings.forEach((item) => {
    const normalized = normalizeListing(item);
    const identityKey = getListingIdentityKey(normalized);

    if (existingIds.has(normalized.id) || existingKeys.has(identityKey)) {
      return;
    }

    newListings.push(normalized);
    existingIds.add(normalized.id);
    existingKeys.add(identityKey);
  });

  if (newListings.length > 0) {
    listingsStore = [...newListings, ...listingsStore];
    writeListings(listingsStore);
  }

  return res.status(200).json({
    message: 'Migration completed',
    addedCount: newListings.length,
    totalCount: listingsStore.length,
  });
});

router.post('/listings', (req: Request, res: Response) => {
  const { title, description, price, location } = req.body;
  if (!title || !description || !price || !location) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  const listing = normalizeListing({
    ...req.body,
    id: `listing-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  listingsStore = [listing, ...listingsStore];
  writeListings(listingsStore);

  return res.status(201).json(listing);
});

router.put('/listings/:id', (req: Request, res: Response) => {
  const listingIndex = listingsStore.findIndex((item) => item.id === req.params.id);
  if (listingIndex === -1) {
    return res.status(404).json({ message: 'Listing not found.' });
  }

  const currentListing = listingsStore[listingIndex];
  const updatedListing = normalizeListing({
    ...currentListing,
    ...req.body,
    id: currentListing.id,
    createdAt: currentListing.createdAt,
    updatedAt: new Date().toISOString(),
  });

  listingsStore[listingIndex] = updatedListing;
  writeListings(listingsStore);

  return res.json(updatedListing);
});

router.post('/listings/:id/reviews', (req: Request, res: Response) => {
  const listingIndex = listingsStore.findIndex((item) => item.id === req.params.id);
  if (listingIndex === -1) {
    return res.status(404).json({ message: 'Listing not found.' });
  }

  const reviewerName = String(req.body?.reviewerName || req.body?.name || '').trim();
  const comment = String(req.body?.comment || '').trim();
  const parsedRating = normalizeRatingValue(req.body?.rating);

  if (!reviewerName || !comment || parsedRating === undefined) {
    return res.status(400).json({
      message: 'reviewerName, comment, and rating (1-5) are required.',
    });
  }

  const currentListing = listingsStore[listingIndex];
  const currentReviews = resolveReviews(currentListing);
  const newReview: ListingReview = {
    id: `review-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    reviewerName: reviewerName.slice(0, 48),
    comment: comment.slice(0, 320),
    rating: parsedRating,
    createdAt: new Date().toISOString(),
    verifiedVisit: Boolean(req.body?.verifiedVisit),
  };

  const updatedListing = normalizeListing({
    ...currentListing,
    reviews: [newReview, ...currentReviews].slice(0, 20),
    updatedAt: new Date().toISOString(),
  });

  listingsStore[listingIndex] = updatedListing;
  writeListings(listingsStore);

  return res.status(201).json(updatedListing);
});

router.delete('/listings/:id', (req: Request, res: Response) => {
  const existingLength = listingsStore.length;
  listingsStore = listingsStore.filter((item) => item.id !== req.params.id);

  if (listingsStore.length === existingLength) {
    return res.status(404).json({ message: 'Listing not found.' });
  }

  writeListings(listingsStore);
  return res.json({ success: true });
});

router.get('/listings/:id', (req: Request, res: Response) => {
  const listing = listingsStore.find(item => item.id === req.params.id);
  if (!listing) {
    return res.status(404).json({ message: 'Listing not found.' });
  }
  return res.json(listing);
});

router.get('/properties/saved', (req: Request, res: Response) => {
  const idsParam = String(req.query.ids || '').trim();
  if (!idsParam) {
    return res.json([]);
  }

  const requestedIds = new Set(idsParam.split(',').map((id) => id.trim()).filter(Boolean));
  const savedListings = listingsStore.filter((listing) => requestedIds.has(listing.id));
  return res.json(savedListings);
});

// Keep legacy properties routes mounted after explicit /properties/* handlers above.
router.use('/properties', propertiesRoutes);

export default router;
