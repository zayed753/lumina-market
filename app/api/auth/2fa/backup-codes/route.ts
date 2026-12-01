import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';
import { createHash, randomBytes } from 'crypto';

function hashCode(code: string): string {
    return createHash('sha256').update(code).digest('hex');
}

function generateBackupCodes(): string[] {
    return Array.from({ length: 8 }, () => {
        const bytes = randomBytes(4).toString('hex').toUpperCase();
        return `${bytes.slice(0, 4)}-${bytes.slice(4, 8)}`;
    });
}

/** Regenerate all backup codes */
export async function POST() {
    let user;
    try {
        user = await requireAuth();
    } catch {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const supabase = await createClient();

    const backupCodes = generateBackupCodes();
    const codeRows = backupCodes.map((c) => ({
        user_id: user.id,
        code_hash: hashCode(c),
    }));

    await supabase.from('backup_codes').delete().eq('user_id', user.id);
    const { error } = await supabase.from('backup_codes').insert(codeRows);

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ backupCodes });
}

/** Use a backup code during login (verify it) */
export async function PUT(request: Request) {
    let user;
    try {
        user = await requireAuth();
    } catch {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { code } = await request.json();
    if (!code) {
        return NextResponse.json({ error: 'code is required' }, { status: 400 });
    }

    const supabase = await createClient();
    const codeHash = hashCode(code.trim().toUpperCase());

    const { data, error } = await supabase
        .from('backup_codes')
        .select('id, used')
        .eq('user_id', user.id)
        .eq('code_hash', codeHash)
        .single();

    if (error || !data) {
        return NextResponse.json({ error: 'Invalid backup code' }, { status: 400 });
    }

    if (data.used) {
        return NextResponse.json({ error: 'Backup code already used' }, { status: 400 });
    }

    await supabase
        .from('backup_codes')
        .update({ used: true, used_at: new Date().toISOString() })
        .eq('id', data.id);

    return NextResponse.json({ success: true });
}
