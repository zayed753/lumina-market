/**
 * SEO Metadata Utilities
 * Generates dynamic meta tags, Open Graph tags, and structured data
 */

import type { Metadata } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || 'Lumina Market';
const SITE_DESCRIPTION = 'Your one-stop shop for premium products and professional services. Book appointments and shop online.';

interface PageMetadataOptions {
  title: string;
  description?: string;
  image?: string;
  canonical?: string;
  keywords?: string[];
  type?: 'website' | 'article' | 'product';
  noindex?: boolean;
}

export function generatePageMetadata(options: PageMetadataOptions): Metadata {
  const {
    title,
    description = SITE_DESCRIPTION,
    image = `${SITE_URL}/og-default.png`,
    canonical,
    keywords = [],
    type = 'website',
    noindex = false,
  } = options;

  const fullTitle = title === SITE_NAME ? title : `${title} | ${SITE_NAME}`;
  const canonicalUrl = canonical || SITE_URL;

  const metadata: Metadata = {
    title: fullTitle,
    description,
    keywords: keywords.join(', '),
    robots: noindex ? 'noindex,nofollow' : 'index,follow',
    openGraph: {
      type: type === 'product' ? 'website' : type,
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      url: canonicalUrl,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [image],
    },
    alternates: {
      canonical: canonicalUrl,
    },
  };

  return metadata;
}

export function generateProductMetadata(product: {
  name: string;
  description: string;
  price: number;
  image_url?: string;
  slug: string;
}): Metadata {
  return generatePageMetadata({
    title: product.name,
    description: product.description,
    image: product.image_url || `${SITE_URL}/og-default.png`,
    canonical: `${SITE_URL}/products/${product.slug}`,
    keywords: [product.name, 'buy', 'shop', 'ecommerce'],
    type: 'product',
  });
}

export function generateCategoryMetadata(category: {
  name: string;
  description?: string;
  slug: string;
}): Metadata {
  return generatePageMetadata({
    title: `${category.name} - Shop Now`,
    description: category.description || `Browse our selection of ${category.name.toLowerCase()} products.`,
    canonical: `${SITE_URL}/products?category=${category.slug}`,
    keywords: [category.name, 'products', 'shop'],
  });
}
