import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';

export async function POST() {
    let user;
    try {
        user = await requireAuth();
    } catch {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const supabase = await createClient();

    // Enroll a new TOTP factor
    const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        issuer: process.env.NEXT_PUBLIC_APP_NAME ?? 'Ecommerce Platform',
    });

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
        uri: data.totp.uri,
    });
}
