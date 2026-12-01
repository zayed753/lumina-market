import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Product categories data
const categories = [
  { name: 'Clothing', slug: 'clothing', description: 'Fashion and apparel' },
  { name: 'Shoes', slug: 'shoes', description: 'Footwear for all occasions' },
  { name: 'Jewelry', slug: 'jewelry', description: 'Accessories and jewelry' },
  { name: 'Toys', slug: 'toys', description: 'Toys and games for all ages' },
  { name: 'Electronics', slug: 'electronics', description: 'Electronic devices and gadgets' },
  { name: 'Books', slug: 'books', description: 'Books and reading materials' },
  { name: 'Sports', slug: 'sports', description: 'Sports and outdoor equipment' },
  { name: 'Home & Kitchen', slug: 'home-kitchen', description: 'Home and kitchen essentials' },
];

// Product templates by category
const productTemplates = {
  clothing: [
    'Cotton T-Shirt', 'Denim Jeans', 'Hoodie Sweatshirt', 'Casual Shirt', 'Polo Shirt',
    'Dress Pants', 'Summer Dress', 'Winter Jacket', 'Cardigan', 'Sweater',
    'Blazer', 'Shorts', 'Skirt', 'Leggings', 'Tank Top'
  ],
  shoes: [
    'Running Shoes', 'Sneakers', 'Formal Shoes', 'Sandals', 'Boots',
    'High Heels', 'Loafers', 'Slippers', 'Flip Flops', 'Athletic Shoes',
    'Walking Shoes', 'Casual Shoes', 'Canvas Shoes'
  ],
  jewelry: [
    'Gold Necklace', 'Silver Bracelet', 'Diamond Ring', 'Pearl Earrings', 'Watch',
    'Pendant', 'Anklet', 'Brooch', 'Cufflinks', 'Chain',
    'Charm Bracelet', 'Statement Ring', 'Stud Earrings'
  ],
  toys: [
    'Building Blocks', 'Action Figure', 'Doll', 'Puzzle', 'Board Game',
    'Remote Control Car', 'Stuffed Animal', 'Educational Toy', 'Art Set', 'Ball',
    'LEGO Set', 'Play Kitchen', 'Racing Track'
  ],
  electronics: [
    'Wireless Headphones', 'Smart Watch', 'Bluetooth Speaker', 'USB Cable', 'Power Bank',
    'Phone Case', 'Laptop Stand', 'Webcam', 'Keyboard', 'Mouse',
    'Tablet', 'E-Reader', 'Gaming Controller'
  ],
  books: [
    'Fiction Novel', 'Self-Help Book', 'Cookbook', 'Biography', 'Mystery Thriller',
    'Science Fiction', 'Fantasy Novel', 'Business Book', 'History Book', 'Children\'s Book',
    'Graphic Novel', 'Poetry Collection', 'Travel Guide'
  ],
  sports: [
    'Yoga Mat', 'Dumbbells', 'Tennis Racket', 'Basketball', 'Soccer Ball',
    'Resistance Bands', 'Jump Rope', 'Water Bottle', 'Gym Bag', 'Running Belt',
    'Fitness Tracker', 'Cycling Gloves', 'Swimming Goggles'
  ],
  'home-kitchen': [
    'Coffee Maker', 'Blender', 'Toaster', 'Knife Set', 'Cutting Board',
    'Cookware Set', 'Dinner Plates', 'Glass Set', 'Storage Container', 'Mixing Bowl',
    'Throw Pillow', 'Wall Art', 'Candle Set'
  ],
};

const adjectives = ['Premium', 'Deluxe', 'Classic', 'Modern', 'Vintage', 'Essential', 'Professional', 'Luxury'];
const colors = ['Black', 'White', 'Blue', 'Red', 'Gray', 'Navy', 'Brown', 'Green'];

// Placeholder images from various sources
const getPlaceholderImage = (category: string, index: number) => {
  const seed = `${category}-${index}`;
  return `https://picsum.photos/seed/${seed}/400/400`;
};

