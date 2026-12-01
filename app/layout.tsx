import type { Metadata } from 'next';
import './globals.css';
import Header from '@/components/layouts/Header';
import Footer from '@/components/layouts/Footer';
import CompareBar from '@/components/compare/CompareBar';
import { CurrencyProvider } from '@/components/payments/CurrencyProvider';
import { getCurrencyStatePayload } from '@/lib/payments/currency-server';
import { createClient } from '@/lib/supabase/server';
import { getCategories } from '@/services/categoryService';
import ServiceWorkerRegistrar from '@/components/layouts/ServiceWorkerRegistrar';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { isRTL, type Locale } from '@/i18n/config';
import CookieConsent from '@/components/ui/CookieConsent';
import SessionGuard from '@/components/layouts/SessionGuard';
import DemoProvider from '@/components/demo/DemoProvider';
import DemoBanner from '@/components/demo/DemoBanner';
import ToastProvider from '@/components/ui/ToastProvider';
import { BRAND } from '@/lib/demo/config';
import { getDemoCategories, isDemoMode } from '@/lib/demo/data';

export const metadata: Metadata = {
  title: `${BRAND.fullName} — Shop products & book services`,
  description: BRAND.tagline,
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/apple-touch-icon.png' }],
  },
  manifest: '/manifest.webmanifest',
};

export const dynamic = 'force-dynamic';

async function getLayoutData() {
  if (isDemoMode()) {
    const currencyState = await getCurrencyStatePayload();
    return {
      user: null,
      userRole: null,
      categories: getDemoCategories(),
      cartItemCount: 0,
      currencyState,
      demoMode: true,
    };
  }

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const categories = await getCategories();

    // Get cart count and user role
    let cartItemCount = 0;
    let userRole: string | null = null;
    if (user) {
      const [cartRes, profileRes] = await Promise.all([
        supabase
          .from('cart_items')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id),
        supabase
          .from('profiles')
          .select('role, full_name, avatar_url')
          .eq('id', user.id)
          .single(),
      ]);
      const profileData = (profileRes as any).data;
      cartItemCount = cartRes.count || 0;
      userRole = profileData?.role ?? null;
      if (profileData?.full_name) {
        (user as any).full_name = profileData.full_name;
      }
      if (profileData?.avatar_url) {
        (user as any).avatar_url = profileData.avatar_url;
      }
      // Fallback: use Supabase auth metadata avatar if profile has none
      if (!(user as any).avatar_url && user.user_metadata?.avatar_url) {
        (user as any).avatar_url = user.user_metadata.avatar_url;
      }
    }

    const currencyState = await getCurrencyStatePayload(user?.id);

    return { user, userRole, categories, cartItemCount, currencyState, demoMode: false };
  } catch (error) {
    console.error('Error loading layout data:', error);
    return {
      user: null,
      userRole: null,
      categories: [],
      cartItemCount: 0,
      currencyState: await getCurrencyStatePayload(),
      demoMode: isDemoMode(),
    };
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { user, userRole, categories, cartItemCount, currencyState, demoMode } = await getLayoutData();
  const locale = await getLocale();
  const messages = await getMessages();
  const dir = isRTL(locale as Locale) ? 'rtl' : 'ltr';

  return (
    <html lang={locale} dir={dir}>
      <body className="antialiased">
        {/* H2: Skip to main content for keyboard/screen-reader users */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[9999] focus:bg-white focus:text-slate-900 focus:px-4 focus:py-2 focus:rounded focus:shadow-lg focus:font-medium"
        >
          Skip to main content
        </a>
        <ServiceWorkerRegistrar />
        {!demoMode && <SessionGuard hasServerSession={!!user} />}
        <NextIntlClientProvider locale={locale} messages={messages}>
          <CurrencyProvider initialState={currencyState}>
            <DemoProvider>
            <ToastProvider>
            <DemoBanner />
            <Header user={user} userRole={userRole} categories={categories} cartItemCount={cartItemCount} locale={locale} />
            {/* H2: aria-live region for screen-reader cart announcements */}
            <div
              id="cart-announcer"
              aria-live="polite"
              aria-atomic="true"
              className="sr-only"
            />
            <main id="main-content" tabIndex={-1}>
              {children}
            </main>
            <Footer />
            <CompareBar />
            <CookieConsent />
            </ToastProvider>
            </DemoProvider>
          </CurrencyProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
