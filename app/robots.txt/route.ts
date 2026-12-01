/**
 * Robots.txt Configuration
 * Defines crawling rules for search engines
 */

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export async function GET() {
  const robots = `# Robots.txt for ${SITE_URL}

User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin/
Disallow: /dashboard/
Disallow: /cart
Disallow: /checkout
Disallow: /login
Disallow: /signup

# Sitemap
Sitemap: ${SITE_URL}/sitemap.xml

# Crawl-delay (optional, for aggressive bots)
Crawl-delay: 1

# Specific bot rules
User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /
`;

  return new Response(robots, {
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, s-maxage=86400',
    },
  });
}