function generateProductDescription(name: string, category: string): string {
  const descriptions = [
    `High-quality ${name.toLowerCase()} perfect for everyday use. Made with premium materials for lasting durability.`,
    `Experience excellence with our ${name.toLowerCase()}. Designed with attention to detail and superior craftsmanship.`,
    `Elevate your style with this ${name.toLowerCase()}. A perfect blend of functionality and aesthetics.`,
    `Discover the ultimate ${name.toLowerCase()} that combines comfort, quality, and value.`,
    `Premium ${name.toLowerCase()} designed for those who appreciate quality. Perfect for any occasion.`,
  ];
  return descriptions[Math.floor(Math.random() * descriptions.length)];
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

function randomPrice(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1) + min);
}

async function seedCategories() {
  console.log('Seeding categories...');

  const categoryRecords = categories.map((cat, index) => ({
    ...cat,
    display_order: index,
    is_active: true,
  }));

  const { data, error } = await supabase
    .from('product_categories')
    .upsert(categoryRecords, { onConflict: 'slug' })
    .select();

  if (error) {
    console.error('Error seeding categories:', error);
    throw error;
  }

  console.log(`✓ Seeded ${data.length} categories`);
  return data;
}

async function seedProducts(categories: any[]) {
  console.log('Seeding products...');

  const products = [];
  const productImages = [];

  for (const category of categories) {
    const templates = productTemplates[category.slug as keyof typeof productTemplates] || [];

    for (let i = 0; i < templates.length; i++) {
      const template = templates[i];
      const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
      const color = colors[Math.floor(Math.random() * colors.length)];

      const name = Math.random() > 0.5 ? `${adjective} ${template}` : `${color} ${template}`;
      const basePrice = randomPrice(10, 200);
      const compareAtPrice = Math.random() > 0.7 ? basePrice + randomPrice(10, 50) : null;

      const product = {
        category_id: category.id,
        name,
        slug: slugify(`${name}-${category.slug}-${i}`),
        description: generateProductDescription(name, category.name),
        short_description: `${name} - ${category.name}`,
        base_price: basePrice,
        compare_at_price: compareAtPrice,
        sku: `SKU-${category.slug.toUpperCase()}-${i + 1000}`,
        is_featured: Math.random() > 0.7,
        is_active: true,
        product_type: 'physical',
        track_inventory: true,
        requires_shipping: true,
      };

      products.push(product);
    }
  }

  // Insert products in batches
  const batchSize = 50;
  const insertedProducts = [];

  for (let i = 0; i < products.length; i += batchSize) {
    const batch = products.slice(i, i + batchSize);
    const { data, error } = await supabase
      .from('products')
      .insert(batch)
      .select();

    if (error) {
      console.error('Error inserting products batch:', error);
      throw error;
    }

    insertedProducts.push(...(data || []));
    console.log(`  Inserted batch ${Math.floor(i / batchSize) + 1} (${data?.length} products)`);
  }

  console.log(`✓ Seeded ${insertedProducts.length} products`);

  // Now seed product images
  console.log('Seeding product images...');

  for (const product of insertedProducts) {
    const category = categories.find(c => c.id === product.category_id);
    const numImages = Math.random() > 0.7 ? 2 : 1; // 30% chance of 2 images

    for (let i = 0; i < numImages; i++) {
      productImages.push({
        product_id: product.id,
        image_url: getPlaceholderImage(category?.slug || 'product', Math.floor(Math.random() * 1000)),
        alt_text: product.name,
        display_order: i,
        is_primary: i === 0,
      });
    }
  }

  // Insert images in batches
  for (let i = 0; i < productImages.length; i += batchSize) {
    const batch = productImages.slice(i, i + batchSize);
    const { error } = await supabase
      .from('product_images')
      .insert(batch);

    if (error) {
      console.error('Error inserting product images batch:', error);
      throw error;
    }

    console.log(`  Inserted images batch ${Math.floor(i / batchSize) + 1} (${batch.length} images)`);
  }

  console.log(`✓ Seeded ${productImages.length} product images`);
}

async function main() {
  console.log('🌱 Starting product seeding...\n');

  try {
    const categories = await seedCategories();
    await seedProducts(categories);

    console.log('\n✅ Product seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error during seeding:', error);
    process.exit(1);
  }
}

main();
