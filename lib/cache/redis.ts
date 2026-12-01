import { Redis } from '@upstash/redis';

// Graceful no-op when env vars aren't configured
function createRedisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token || url.startsWith('your_')) return null;
  try {
    return new Redis({ url, token });
  } catch {
    return null;
  }
}

export const redis = createRedisClient();
export const REDIS_AVAILABLE = redis !== null;

/** Cache a value. Falls back to executing fn directly when Redis is unavailable. */
export async function cachedGet<T>(
  key: string,
  fn: () => Promise<T>,
  ttlSeconds = 300
): Promise<T> {
  if (!redis) return fn();
  try {
    const cached = await redis.get<T>(key);
    if (cached !== null && cached !== undefined) return cached;
    const fresh = await fn();
    await redis.set(key, fresh, { ex: ttlSeconds });
    return fresh;
  } catch {
    // Redis error — fall through to live query
    return fn();
  }
}

/** Delete one or more cache keys. Safe no-op if Redis unavailable. */
export async function invalidateCache(...keys: string[]): Promise<void> {
  if (!redis || keys.length === 0) return;
  try {
    await redis.del(...keys);
  } catch {
    // Ignore invalidation errors
  }
}

// ─── Canonical cache keys ──────────────────────────────────────────────────
export const CacheKeys = {
  products: (page: number, params: string) => `products:${page}:${params}`,
  product: (id: string) => `product:${id}`,
  categories: () => 'categories:all',
  featuredProducts: () => 'products:featured',
  sellerProfile: (id: string) => `seller:${id}`,
  socialFeed: () => 'social:feed',
};
