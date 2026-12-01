/**
 * Dynamic Sitemap Generation
 * Generates XML sitemap for products, categories, and static pages
 */

import { createClient } from '@/lib/supabase/server';

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

interface SitemapUrl {
  loc: string;
  lastmod?: string;
  changefreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: number;
}

export async function GET() {
  const supabase = await createClient();

  const urls: SitemapUrl[] = [];

  // Static pages
  const staticPages = [
    { url: '', priority: 1.0, changefreq: 'daily' as const },
    { url: '/products', priority: 0.9, changefreq: 'daily' as const },
    { url: '/services', priority: 0.9, changefreq: 'weekly' as const },
    { url: '/cart', priority: 0.5, changefreq: 'always' as const },
    { url: '/checkout', priority: 0.5, changefreq: 'always' as const },
    { url: '/login', priority: 0.3, changefreq: 'monthly' as const },
    { url: '/signup', priority: 0.3, changefreq: 'monthly' as const },
  ];

  staticPages.forEach((page) => {
    urls.push({
      loc: `${SITE_URL}${page.url}`,
      lastmod: new Date().toISOString(),
      changefreq: page.changefreq,
      priority: page.priority,
    });
  });

  // Product pages
  const { data: products } = await (supabase as any)
    .from('products')
    .select('slug, updated_at')
    .eq('active', true)
    .order('updated_at', { ascending: false })
    .limit(1000);

  if (products) {
    products.forEach((product: any) => {
      urls.push({
        loc: `${SITE_URL}/products/${product.slug}`,
        lastmod: product.updated_at,
        changefreq: 'weekly',
        priority: 0.8,
      });
    });
  }

  // Category pages
  const { data: categories } = await (supabase as any)
    .from('product_categories')
    .select('slug, updated_at')
    .eq('active', true)
    .limit(100);

  if (categories) {
    categories.forEach((category: any) => {
      urls.push({
        loc: `${SITE_URL}/products?category=${category.slug}`,
        lastmod: category.updated_at,
        changefreq: 'weekly',
        priority: 0.7,
      });
    });
  }

  // Bookable services
  const { data: services } = await (supabase as any)
    .from('bookings')
    .select('id, created_at')
    .limit(100);

  if (services) {
    urls.push({
      loc: `${SITE_URL}/services`,
      lastmod: new Date().toISOString(),
      changefreq: 'weekly',
      priority: 0.8,
    });
  }

  // Generate XML
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
      .map(
        (url) => `  <url>
    <loc>${url.loc}</loc>
    <lastmod>${url.lastmod}</lastmod>
    <changefreq>${url.changefreq}</changefreq>
    <priority>${url.priority}</priority>
  </url>`
      )
      .join('\n')}
</urlset>`;

  return new Response(sitemap, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate',
    },
  });
}
