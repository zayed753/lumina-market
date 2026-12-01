import Link from 'next/link';
import { BRAND, BRAND_COLORS } from '@/lib/demo/config';

export interface CompanyPageProps {
  title: string;
  lede: string;
  sections: Array<{ heading: string; body: string }>;
}

export default function CompanyPage({ title, lede, sections }: CompanyPageProps) {
  return (
    <main className="min-h-screen bg-slate-50">
      <section className="text-white py-14" style={{ backgroundColor: BRAND_COLORS.header }}>
        <div className="container mx-auto px-4 max-w-3xl">
          <p className="text-teal-300 text-sm font-semibold uppercase tracking-wider mb-2">{BRAND.fullName}</p>
          <h1 className="text-3xl md:text-4xl font-bold mb-3">{title}</h1>
          <p className="text-slate-300 text-lg">{lede}</p>
        </div>
      </section>
      <div className="container mx-auto px-4 py-12 max-w-3xl space-y-8">
        {sections.map((section) => (
          <section key={section.heading} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h2 className="text-xl font-semibold text-slate-900 mb-3">{section.heading}</h2>
            <p className="text-slate-600 leading-relaxed whitespace-pre-line">{section.body}</p>
          </section>
        ))}
        <p className="text-sm text-slate-500">
          This is a portfolio demo. No real payments, applications, or personal data are collected.{' '}
          <Link href="/support" className="text-teal-700 hover:underline">Visit the Help Center</Link>
          {' · '}
          <Link href="/privacy" className="text-teal-700 hover:underline">Privacy</Link>
          {' · '}
          <Link href="/terms" className="text-teal-700 hover:underline">Terms</Link>
        </p>
      </div>
    </main>
  );
}
