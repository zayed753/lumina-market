/**
 * No-op Supabase client used during demo mode so existing code paths
 * do not throw when env vars are absent.
 */

function chainable(): any {
  const handler: ProxyHandler<object> = {
    get(_target, prop) {
      if (prop === 'then') return undefined;
      if (prop === 'data') return null;
      if (prop === 'error') return null;
      if (prop === 'count') return 0;
      return (..._args: unknown[]) => new Proxy({}, handler);
    },
  };
  return new Proxy({}, handler);
}

export function createDemoSupabaseClient() {
  return {
    from: () => chainable(),
    auth: {
      getUser: async () => ({ data: { user: null }, error: null }),
      signInWithPassword: async () => ({ data: { user: null, session: null }, error: { message: 'Demo mode' } }),
      signUp: async () => ({ data: { user: null, session: null }, error: { message: 'Demo mode' } }),
      signOut: async () => ({ error: null }),
      signInWithOAuth: async () => ({ data: { url: null }, error: { message: 'Demo mode' } }),
      exchangeCodeForSession: async () => ({ data: { session: null }, error: null }),
      resetPasswordForEmail: async () => ({ data: {}, error: null }),
    },
    rpc: async () => ({ data: null, error: null }),
    channel: () => ({
      on: function () { return this; },
      subscribe: async () => 'SUBSCRIBED',
      unsubscribe: async () => undefined,
    }),
    removeChannel: async () => undefined,
  };
}
