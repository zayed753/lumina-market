import Link from 'next/link';
import Image from 'next/image';
import { BRAND, BRAND_COLORS } from '@/lib/demo/config';

interface PromoItem {
  title: string;
  subtitle: string;
  price?: string;
  badge?: string;
  image: string;
  href: string;
}

interface DemoMarketingPageProps {
  title: string;
  description: string;
  items: PromoItem[];
  cta?: { label: string; href: string };
}

export default function DemoMarketingPage({ title, description, items, cta }: DemoMarketingPageProps) {
  return (
    <main className="min-h-screen bg-slate-50">
      <section className="text-white py-16" style={{ backgroundColor: BRAND_COLORS.header }}>
        <div className="container mx-auto px-4 max-w-5xl text-center">
          <p className="text-teal-300 text-sm font-semibold uppercase tracking-wider mb-2">{BRAND.fullName}</p>
          <h1 className="text-4xl font-bold mb-4">{title}</h1>
          <p className="text-slate-300 text-lg max-w-2xl mx-auto">{description}</p>
          {cta && (
            <Link
              href={cta.href}
              className="inline-block mt-8 px-6 py-3 rounded-lg font-semibold text-white transition-colors"
              style={{ backgroundColor: BRAND_COLORS.accent }}
            >
              {cta.label}
            </Link>
          )}
        </div>
      </section>

      <div className="container mx-auto px-4 py-12 max-w-6xl">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="group bg-white rounded-xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-md transition-shadow"
            >
              <div className="relative aspect-[16/10] bg-slate-100">
                <Image src={item.image} alt={item.title} fill className="object-cover group-hover:scale-105 transition-transform duration-300" />
                {item.badge && (
                  <span className="absolute top-3 left-3 px-2 py-1 text-xs font-bold rounded bg-amber-500 text-white">
                    {item.badge}
                  </span>
                )}
              </div>
              <div className="p-5">
                <h2 className="font-bold text-slate-900 group-hover:text-teal-700">{item.title}</h2>
                <p className="text-sm text-slate-500 mt-1">{item.subtitle}</p>
                {item.price && <p className="mt-2 font-semibold text-teal-700">{item.price}</p>}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
