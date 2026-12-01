import { createBrowserClient } from '@supabase/ssr';
import { isDemoModeClient } from '@/lib/demo/isDemoMode';
import { createDemoSupabaseClient } from '@/lib/supabase/demo-stub';

export function createClient() {
  if (isDemoModeClient()) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return createDemoSupabaseClient() as any;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return createDemoSupabaseClient() as any;
  }

  return createBrowserClient(url, key);
}
