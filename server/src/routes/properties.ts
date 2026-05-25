import { Router, Request, Response } from 'express';
import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import fs from 'fs';

interface MulterRequest extends Request {
  files?: Express.Multer.File[];
}

const router = Router();

const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  const allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed.'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

interface Property {
  id: string;
  title: string;
  description: string;
  price: number;
  location: string;
  images: string[];
  contact: string;
  sellerId?: string;
  createdAt: Date;
  updatedAt: Date;
}

let properties: Property[] = [
  {
    id: '1',
    title: 'Bangalore Smart Plot',
    description: 'A spacious Bangalore plot with strong access to schools, transit, and growth corridors.',
    price: 6500000,
    location: 'Electronic City, Bangalore',
    images: ['https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80'],
    contact: 'agent@example.com',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: '2',
    title: 'Whitefield Family House',
    description: 'A modern Bangalore home with curated amenities and investor-ready access.',
    price: 4200000,
    location: 'Whitefield, Bangalore',
    images: ['https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1200&q=80'],
    contact: 'agent@example.com',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: '3',
    title: 'JP Nagar Plot',
    description: 'A quiet Bangalore plot with verified seller details and strong location value.',
    price: 3100000,
    location: 'JP Nagar, Bangalore',
    images: ['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80'],
    contact: 'agent@example.com',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

router.get('/all', (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 12;
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;

  const paginatedProperties = properties.slice(startIndex, endIndex);
  res.json({
    properties: paginatedProperties,
    total: properties.length,
    page,
    pages: Math.ceil(properties.length / limit),
  });
});

router.get('/:id', (req: Request, res: Response) => {
  const property = properties.find(p => p.id === req.params.id);
  if (!property) {
    return res.status(404).json({ message: 'Property not found' });
  }
  res.json(property);
});

router.post('/upload', upload.array('images', 10), (req: Request, res: Response) => {
  try {
    const { title, description, price, location, contact } = req.body;

    if (!title || !description || !price || !location) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const files = (req as MulterRequest).files;
    const imageUrls = files?.map(file => `/uploads/${file.filename}`) || [];

    const newProperty: Property = {
      id: String(Date.now()),
      title,
      description,
      price: parseFloat(price),
      location,
      images: imageUrls,
      contact: contact || 'contact@example.com',
      sellerId: (req as any).user?.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    properties.push(newProperty);
    res.status(201).json({
      message: 'Property created successfully',
      property: newProperty,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error uploading property', error });
  }
});

router.put('/:id', upload.array('images', 10), (req: Request, res: Response) => {
  try {
    const property = properties.find(p => p.id === req.params.id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    const { title, description, price, location, contact } = req.body;
    if (title) property.title = title;
    if (description) property.description = description;
    if (price) property.price = parseFloat(price);
    if (location) property.location = location;
    if (contact) property.contact = contact;

    const files = (req as MulterRequest).files;
    if (files && files.length > 0) {
      const imageUrls = files.map(file => `/uploads/${file.filename}`);
      property.images = imageUrls;
    }

    property.updatedAt = new Date();
    res.json({
      message: 'Property updated successfully',
      property,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error updating property', error });
  }
});

router.delete('/:id', (req: Request, res: Response) => {
  const index = properties.findIndex(p => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ message: 'Property not found' });
  }

  properties.splice(index, 1);
  res.json({ message: 'Property deleted successfully' });
});

export default router;
