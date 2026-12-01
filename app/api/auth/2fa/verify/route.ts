import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';
import { createHash, randomBytes } from 'crypto';

/** Hash a backup code for storage */
function hashCode(code: string): string {
    return createHash('sha256').update(code).digest('hex');
}

/** Generate 8 random backup codes (format: XXXX-XXXX) */
function generateBackupCodes(): string[] {
    return Array.from({ length: 8 }, () => {
        const bytes = randomBytes(4).toString('hex').toUpperCase();
        return `${bytes.slice(0, 4)}-${bytes.slice(4, 8)}`;
    });
}

export async function POST(request: Request) {
    let user;
    try {
        user = await requireAuth();
    } catch {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { factorId, code } = await request.json();

    if (!factorId || !code) {
        return NextResponse.json({ error: 'factorId and code are required' }, { status: 400 });
    }

    const supabase = await createClient();

    // Create a challenge then verify
    const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({ factorId });
    if (challengeError) {
        return NextResponse.json({ error: challengeError.message }, { status: 400 });
    }

    const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code,
    });

    if (verifyError) {
        return NextResponse.json({ error: 'Invalid verification code' }, { status: 400 });
    }

    // Generate and store backup codes
    const backupCodes = generateBackupCodes();
    const codeRows = backupCodes.map((c) => ({
        user_id: user.id,
        code_hash: hashCode(c),
    }));

    // Delete previous backup codes for this user
    await supabase.from('backup_codes').delete().eq('user_id', user.id);

    const { error: insertError } = await supabase.from('backup_codes').insert(codeRows);
    if (insertError) {
        // Non-critical — 2FA is already enabled, backup codes just failed to store
        console.error('Failed to store backup codes:', insertError.message);
    }

    return NextResponse.json({ success: true, backupCodes });
}
