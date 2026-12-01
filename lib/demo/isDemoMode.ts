/**
 * Demo mode is active when explicitly enabled or when Supabase is not configured.
 * Portfolio deploys on Vercel without env vars and still runs fully.
 */
export function isDemoMode(): boolean {
  const flag = process.env.NEXT_PUBLIC_DEMO_MODE;
  if (flag === 'true') return true;
  if (flag === 'false') return false;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return !url || !key || url.startsWith('your_') || key.startsWith('your_');
}

/** Client-safe demo check (uses public env only). */
export function isDemoModeClient(): boolean {
  const flag = process.env.NEXT_PUBLIC_DEMO_MODE;
  if (flag === 'true') return true;
  if (flag === 'false') return false;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return !url || !key || url.startsWith('your_') || key.startsWith('your_');
}
