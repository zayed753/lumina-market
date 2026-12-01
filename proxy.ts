import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

// ─── Rate limiters (lazy-init so build works without env vars) ───────────────
let authLimiter: Ratelimit | null = null;
let checkoutLimiter: Ratelimit | null = null;

function getAuthLimiter(): Ratelimit | null {
  if (authLimiter) return authLimiter;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token || url.startsWith('your_')) return null;
  try {
    authLimiter = new Ratelimit({
      redis: new Redis({ url, token }),
      limiter: Ratelimit.slidingWindow(10, '10 s'),
      prefix: 'rl:auth',
    });
    return authLimiter;
  } catch { return null; }
}

function getCheckoutLimiter(): Ratelimit | null {
  if (checkoutLimiter) return checkoutLimiter;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token || url.startsWith('your_')) return null;
  try {
    checkoutLimiter = new Ratelimit({
      redis: new Redis({ url, token }),
      limiter: Ratelimit.slidingWindow(5, '10 s'),
      prefix: 'rl:checkout',
    });
    return checkoutLimiter;
  } catch { return null; }
}

function getLimiter(pathname: string): Ratelimit | null {
  if (pathname.startsWith('/api/auth/')) return getAuthLimiter();
  if (pathname.startsWith('/api/checkout/') || pathname.startsWith('/api/payments/'))
    return getCheckoutLimiter();
  return null;
}

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  );
}

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://www.paypal.com https://www.google-analytics.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://picsum.photos https://fastly.picsum.photos https://images.unsplash.com https://plus.unsplash.com https://i.pravatar.cc https://api.qrserver.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co https://api.stripe.com https://www.paypal.com https://images.unsplash.com wss://*.supabase.co",
  "frame-src https://js.stripe.com https://www.paypal.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "upgrade-insecure-requests",
].join('; ');

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Rate limiting for sensitive routes
  const limiter = getLimiter(pathname);
  if (limiter) {
    const ip = getClientIp(request);
    try {
      const { success, limit, remaining, reset } = await limiter.limit(ip);
      if (!success) {
        return new NextResponse(
          JSON.stringify({ error: 'Too many requests. Please slow down.' }),
          {
            status: 429,
            headers: {
              'Content-Type': 'application/json',
              'X-RateLimit-Limit': String(limit),
              'X-RateLimit-Remaining': String(remaining),
              'X-RateLimit-Reset': String(reset),
              'Retry-After': String(Math.ceil((reset - Date.now()) / 1000)),
            },
          }
        );
      }
    } catch {
      // Redis unavailable — let the request through
    }
  }

  // Supabase session refresh + auth-guard for admin/seller routes
  const response = await updateSession(request);

  // Security headers
  response.headers.set('Content-Security-Policy', CSP);
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(self), payment=(self)'
  );

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|manifest.webmanifest|sw.js).*)',
  ],
};
