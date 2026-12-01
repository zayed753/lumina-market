import { catalogImage, categoryImage } from '@/lib/demo/images';

/**
 * Deterministic seed catalog — 96 physical products + 12 bookable services.
 */

export interface DemoCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  is_active: boolean;
  display_order: number;
}

export interface DemoProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  base_price: number;
  compare_at_price: number | null;
  product_type: 'physical' | 'service' | 'booking';
  category_id: string;
  seller_id: string;
  is_active: boolean;
  is_featured: boolean;
  stock_quantity: number;
  average_rating: number;
  review_count: number;
  sku: string;
  created_at: string;
  product_categories: { name: string; slug: string };
  product_images: Array<{ image_url: string; is_primary: boolean }>;
}

const CATEGORY_DEFS = [
  { name: 'Electronics', slug: 'electronics', description: 'Cutting-edge gadgets and devices' },
  { name: 'Fashion', slug: 'fashion', description: 'Apparel and accessories for every style' },
  { name: 'Home & Living', slug: 'home-living', description: 'Furniture, decor, and essentials' },
  { name: 'Beauty', slug: 'beauty', description: 'Skincare, makeup, and wellness' },
  { name: 'Sports', slug: 'sports', description: 'Gear for active lifestyles' },
  { name: 'Books', slug: 'books', description: 'Bestsellers and hidden gems' },
  { name: 'Toys & Games', slug: 'toys-games', description: 'Fun for all ages' },
  { name: 'Services', slug: 'services', description: 'Book professional services' },
] as const;

const PRODUCT_NAMES: Record<string, string[]> = {
  electronics: [
    'Aurora Wireless Earbuds', 'Nebula Smart Watch Pro', 'Pulse Bluetooth Speaker',
    'Vertex USB-C Hub', 'Lumen 4K Webcam', 'Echo Mini Tablet', 'Flux Gaming Mouse',
    'Prism Mechanical Keyboard', 'Orbit Power Bank 20K', 'Zen Noise-Cancelling Headphones',
    'Spark Phone Stand', 'Drift Portable SSD 1TB', 'Nova Ring Light', 'Cipher Security Camera',
  ],
  fashion: [
    'Meridian Linen Blazer', 'Cascade Silk Scarf', 'Summit Denim Jacket',
    'Velvet Evening Dress', 'Horizon Chino Pants', 'Breeze Cotton Polo',
    'Ember Wool Sweater', 'Luna Leather Belt', 'Sage Canvas Sneakers',
    'Dusk Satin Blouse', 'Pioneer Cargo Pants', 'Glimmer Gold Earrings',
    'Coast Linen Shirt', 'Frost Cashmere Cardigan',
  ],
  'home-living': [
    'Haven Memory Foam Pillow', 'Terrace Ceramic Planter', 'Ember Scented Candle Set',
    'Nest Bamboo Cutting Board', 'Solstice Throw Blanket', 'Harbor Knife Block Set',
    'Meadow Linen Duvet Cover', 'Crest Wall Art Canvas', 'Grove Essential Oil Diffuser',
    'Sierra Glassware Set', 'Bloom Table Lamp', 'Anchor Cast Iron Skillet',
    'Willow Storage Baskets', 'Cedar Room Organizer',
  ],
  beauty: [
    'Radiance Vitamin C Serum', 'Glow Hydrating Moisturizer', 'Pure Clay Face Mask',
    'Silk Hair Treatment Oil', 'Bloom Rose Lip Balm Set', 'Luxe Retinol Night Cream',
    'Fresh Aloe Body Lotion', 'Pearl Illuminating Primer', 'Zen Calming Toner',
    'Velvet Matte Lipstick Trio', 'Coral Reef Sunscreen SPF50', 'Aura Eyeshadow Palette',
  ],
  sports: [
    'Peak Yoga Mat Premium', 'Stride Running Shoes', 'Core Resistance Band Set',
    'Summit Hiking Backpack', 'Apex Protein Shaker', 'Flow Pilates Ring',
    'Trail Trekking Poles', 'Bolt Jump Rope Pro', 'Wave Swimming Goggles',
    'Grip Weight Lifting Gloves', 'Zen Meditation Cushion', 'Pulse Fitness Tracker Band',
  ],
  books: [
    'The Art of Stillness', 'Code & Craft Handbook', 'Wanderlust Travel Atlas',
    'Mindful Productivity Guide', 'Culinary Journeys Cookbook', 'Starlight Sci-Fi Anthology',
    'Roots of Innovation', 'Ocean Depths Mystery', 'Garden of Dreams Poetry',
    'Build Better Habits', 'Hidden Histories Volume I', 'Design Thinking Workbook',
  ],
  'toys-games': [
    'Galaxy Building Blocks 500pc', 'Quest Board Game Adventure', 'Wonder Plush Unicorn',
    'Velocity RC Drift Car', 'Puzzle Paradise 1000pc', 'Creative Art Studio Kit',
    'Castle Kingdom Playset', 'Brain Teaser Logic Set', 'Safari Animal Figures 24pc',
    'Cosmic Card Game Deluxe', 'Melody Kids Keyboard', 'Explorer Science Lab Kit',
  ],
  services: [
    'Premium Home Cleaning', 'Personal Training Session', 'Interior Design Consultation',
    'Professional Photography', 'Garden Landscaping Visit', 'Smart Home Setup',
    'Pet Grooming Deluxe', 'Car Detailing Premium', 'Yoga Private Session',
    'Massage Therapy 60min', 'Tutoring — Math & Science', 'Event Planning Consultation',
  ],
};

