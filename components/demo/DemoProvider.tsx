'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import DemoAuthModal from '@/components/demo/DemoAuthModal';
import { DEMO_ROLE_ROUTES, type DemoRole } from '@/lib/demo/config';
import { handleDemoApiRequest } from '@/lib/demo/api-router';
import { isDemoModeClient } from '@/lib/demo/isDemoMode';
import {
  cartItemCount,
  enterDemoRole,
  exitDemoUser,
  loadDemoSession,
  saveDemoSession,
  type DemoSession,
} from '@/lib/demo/store';
import { getDemoCategories } from '@/lib/demo/data';

interface DemoContextValue {
  isDemo: boolean;
  user: DemoSession['user'];
  userRole: string | null;
  cartItemCount: number;
  categories: ReturnType<typeof getDemoCategories>;
  enterDemoAs: (role: DemoRole, redirect?: boolean) => void;
  exitDemo: () => void;
  requireAuth: (message?: string) => boolean;
  refresh: () => void;
}

const DemoContext = createContext<DemoContextValue | null>(null);

export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext);
  if (!ctx) {
    return {
      isDemo: false,
      user: null,
      userRole: null,
      cartItemCount: 0,
      categories: [],
      enterDemoAs: () => {},
      exitDemo: () => {},
      requireAuth: () => false,
      refresh: () => {},
    };
  }
  return ctx;
}

let fetchPatched = false;

function patchFetch() {
  if (fetchPatched || typeof window === 'undefined') return;
  fetchPatched = true;
  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (isDemoModeClient() && url.includes('/api/')) {
      const demoResponse = await handleDemoApiRequest(url, init);
      if (demoResponse) return demoResponse;
    }
    return originalFetch(input, init);
  };
}

if (typeof window !== 'undefined') patchFetch();

export default function DemoProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const isDemo = isDemoModeClient();
  const [session, setSession] = useState<DemoSession | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | undefined>();
  const [pendingRedirect, setPendingRedirect] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setSession(loadDemoSession());
  }, []);

  useEffect(() => {
    if (!isDemo) return;
    patchFetch();
    refresh();
    const onSessionChange = () => refresh();
    window.addEventListener('lumina-demo-session', onSessionChange);
    return () => window.removeEventListener('lumina-demo-session', onSessionChange);
  }, [isDemo, refresh]);

  const enterDemoAs = useCallback(
    (role: DemoRole, redirect = true) => {
      const next = enterDemoRole(loadDemoSession(), role);
      setSession(next);
      setAuthModalOpen(false);
      if (redirect) {
        router.push(DEMO_ROLE_ROUTES[role]);
        router.refresh();
      }
    },
    [router]
  );

  const exitDemo = useCallback(() => {
    const next = exitDemoUser(loadDemoSession());
    setSession(next);
    router.push('/');
    router.refresh();
  }, [router]);

  const requireAuth = useCallback(
    (message?: string): boolean => {
      const current = loadDemoSession();
      if (current.user) return true;
      setAuthMessage(message);
      setAuthModalOpen(true);
      return false;
    },
    []
  );

  const handleModalSelect = useCallback(
    (role: DemoRole) => {
      enterDemoAs(role, !pendingRedirect);
      if (pendingRedirect) {
        router.push(pendingRedirect);
        setPendingRedirect(null);
      }
    },
    [enterDemoAs, pendingRedirect, router]
  );

  const value = useMemo<DemoContextValue>(
    () => ({
      isDemo,
      user: session?.user ?? null,
      userRole: session?.user?.role ?? null,
      cartItemCount: session ? cartItemCount(session) : 0,
      categories: isDemo ? getDemoCategories() : [],
      enterDemoAs,
      exitDemo,
      requireAuth,
      refresh,
    }),
    [isDemo, session, enterDemoAs, exitDemo, requireAuth, refresh]
  );

  if (!isDemo) return <>{children}</>;

  return (
    <DemoContext.Provider value={value}>
      {children}
      <DemoAuthModal
        open={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingRedirect(null);
        }}
        onSelectRole={handleModalSelect}
        message={authMessage}
      />
    </DemoContext.Provider>
  );
}
