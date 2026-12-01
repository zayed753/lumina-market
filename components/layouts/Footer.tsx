'use client';

import Link from 'next/link';
import { BRAND } from '@/lib/demo/config';

const COLUMNS = [
  {
    title: 'Get to know us',
    links: [
      { href: '/about', label: 'About Lumina Market' },
      { href: '/careers', label: 'Careers' },
      { href: '/blog', label: 'Blog' },
      { href: '/investors', label: 'Investor relations' },
    ],
  },
  {
    title: 'Sell with us',
    links: [
      { href: '/seller/onboarding', label: 'Sell on Lumina Market' },
      { href: '/seller/dashboard', label: 'Seller dashboard' },
      { href: '/affiliate', label: 'Affiliate program' },
      { href: '/advertise', label: 'Advertise with us' },
    ],
  },
  {
    title: 'Payments & gifts',
    links: [
      { href: '/gift-cards', label: 'Gift cards' },
      { href: '/reload', label: 'Reload your balance' },
      { href: '/currency', label: 'Currency converter' },
      { href: '/rewards', label: 'Lumina Rewards' },
    ],
  },
  {
    title: 'Let us help you',
    links: [
      { href: '/support', label: 'Help Center' },
      { href: '/account', label: 'Your account' },
      { href: '/account/orders', label: 'Your orders' },
      { href: '/account/bookings', label: 'Your bookings' },
      { href: '/shipping', label: 'Shipping rates & policies' },
      { href: '/returns', label: 'Returns & replacements' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="bg-[#232f3e] text-white">
      <div
        className="bg-[#37475a] hover:bg-[#485769] py-4 text-center cursor-pointer transition-colors"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <span className="text-sm">Back to top</span>
      </div>

      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="font-bold text-base mb-4">{col.title}</h3>
              <ul className="space-y-2 text-sm">
                {col.links.map((link) => (
                  <li key={link.href + link.label}>
                    <Link href={link.href} className="text-gray-300 hover:underline">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-gray-600">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row items-center justify-center gap-6">
            <Link href="/" className="text-white flex items-baseline gap-1">
              <span className="text-2xl font-bold tracking-tight">{BRAND.name}</span>
              <span className="text-sm font-medium text-teal-300">{BRAND.suffix}</span>
            </Link>
            <div className="flex items-center gap-2 border border-gray-500 px-4 py-2 rounded">
              <span className="text-sm">English</span>
            </div>
            <div className="flex items-center gap-2 border border-gray-500 px-4 py-2 rounded">
              <span className="text-sm">$ USD — U.S. Dollar</span>
            </div>
            <div className="flex items-center gap-2 border border-gray-500 px-4 py-2 rounded">
              <span className="text-sm">United States</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-[#131921] py-6">
        <div className="container mx-auto px-4">
          <div className="text-xs text-gray-400 text-center space-y-2">
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/terms" className="hover:underline">Terms of Use</Link>
              <Link href="/privacy" className="hover:underline">Privacy Notice</Link>
              <Link href="/interest-ads" className="hover:underline">Interest-Based Ads</Link>
              <Link href="/help" className="hover:underline">Help</Link>
            </div>
            <p>&copy; 2026 {BRAND.fullName} — Portfolio Demo. No real payments are processed.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