const ADJECTIVES = ['Pro', 'Elite', 'Essential', 'Signature', 'Classic', 'Limited'];
const SELLER_IDS = ['demo-seller-001', 'demo-seller-002', 'demo-seller-003'];

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
}

function seededPrice(cat: string, idx: number): number {
  const base = cat === 'services' ? 49 : 12;
  const spread = cat === 'services' ? 200 : 180;
  return Math.round((base + ((idx * 17 + cat.length * 3) % spread)) * 100) / 100;
}

function buildCategories(): DemoCategory[] {
  return CATEGORY_DEFS.map((c, i) => ({
    id: `cat-${c.slug}`,
    name: c.name,
    slug: c.slug,
    description: c.description,
    image_url: categoryImage(c.slug),
    is_active: true,
    display_order: i + 1,
  }));
}

function buildProducts(categories: DemoCategory[]): DemoProduct[] {
  const products: DemoProduct[] = [];
  let globalIdx = 0;
  const now = new Date('2025-06-01').toISOString();

  for (const cat of categories) {
    const names = PRODUCT_NAMES[cat.slug] ?? [];
    const isService = cat.slug === 'services';

    names.forEach((baseName, idx) => {
      const adj = ADJECTIVES[(idx + globalIdx) % ADJECTIVES.length];
      const name = idx % 3 === 0 ? `${adj} ${baseName}` : baseName;
      const slug = slugify(name);
      const price = seededPrice(cat.slug, idx);
      const id = `prod-${cat.slug}-${idx}`;

      products.push({
        id,
        name,
        slug,
        description: `${name} — crafted for quality and everyday excellence. A Lumina Market bestseller in ${cat.name}.`,
        base_price: price,
        compare_at_price: idx % 4 === 0 ? Math.round(price * 1.25 * 100) / 100 : null,
        product_type: isService ? 'booking' : 'physical',
        category_id: cat.id,
        seller_id: SELLER_IDS[idx % SELLER_IDS.length],
        is_active: true,
        is_featured: idx < 2 || globalIdx % 11 === 0,
        stock_quantity: isService ? 999 : 15 + (idx * 7) % 85,
        average_rating: Math.round((3.8 + (idx % 12) * 0.1) * 10) / 10,
        review_count: 12 + (idx * 13) % 340,
        sku: `LM-${cat.slug.slice(0, 3).toUpperCase()}-${1000 + globalIdx}`,
        created_at: now,
        product_categories: { name: cat.name, slug: cat.slug },
        product_images: [
          {
            image_url: catalogImage(cat.slug, idx, 'primary'),
            is_primary: true,
          },
          {
            image_url: catalogImage(cat.slug, idx, 'alt'),
            is_primary: false,
          },
        ],
      });
      globalIdx++;
    });
  }

  return products;
}

let _categories: DemoCategory[] | null = null;
let _products: DemoProduct[] | null = null;

export function getSeedCategories(): DemoCategory[] {
  if (!_categories) _categories = buildCategories();
  return _categories;
}

export function getSeedProducts(): DemoProduct[] {
  if (!_products) _products = buildProducts(getSeedCategories());
  return _products;
}

export function getSeedProductBySlug(slug: string): DemoProduct | undefined {
  return getSeedProducts().find((p) => p.slug === slug);
}

export function getSeedProductById(id: string): DemoProduct | undefined {
  return getSeedProducts().find((p) => p.id === id);
}
