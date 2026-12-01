import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';

/**
 * DELETE /api/account/delete
 * Soft-deletes the account (GDPR right to erasure):
 * - Anonymises PII on the profiles row
 * - Signs the user out
 * Note: Actual auth.users deletion is deferred to a background job /
 *       can be done manually via Supabase dashboard for audit purposes.
 */
export async function DELETE() {
    let user;
    try {
        user = await requireAuth();
    } catch {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const supabase = await createClient();

    // Anonymise profile PII
    const { error: updateError } = await supabase
        .from('profiles')
        .update({
            full_name: 'Deleted User',
            email: `deleted_${user.id}@deleted.invalid`,
            phone: null,
            avatar_url: null,
            deleted_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

    if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    // Sign out
    await supabase.auth.signOut();

    return NextResponse.json({ success: true });
}
