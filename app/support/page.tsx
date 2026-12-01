import SupportDemoTip from '@/components/demo/SupportDemoTip';
import Link from 'next/link';
import { MessageCircle, Package, RotateCcw, Phone } from 'lucide-react';
import { BRAND, BRAND_COLORS } from '@/lib/demo/config';

const TOPICS = [
  { icon: Package, title: 'Track an order', desc: 'Look up status with your order number', href: '/account/orders' },
  { icon: RotateCcw, title: 'Returns & refunds', desc: 'Start a return from your order history', href: '/account/returns' },
  { icon: MessageCircle, title: 'Contact support', desc: 'Open a ticket — we respond within 24h', href: '/account/support' },
  { icon: Phone, title: 'Book a service', desc: 'Questions about appointments', href: '/services' },
];

export default function SupportPage() {
  return (
    <main className="min-h-screen bg-slate-50">
      <section className="text-white py-14" style={{ backgroundColor: BRAND_COLORS.header }}>
        <div className="container mx-auto px-4 max-w-3xl text-center">
          <h1 className="text-3xl font-bold mb-3">Customer Service</h1>
          <p className="text-slate-300">
            How can we help? This is a demo — all flows work client-side on {BRAND.fullName}.
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="grid sm:grid-cols-2 gap-4">
          {TOPICS.map(({ icon: Icon, title, desc, href }) => (
            <Link
              key={title}
              href={href}
              className="flex gap-4 p-6 bg-white rounded-xl border border-slate-100 shadow-sm hover:border-teal-200 hover:shadow-md transition-all"
            >
              <div className="w-12 h-12 rounded-lg bg-teal-50 flex items-center justify-center flex-shrink-0">
                <Icon className="w-6 h-6 text-teal-600" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900">{title}</h2>
                <p className="text-sm text-slate-500 mt-1">{desc}</p>
              </div>
            </Link>
          ))}
        </div>

        <SupportDemoTip />
      </div>
    </main>
  );
}
