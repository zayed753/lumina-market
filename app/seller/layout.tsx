'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  DollarSign,
  BarChart2,
  Calendar,
  Store,
  Settings,
  LogOut,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import DemoAuthModal from '@/components/demo/DemoAuthModal';
import { useDemo } from '@/components/demo/DemoProvider';
import { BRAND, BRAND_COLORS } from '@/lib/demo/config';

const navItems = [
  { href: '/seller/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/seller/products', label: 'My Products', icon: Package },
  { href: '/seller/orders', label: 'My Orders', icon: ShoppingBag },
  { href: '/seller/bookings', label: 'My Bookings', icon: Calendar },
  { href: '/seller/earnings', label: 'Earnings & Payouts', icon: DollarSign },
  { href: '/seller/analytics', label: 'Analytics', icon: BarChart2 },
  { href: '/seller/storefront', label: 'My Storefront', icon: Store },
  { href: '/seller/settings', label: 'Settings', icon: Settings },
];

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const demo = useDemo();
  const [authOpen, setAuthOpen] = useState(false);
  const isOnboarding = pathname === '/seller/onboarding';

  useEffect(() => {
    if (demo.isDemo && !isOnboarding && (!demo.user || demo.user.role === 'customer')) {
      setAuthOpen(true);
    }
  }, [demo.isDemo, demo.user, isOnboarding]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    demo.exitDemo();
    router.push('/');
  };

  if (isOnboarding) {
    return <>{children}</>;
  }

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0">
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Store className="w-6 h-6" style={{ color: BRAND_COLORS.accent }} />
            <div>
              <span className="font-bold text-slate-900 text-lg">{BRAND.name}</span>
              <span className="text-slate-500 text-sm block">Seller Hub</span>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive(href) ? 'text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
              style={isActive(href) ? { backgroundColor: BRAND_COLORS.accent } : undefined}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-1">
          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <Store className="w-4 h-4" />
            Back to Store
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">{children}</main>

      {demo.isDemo && (
        <DemoAuthModal
          open={authOpen && (!demo.user || demo.user.role === 'customer')}
          onClose={() => setAuthOpen(false)}
          onSelectRole={(role) => {
            demo.enterDemoAs(role);
            setAuthOpen(false);
          }}
          message="Sign in as Demo Seller to manage products, orders, and earnings."
        />
      )}
    </div>
  );
}
