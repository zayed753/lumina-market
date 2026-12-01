'use client';

import Link from 'next/link';
import { X, User, Store, Shield, ShoppingBag, Calendar, Gift, Headphones } from 'lucide-react';
import { BRAND_COLORS } from '@/lib/demo/config';

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface MobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  isDemo: boolean;
  user: { full_name?: string } | null;
  userRole: string | null;
  onDemoCustomer: () => void;
  onDemoSeller: () => void;
  onDemoAdmin: () => void;
}

const LINKS = [
  { href: '/products', label: 'Shop Products', icon: ShoppingBag },
  { href: '/services', label: 'Book Services', icon: Calendar },
  { href: '/deals', label: "Today's Deals", icon: Gift },
  { href: '/support', label: 'Customer Service', icon: Headphones },
];

export default function MobileNavDrawer({
  open,
  onClose,
  categories,
  isDemo,
  user,
  userRole,
  onDemoCustomer,
  onDemoSeller,
  onDemoAdmin,
}: MobileNavDrawerProps) {
  if (!open) return null;

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 bg-black/50 z-[60] md:hidden"
        onClick={onClose}
        aria-label="Close menu"
      />
      <aside
        className="fixed inset-y-0 left-0 w-[min(100vw-3rem,320px)] bg-white z-[70] shadow-2xl flex flex-col md:hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
      >
        <div
          className="flex items-center justify-between px-4 py-4 text-white"
          style={{ backgroundColor: BRAND_COLORS.header }}
        >
          <span className="font-bold text-lg">Browse</span>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isDemo && !user && (
            <div className="p-4 border-b border-slate-100 space-y-2 bg-teal-50/50">
              <p className="text-xs font-semibold text-teal-800 uppercase tracking-wide">Portfolio demo</p>
              <button
                type="button"
                onClick={() => { onDemoCustomer(); onClose(); }}
                className="w-full flex items-center gap-2 text-sm font-medium py-2.5 px-3 rounded-lg bg-teal-600 text-white"
              >
                <User className="w-4 h-4" /> Demo Customer
              </button>
              <button
                type="button"
                onClick={() => { onDemoSeller(); onClose(); }}
                className="w-full flex items-center gap-2 text-sm font-medium py-2.5 px-3 rounded-lg bg-indigo-600 text-white"
              >
                <Store className="w-4 h-4" /> Demo Seller
              </button>
              <button
                type="button"
                onClick={() => { onDemoAdmin(); onClose(); }}
                className="w-full flex items-center gap-2 text-sm font-medium py-2.5 px-3 rounded-lg bg-slate-700 text-white"
              >
                <Shield className="w-4 h-4" /> Demo Admin
              </button>
            </div>
          )}

          <nav className="p-4 space-y-1">
            {LINKS.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                className="flex items-center gap-3 px-3 py-3 rounded-lg text-slate-700 hover:bg-slate-100 font-medium text-sm"
              >
                <Icon className="w-5 h-5 text-teal-600" />
                {label}
              </Link>
            ))}
            {userRole === 'seller' && (
              <Link href="/seller/dashboard" onClick={onClose} className="flex items-center gap-3 px-3 py-3 rounded-lg text-indigo-700 hover:bg-indigo-50 font-medium text-sm">
                <Store className="w-5 h-5" /> Seller Hub
              </Link>
            )}
            {userRole === 'admin' && (
              <Link href="/admin/dashboard" onClick={onClose} className="flex items-center gap-3 px-3 py-3 rounded-lg text-slate-800 hover:bg-slate-100 font-medium text-sm">
                <Shield className="w-5 h-5" /> Admin Panel
              </Link>
            )}
          </nav>

          {categories.length > 0 && (
            <div className="px-4 pb-6">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-3">Categories</p>
              <div className="space-y-0.5">
                {categories.slice(0, 12).map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/products?category=${cat.slug}`}
                    onClick={onClose}
                    className="block px-3 py-2.5 rounded-lg text-sm text-slate-600 hover:bg-slate-100 hover:text-teal-700"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
