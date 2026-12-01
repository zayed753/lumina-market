/**
 * Instagram Feed API
 * Fetches Instagram posts with caching
 */

import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

const INSTAGRAM_USER_ID = process.env.INSTAGRAM_USER_ID;
const INSTAGRAM_ACCESS_TOKEN = process.env.INSTAGRAM_ACCESS_TOKEN;
const CACHE_DURATION = 6 * 60 * 60 * 1000; // 6 hours in milliseconds

interface InstagramPost {
  id: string;
  caption?: string;
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  media_url: string;
  permalink: string;
  timestamp: string;
  username?: string;
}

export async function GET() {
  try {
    // Check if Instagram credentials are configured
    if (!INSTAGRAM_USER_ID || !INSTAGRAM_ACCESS_TOKEN) {
      return NextResponse.json(
        {
          error: 'Instagram API not configured',
          posts: [],
          cached: false
        },
        { status: 200 }
      );
    }

    const supabase = await createClient();

    // Check cache first
    const { data: cached } = await (supabase as any)
      .from('social_feed_cache')
      .select('data, cached_at, expires_at')
      .eq('platform', 'instagram')
      .single();

    const now = new Date();

    // Return cached data if still valid
    if (cached && new Date(cached.expires_at) > now) {
      return NextResponse.json({
        posts: cached.data,
        cached: true,
        cachedAt: cached.cached_at,
      });
    }

    // Fetch fresh data from Instagram API
    const fields = 'id,caption,media_type,media_url,permalink,timestamp,username';
    const url = `https://graph.instagram.com/${INSTAGRAM_USER_ID}/media?fields=${fields}&access_token=${INSTAGRAM_ACCESS_TOKEN}&limit=12`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error('Failed to fetch Instagram feed');
    }

    const data = await response.json();
    const posts: InstagramPost[] = data.data || [];

    // Cache the results
    const expiresAt = new Date(now.getTime() + CACHE_DURATION);

    await (supabase as any)
      .from('social_feed_cache')
      .upsert({
        platform: 'instagram',
        data: posts,
        cached_at: now.toISOString(),
        expires_at: expiresAt.toISOString(),
      });

    return NextResponse.json({
      posts,
      cached: false,
      cachedAt: now.toISOString(),
    });
  } catch (error: any) {
    console.error('Instagram API error:', error);
    return NextResponse.json(
      { error: error.message, posts: [] },
      { status: 500 }
    );
  }
}
