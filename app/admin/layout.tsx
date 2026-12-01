'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Store,
  Calendar,
  RotateCcw,
  Zap,
  Image,
  MessageSquare,
  BarChart3,
  LogOut,
  Shield,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import DemoAuthModal from '@/components/demo/DemoAuthModal';
import { useDemo } from '@/components/demo/DemoProvider';
import { BRAND } from '@/lib/demo/config';

const NAV = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { href: '/admin/products', label: 'Products', icon: Package },
  { href: '/admin/inventory', label: 'Inventory', icon: BarChart3 },
  { href: '/admin/customers', label: 'Customers', icon: Users },
  { href: '/admin/sellers', label: 'Sellers', icon: Store },
  { href: '/admin/bookings', label: 'Bookings', icon: Calendar },
  { href: '/admin/returns', label: 'Returns', icon: RotateCcw },
  { href: '/admin/promotions', label: 'Promotions', icon: Zap },
  { href: '/admin/hero-slides', label: 'Hero Slides', icon: Image },
  { href: '/admin/support-tickets', label: 'Support', icon: MessageSquare },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const demo = useDemo();
  const [authOpen, setAuthOpen] = useState(false);

  useEffect(() => {
    if (demo.isDemo && (!demo.user || demo.user.role !== 'admin')) {
      setAuthOpen(true);
    }
  }, [demo.isDemo, demo.user]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    demo.exitDemo();
    router.push('/');
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="w-64 bg-slate-900 text-white flex flex-col shrink-0">
        <div className="p-6 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-teal-400" />
            <div>
              <span className="font-bold text-lg">{BRAND.fullName}</span>
              <span className="text-slate-400 text-sm block">Admin Console</span>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive(href)
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-700 space-y-1">
          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <Store className="w-4 h-4" />
            Back to Store
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-400 hover:bg-slate-800 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">{children}</main>

      {demo.isDemo && (
        <DemoAuthModal
          open={authOpen && (!demo.user || demo.user.role !== 'admin')}
          onClose={() => setAuthOpen(false)}
          onSelectRole={(role) => {
            demo.enterDemoAs(role);
            setAuthOpen(false);
          }}
          message="Sign in as Demo Admin to access the platform console."
        />
      )}
    </div>
  );
}
