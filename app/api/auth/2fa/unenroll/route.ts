import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';

export async function DELETE(request: Request) {
    let user;
    try {
        user = await requireAuth();
    } catch {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { factorId } = await request.json();

    if (!factorId) {
        return NextResponse.json({ error: 'factorId is required' }, { status: 400 });
    }

    const supabase = await createClient();

    const { error } = await supabase.auth.mfa.unenroll({ factorId });

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Remove backup codes
    await supabase.from('backup_codes').delete().eq('user_id', user.id);

    return NextResponse.json({ success: true });
}

export async function GET() {
    let user;
    try {
        user = await requireAuth();
    } catch {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const supabase = await createClient();

    const { data, error } = await supabase.auth.mfa.listFactors();

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
        factors: data.all ?? [],
        totpEnabled: (data.totp ?? []).some((f) => f.status === 'verified'),
    });
}
