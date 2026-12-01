'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';

/**
 * Clears the Supabase session when the browser is closed and reopened.
 * Strategy: sessionStorage is cleared when the browser/tab is closed.
 * On each fresh browser open we check for the flag; if missing while a
 * server-side cookie session exists, we sign the user out transparently.
 */

// Pages where we should NOT force-logout even if the session flag is missing.
// Password reset email opens in a fresh tab without the sessionStorage flag.
const SKIP_LOGOUT_PATHS = ['/reset-password'];

export default function SessionGuard({ hasServerSession }: { hasServerSession: boolean }) {
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        const FLAG = 'sb_browser_session_active';

        if (!sessionStorage.getItem(FLAG)) {
            // Fresh browser open — no in-session flag found
            if (hasServerSession && !SKIP_LOGOUT_PATHS.includes(pathname)) {
                // There was a lingering cookie session — sign it out
                fetch('/api/auth/logout', { method: 'POST' }).then(() => {
                    router.refresh();
                });
            }
            // Mark this browser session as active regardless
            sessionStorage.setItem(FLAG, '1');
        }
        // Session already active — do nothing, user is legitimately logged in
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    return null;
}
