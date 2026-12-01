/**
 * Server-safe demo data queries (no sessionStorage).
 * Used by SSR pages and services when isDemoMode() is true.
 */

import {
  getSeedCategories,
  getSeedProductBySlug,
  getSeedProducts,
  type DemoCategory,
  type DemoProduct,
} from '@/lib/demo/seed/catalog';
import { getSeedHeroSlides } from '@/lib/demo/seed/extras';
import { isDemoMode } from '@/lib/demo/isDemoMode';

export { isDemoMode };

interface ProductFilters {
  category?: string;
  search?: string;
  featured?: boolean;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  product_type?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'rating' | 'popular';
}

export function getDemoCategories(): DemoCategory[] {
  return getSeedCategories();
}

export function getDemoHeroSlides() {
  return getSeedHeroSlides();
}

export function filterDemoProducts(filters: ProductFilters = {}, page = 1, limit = 20) {
  let items = [...getSeedProducts()];

  if (filters.product_type) {
    items = items.filter((p) => p.product_type === filters.product_type);
  }

  if (filters.category) {
    const cat = getSeedCategories().find(
      (c) => c.id === filters.category || c.slug === filters.category
    );
    if (cat) items = items.filter((p) => p.category_id === cat.id);
  }

  if (filters.search) {
    const q = filters.search.toLowerCase();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.product_categories.name.toLowerCase().includes(q)
    );
  }

  if (filters.featured) {
    items = items.filter((p) => p.is_featured);
  }

  if (filters.minPrice != null) {
    items = items.filter((p) => p.base_price >= filters.minPrice!);
  }

  if (filters.maxPrice != null) {
    items = items.filter((p) => p.base_price <= filters.maxPrice!);
  }

  if (filters.inStock) {
    items = items.filter((p) => p.stock_quantity > 0);
  }

  switch (filters.sort) {
    case 'price_asc':
      items.sort((a, b) => a.base_price - b.base_price);
      break;
    case 'price_desc':
      items.sort((a, b) => b.base_price - a.base_price);
      break;
    case 'rating':
      items.sort((a, b) => b.average_rating - a.average_rating);
      break;
    case 'popular':
      items.sort((a, b) => b.review_count - a.review_count);
      break;
    default:
      items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  const total = items.length;
  const from = (page - 1) * limit;
  const products = items.slice(from, from + limit);

  return {
    products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export function getDemoProductBySlug(slug: string): DemoProduct | null {
  return getSeedProductBySlug(slug) ?? null;
}

export function getDemoBestSellersByCategory(categorySlug: string, limit = 15) {
  const { products } = filterDemoProducts({ category: categorySlug, sort: 'popular' }, 1, limit);
  return products;
}

export function getDemoCategoryBySlug(slug: string) {
  return getSeedCategories().find((c) => c.slug === slug) ?? null;
}
