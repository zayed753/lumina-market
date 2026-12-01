import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { createHash } from 'crypto';
import type { NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
    const { essential, analytics, marketing } = await request.json();

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Hash the IP for compliance (do not store raw)
    const rawIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '';
    const ipHash = rawIp ? createHash('sha256').update(rawIp).digest('hex') : null;

    await supabase.from('cookie_consents').insert({
        user_id: user?.id ?? null,
        essential: essential ?? true,
        analytics: analytics ?? false,
        marketing: marketing ?? false,
        ip_hash: ipHash,
    });

    return NextResponse.json({ success: true });
}
