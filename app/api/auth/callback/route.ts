import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Handles OAuth callback from Supabase (Google, etc.)
 * Supabase redirects here with ?code=... after OAuth login.
 */
export async function GET(request: NextRequest) {
    const { searchParams, origin } = request.nextUrl;
    const code = searchParams.get('code');
    const token_hash = searchParams.get('token_hash');
    const type = searchParams.get('type');
    const next = searchParams.get('next') ?? '/account';

    const supabase = await createClient();

    // Handle password recovery / email confirmation via token_hash
    if (token_hash && type) {
        const { error } = await supabase.auth.verifyOtp({
            token_hash,
            type: type as any,
        });

        if (error) {
            const msg = encodeURIComponent(error.message);
            return NextResponse.redirect(`${origin}/login?error=${msg}`);
        }

        return NextResponse.redirect(`${origin}${next}`);
    }

    if (!code) {
        return NextResponse.redirect(`${origin}/login?error=missing_code`);
    }

    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
        const msg = encodeURIComponent(error.message);
        return NextResponse.redirect(`${origin}/login?error=${msg}`);
    }

    // Ensure profile row exists (in case trigger didn't fire)
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
        const fullName = user.user_metadata?.full_name ?? user.user_metadata?.name ?? '';
        const avatarUrl = user.user_metadata?.avatar_url ?? null;

        // Try UPDATE first (profile should exist from handle_new_user trigger)
        const { data: updated, error: updateError } = await supabase
            .from('profiles')
            .update({
                full_name: fullName,
                avatar_url: avatarUrl,
                updated_at: new Date().toISOString(),
            })
            .eq('id', user.id)
            .select('id')
            .single();

        // If UPDATE found no rows, the trigger didn't fire — INSERT instead
        if (!updated && !updateError) {
            await supabase.from('profiles').insert({
                id: user.id,
                email: user.email ?? '',
                full_name: fullName,
                avatar_url: avatarUrl,
                role: 'customer',
            });
        }
    }

    return NextResponse.redirect(`${origin}${next}`);
}
