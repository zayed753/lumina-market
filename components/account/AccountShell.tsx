'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Package, MapPin, RotateCcw, MessageSquare,
  Repeat, Bell, ShieldCheck, Star, Users, Wallet, Heart, CreditCard, CalendarDays,
} from 'lucide-react';
import { useDemo } from '@/components/demo/DemoProvider';
import DemoAuthModal from '@/components/demo/DemoAuthModal';
import { useEffect, useState } from 'react';
import { BRAND_COLORS } from '@/lib/demo/config';

const NAV = [
  { href: '/account', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/account/orders', label: 'Orders', icon: Package },
  { href: '/account/bookings', label: 'Bookings', icon: CalendarDays },
  { href: '/account/wishlist', label: 'Wishlist', icon: Heart },
  { href: '/account/addresses', label: 'Addresses', icon: MapPin },
  { href: '/account/returns', label: 'Returns', icon: RotateCcw },
  { href: '/account/support', label: 'Support', icon: MessageSquare },
  { href: '/account/subscriptions', label: 'Subscriptions', icon: Repeat },
  { href: '/account/rewards', label: 'Rewards', icon: Star },
  { href: '/account/referrals', label: 'Referrals', icon: Users },
  { href: '/account/store-credit', label: 'Store Credit', icon: Wallet },
  { href: '/account/notifications', label: 'Notifications', icon: Bell },
  { href: '/account/security', label: 'Security', icon: ShieldCheck },
  { href: '/account/profile', label: 'Profile', icon: CreditCard },
];

export default function AccountShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const demo = useDemo();
  const [authOpen, setAuthOpen] = useState(false);

  useEffect(() => {
    if (demo.isDemo && !demo.user) setAuthOpen(true);
  }, [demo.isDemo, demo.user]);

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-600 mb-1">My Account</p>
          <h1 className="text-2xl font-bold text-slate-900">
            {demo.user ? `Hi, ${demo.user.full_name.split(' ')[0]}` : 'Guest'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage orders, rewards, and preferences on {demo.isDemo ? 'this demo' : 'your account'}.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col lg:flex-row gap-8">
        <aside className="lg:w-56 flex-shrink-0">
          <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
            {NAV.map(({ href, label, icon: Icon, exact }) => (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive(href, exact)
                    ? 'text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
                style={isActive(href, exact) ? { backgroundColor: BRAND_COLORS.accent } : undefined}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            ))}
          </nav>
        </aside>

        <div className="flex-1 min-w-0">{children}</div>
      </div>

      {demo.isDemo && (
        <DemoAuthModal
          open={authOpen && !demo.user}
          onClose={() => setAuthOpen(false)}
          onSelectRole={(role) => {
            demo.enterDemoAs(role);
            setAuthOpen(false);
          }}
          message="Sign in with a demo role to explore the full customer account."
        />
      )}
    </div>
  );
}
