'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ShoppingCart, Search, MapPin, Menu, Store, LogOut, User, Shield } from 'lucide-react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import MobileNavDrawer from '@/components/layouts/MobileNavDrawer';
import NotificationBell from '@/components/notifications/NotificationBell';
import CurrencySelector from '@/components/payments/CurrencySelector';
import LanguageSelector from '@/components/layouts/LanguageSelector';
import { useDemo } from '@/components/demo/DemoProvider';
import { BRAND, BRAND_COLORS } from '@/lib/demo/config';

interface HeaderProps {
  user?: any;
  userRole?: string | null;
  cartItemCount?: number;
  categories?: any[];
  locale?: string;
}

function stringToColor(str: string): string {
  const colors = [
    '#0d9488', '#6366f1', '#d97706', '#0891b2', '#7c3aed',
    '#059669', '#dc2626', '#2563eb', '#db2777', '#ca8a04',
  ];
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export default function Header({
  user: serverUser,
  userRole: serverUserRole,
  cartItemCount: serverCartCount = 0,
  categories: serverCategories = [],
  locale = 'en',
}: HeaderProps) {
  const demo = useDemo();
  const user = demo.isDemo ? demo.user : serverUser;
  const userRole = demo.isDemo ? demo.userRole : serverUserRole;
  const cartItemCount = demo.isDemo ? demo.cartItemCount : serverCartCount;
  const categories = demo.isDemo && demo.categories.length > 0 ? demo.categories : serverCategories;

  const [searchTerm, setSearchTerm] = useState('');
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      window.location.href = `/products?search=${encodeURIComponent(searchTerm)}`;
    }
  };

  async function handleLogout() {
    if (demo.isDemo) {
      demo.exitDemo();
      return;
    }
    await fetch('/api/auth/logout', { method: 'POST' });
    router.refresh();
  }

  const accountHref = user
    ? userRole === 'seller'
      ? '/seller/dashboard'
      : userRole === 'admin'
        ? '/admin/dashboard'
        : '/account'
    : '/login';

  return (
    <>
    <MobileNavDrawer
      open={mobileNavOpen}
      onClose={() => setMobileNavOpen(false)}
      categories={categories}
      isDemo={demo.isDemo}
      user={user}
      userRole={userRole ?? null}
      onDemoCustomer={() => demo.enterDemoAs('customer')}
      onDemoSeller={() => demo.enterDemoAs('seller')}
      onDemoAdmin={() => demo.enterDemoAs('admin')}
    />
    <header className="text-white sticky top-0 z-50" style={{ backgroundColor: BRAND_COLORS.header }}>
      <div style={{ backgroundColor: BRAND_COLORS.header }}>
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-2 sm:gap-3 py-2 min-w-0">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 border border-transparent hover:border-white/40 px-1 sm:px-2 py-1 rounded-lg flex-shrink-0">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm" style={{ backgroundColor: BRAND_COLORS.accent }}>
                L
              </div>
              <div className="hidden sm:block text-white leading-tight">
                <span className="text-xl font-bold tracking-tight">{BRAND.name}</span>
                <span className="text-sm font-medium text-teal-300 ml-0.5">{BRAND.suffix}</span>
              </div>
            </Link>

            <Link href="/account/addresses" className="hidden md:flex items-center gap-1 border border-transparent hover:border-white/40 p-2 rounded-lg">
              <MapPin className="w-5 h-5 text-teal-300" />
              <div className="text-xs">
                <div className="text-slate-400">Deliver to</div>
                <div className="font-semibold">United States</div>
              </div>
            </Link>

            <form onSubmit={handleSearch} className="flex-1 flex items-center min-w-0 max-w-2xl">
              <select className="hidden md:block bg-slate-100 text-slate-900 px-3 py-2.5 rounded-l-lg border-none focus:outline-none text-sm">
                <option>All</option>
                {categories.slice(0, 8).map((cat) => (
                  <option key={cat.id} value={cat.slug}>{cat.name}</option>
                ))}
              </select>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search Lumina Market..."
                className="flex-1 min-w-0 px-3 sm:px-4 py-2.5 text-slate-900 focus:outline-none text-sm w-full"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-r-lg transition-colors"
                style={{ backgroundColor: BRAND_COLORS.cta }}
              >
                <Search className="w-5 h-5 text-white" />
              </button>
            </form>

            <CurrencySelector />
            <LanguageSelector currentLocale={locale} />

            {/* Demo role buttons (guest) or account menu (signed in) */}
            {demo.isDemo && !user ? (
              <div className="hidden lg:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => demo.enterDemoAs('customer')}
                  className="text-xs font-semibold px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 transition-colors whitespace-nowrap"
                >
                  Demo Customer
                </button>
                <button
                  type="button"
                  onClick={() => demo.enterDemoAs('seller')}
                  className="text-xs font-semibold px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 transition-colors whitespace-nowrap"
                >
                  Demo Seller
                </button>
                <button
                  type="button"
                  onClick={() => demo.enterDemoAs('admin')}
                  className="text-xs font-semibold px-3 py-2 rounded-lg bg-slate-600 hover:bg-slate-500 transition-colors whitespace-nowrap"
                >
                  Demo Admin
                </button>
              </div>
            ) : null}

            <div
              className="relative"
              onMouseEnter={() => setShowAccountMenu(true)}
              onMouseLeave={() => setShowAccountMenu(false)}
            >
              <Link
                href={accountHref}
                onClick={(e) => {
                  if (!user && demo.isDemo) {
                    e.preventDefault();
                    demo.requireAuth('Sign in to access your account');
                  }
                }}
                className="flex items-center gap-2 border border-transparent hover:border-white/40 p-2 rounded-lg"
              >
                {user ? (
                  user.avatar_url ? (
                    <Image
                      src={user.avatar_url}
                      alt=""
                      width={28}
                      height={28}
                      className="rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                      style={{ backgroundColor: stringToColor(user.email || user.full_name || 'U') }}
                    >
                      {(user.full_name?.[0] || user.email?.[0] || 'U').toUpperCase()}
                    </span>
                  )
                ) : (
                  <User className="w-5 h-5 text-slate-400" />
                )}
                <div className="flex flex-col">
                  <span className="text-xs text-slate-400">
                    Hello, {user ? user.full_name?.split(' ')[0] : 'Guest'}
                  </span>
                  <span className="font-semibold text-sm">Account</span>
                </div>
              </Link>

              {showAccountMenu && (
                <div className="absolute top-full right-0 mt-1 bg-white text-slate-900 shadow-xl rounded-xl w-72 py-4 px-5 z-50 border border-slate-100">
                  {demo.isDemo && !user ? (
                    <div className="border-b border-slate-100 pb-4 mb-4 space-y-2">
                      <p className="text-xs text-slate-500 mb-2">Portfolio demo — pick a role:</p>
                      <button type="button" onClick={() => demo.enterDemoAs('customer')} className="w-full flex items-center gap-2 text-sm font-medium py-2 px-3 rounded-lg bg-teal-50 text-teal-800 hover:bg-teal-100">
                        <User className="w-4 h-4" /> Demo Customer
                      </button>
                      <button type="button" onClick={() => demo.enterDemoAs('seller')} className="w-full flex items-center gap-2 text-sm font-medium py-2 px-3 rounded-lg bg-indigo-50 text-indigo-800 hover:bg-indigo-100">
                        <Store className="w-4 h-4" /> Demo Seller
                      </button>
                      <button type="button" onClick={() => demo.enterDemoAs('admin')} className="w-full flex items-center gap-2 text-sm font-medium py-2 px-3 rounded-lg bg-slate-100 text-slate-800 hover:bg-slate-200">
                        <Shield className="w-4 h-4" /> Demo Admin
                      </button>
                    </div>
                  ) : !user ? (
                    <div className="border-b border-slate-100 pb-4 mb-4">
                      <Link href="/login" className="block w-full text-center font-medium py-2 px-4 rounded-lg text-white" style={{ backgroundColor: BRAND_COLORS.accent }}>
                        Sign in
                      </Link>
                    </div>
                  ) : (
                    <div className="border-b border-slate-100 pb-4 mb-4">
                      <Link href="/account" className="block font-semibold hover:text-teal-700">Your Account</Link>
                      {userRole === 'seller' && (
                        <Link href="/seller/dashboard" className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 mt-1 font-medium">
                          <Store className="w-3 h-3" /> Seller Dashboard
                        </Link>
                      )}
                      {userRole === 'admin' && (
                        <Link href="/admin/dashboard" className="block text-sm text-orange-600 hover:text-orange-800 mt-1 font-medium">
                          Admin Panel
                        </Link>
                      )}
                      <button onClick={handleLogout} className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 mt-2 font-medium">
                        <LogOut className="w-3 h-3" /> Sign Out
                      </button>
                    </div>
                  )}

                  <div>
                    <h3 className="font-semibold mb-2 text-sm">Your Lists</h3>
                    <Link href="/account/orders" className="block text-sm text-slate-600 hover:text-teal-700 mb-1">Your Orders</Link>
                    <Link href="/account/wishlist" className="block text-sm text-slate-600 hover:text-teal-700 mb-1">Your Wishlist</Link>
                    <Link href="/account/bookings" className="block text-sm text-slate-600 hover:text-teal-700 mb-1">Your Bookings</Link>
                  </div>
                </div>
              )}
            </div>

            {user && <NotificationBell userId={user.id} />}

            <Link href="/account/orders" className="hidden md:flex flex-col border border-transparent hover:border-white/40 p-2 rounded-lg">
              <span className="text-xs text-slate-400">Returns</span>
              <span className="font-semibold text-sm">& Orders</span>
            </Link>

            <Link href="/cart" className="flex items-center gap-1 border border-transparent hover:border-white/40 p-2 rounded-lg relative">
              <ShoppingCart className="w-7 h-7" />
              {cartItemCount > 0 && (
                <span className="absolute top-0 right-0 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center" style={{ backgroundColor: BRAND_COLORS.cta }}>
                  {cartItemCount > 99 ? '99+' : cartItemCount}
                </span>
              )}
              <span className="font-semibold hidden sm:inline">Cart</span>
            </Link>
          </div>

          {/* Mobile demo buttons */}
          {demo.isDemo && !user && (
            <div className="flex lg:hidden gap-2 pb-2 overflow-x-auto">
              <button type="button" onClick={() => demo.enterDemoAs('customer')} className="text-xs font-semibold px-3 py-1.5 rounded-full bg-teal-600 whitespace-nowrap">Demo Customer</button>
              <button type="button" onClick={() => demo.enterDemoAs('seller')} className="text-xs font-semibold px-3 py-1.5 rounded-full bg-indigo-600 whitespace-nowrap">Demo Seller</button>
              <button type="button" onClick={() => demo.enterDemoAs('admin')} className="text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-600 whitespace-nowrap">Demo Admin</button>
            </div>
          )}
        </div>
      </div>

      <div style={{ backgroundColor: BRAND_COLORS.headerSecondary }}>
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-5 py-2 text-sm overflow-x-auto">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="flex items-center gap-1 border border-transparent hover:border-white/40 px-2 py-1 rounded whitespace-nowrap md:hidden"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
              <span className="font-semibold">Menu</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="hidden md:flex items-center gap-1 border border-transparent hover:border-white/40 px-2 py-1 rounded whitespace-nowrap"
              aria-label="Open categories menu"
            >
              <Menu className="w-5 h-5" />
              <span className="font-semibold">All</span>
            </button>
            <Link href="/deals" className="border border-transparent hover:border-white/40 px-2 py-1 rounded whitespace-nowrap hover:text-teal-300">
              Today&apos;s Deals
            </Link>
            <Link href="/products" className="border border-transparent hover:border-white/40 px-2 py-1 rounded whitespace-nowrap hover:text-teal-300">
              Shop Products
            </Link>
            <Link href="/services" className="border border-transparent hover:border-white/40 px-2 py-1 rounded whitespace-nowrap hover:text-teal-300">
              Book Services
            </Link>
            <Link href="/gift-cards" className="border border-transparent hover:border-white/40 px-2 py-1 rounded whitespace-nowrap hover:text-teal-300">
              Gift Cards
            </Link>
            <Link href="/support" className="border border-transparent hover:border-white/40 px-2 py-1 rounded whitespace-nowrap hover:text-teal-300">
              Customer Service
            </Link>
            {userRole === 'seller' && (
              <Link href="/seller/dashboard" className="flex items-center gap-1 border border-transparent hover:border-white/40 px-2 py-1 rounded whitespace-nowrap text-amber-400">
                <Store className="w-4 h-4" /> Seller Hub
              </Link>
            )}
            {userRole === 'admin' && (
              <Link href="/admin/dashboard" className="border border-transparent hover:border-white/40 px-2 py-1 rounded whitespace-nowrap text-amber-400">
                Admin Panel
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
    </>
  );
}
