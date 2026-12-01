/**
 * Facebook Feed API
 * Fetches Facebook page posts with caching
 */

import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

const FACEBOOK_PAGE_ID = process.env.FACEBOOK_PAGE_ID;
const FACEBOOK_ACCESS_TOKEN = process.env.FACEBOOK_ACCESS_TOKEN;
const CACHE_DURATION = 6 * 60 * 60 * 1000; // 6 hours in milliseconds

interface FacebookPost {
  id: string;
  message?: string;
  full_picture?: string;
  permalink_url: string;
  created_time: string;
  likes?: {
    summary: {
      total_count: number;
    };
  };
}

export async function GET() {
  try {
    // Check if Facebook credentials are configured
    if (!FACEBOOK_PAGE_ID || !FACEBOOK_ACCESS_TOKEN) {
      return NextResponse.json(
        {
          error: 'Facebook API not configured',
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
      .eq('platform', 'facebook')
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

    // Fetch fresh data from Facebook Graph API
    const fields = 'id,message,full_picture,permalink_url,created_time,likes.summary(true)';
    const url = `https://graph.facebook.com/v18.0/${FACEBOOK_PAGE_ID}/posts?fields=${fields}&access_token=${FACEBOOK_ACCESS_TOKEN}&limit=10`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error('Failed to fetch Facebook feed');
    }

    const data = await response.json();
    const posts: FacebookPost[] = data.data || [];

    // Cache the results
    const expiresAt = new Date(now.getTime() + CACHE_DURATION);

    await (supabase as any)
      .from('social_feed_cache')
      .upsert({
        platform: 'facebook',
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
    console.error('Facebook API error:', error);
    return NextResponse.json(
      { error: error.message, posts: [] },
      { status: 500 }
    );
  }
}
