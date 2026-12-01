'use client';

import { useEffect, useState } from 'react';
import { useCompare, CompareProduct } from '@/lib/hooks/useCompare';
import Link from 'next/link';
import Image from 'next/image';
import { Star, X, BarChart2, Package, ShoppingCart } from 'lucide-react';

interface ProductDetail extends CompareProduct {
  description?: string;
  short_description?: string;
  category?: string;
  average_rating?: number;
  review_count?: number;
  stock?: number;
  weight?: number;
}

// Rows to compare
const COMPARE_ROWS = [
  { key: 'base_price',     label: 'Price',          format: (v: any) => v != null ? `$${Number(v).toFixed(2)}` : '—' },
  { key: 'average_rating', label: 'Rating',         format: (v: any) => v != null && v > 0 ? `${Number(v).toFixed(1)} / 5` : '—' },
  { key: 'review_count',   label: 'Reviews',        format: (v: any) => v != null ? String(v) : '—' },
  { key: 'category',       label: 'Category',       format: (v: any) => v ?? '—' },
];

function RatingStars({ rating }: { rating?: number }) {
  if (!rating) return <span className="text-gray-300 text-xs">No ratings</span>;
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`w-3.5 h-3.5 ${i <= Math.round(rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200 fill-gray-200'}`}
        />
      ))}
      <span className="text-xs text-gray-500 ml-1">{rating.toFixed(1)}</span>
    </div>
  );
}

export default function ComparePage() {
  const { items, remove, clear } = useCompare();
  const [details, setDetails] = useState<Record<string, ProductDetail>>({});

  // Fetch full product details for richer comparison
  useEffect(() => {
    items.forEach(async (p) => {
      if (details[p.id]) return;
      try {
        const res = await fetch(`/api/products/${p.slug}`);
        if (res.ok) {
          const data = await res.json();
          setDetails((prev) => ({ ...prev, [p.id]: { ...p, ...data.product } }));
        } else {
          setDetails((prev) => ({ ...prev, [p.id]: p }));
        }
      } catch {
        setDetails((prev) => ({ ...prev, [p.id]: p }));
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.map((i) => i.id).join(',')]);

  const getDetail = (id: string): ProductDetail => details[id] ?? items.find((p) => p.id === id) ?? {} as any;

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <BarChart2 className="w-16 h-16 text-gray-200 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-gray-700 mb-2">Nothing to compare</h1>
        <p className="text-gray-400 mb-6">Add products to your compare list from the product listings.</p>
        <Link href="/products" className="inline-block bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition-colors">
          Browse Products
        </Link>
      </div>
    );
  }

  if (items.length < 2) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <BarChart2 className="w-16 h-16 text-indigo-200 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-gray-700 mb-2">Add one more product</h1>
        <p className="text-gray-400 mb-6">You need at least 2 products to compare.</p>
        <Link href="/products" className="inline-block bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition-colors">
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 pb-24">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <BarChart2 className="w-6 h-6 text-indigo-500" />
          <h1 className="text-2xl font-bold text-gray-900">Compare Products</h1>
          <span className="text-sm text-gray-400">({items.length} products)</span>
        </div>
        <button
          onClick={clear}
          className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
        >
          Clear all
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-gray-100 shadow-sm">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-left text-sm font-medium text-gray-500 p-4 w-32 bg-gray-50">Product</th>
              {items.map((p) => {
                const d = getDetail(p.id);
                return (
                  <th key={p.id} className="p-4 bg-white align-top">
                    <div className="flex flex-col items-center gap-2">
                      <div className="relative w-24 h-24 rounded-xl overflow-hidden bg-gray-50 border border-gray-100">
                        {d.image ? (
                          <Image src={d.image} alt={d.name} fill className="object-cover" unoptimized />
                        ) : (
                          <Package className="w-8 h-8 text-gray-300 m-auto" />
                        )}
                      </div>
                      <Link
                        href={`/products/${p.slug}`}
                        className="text-sm font-semibold text-gray-900 hover:text-indigo-600 text-center line-clamp-2 transition-colors"
                      >
                        {p.name}
                      </Link>
                      <button
                        onClick={() => remove(p.id)}
                        className="flex items-center gap-1 text-xs text-gray-300 hover:text-red-400 transition-colors"
                      >
                        <X className="w-3 h-3" /> Remove
                      </button>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {COMPARE_ROWS.map(({ key, label, format }) => (
              <tr key={key} className="border-b border-gray-50 last:border-0">
                <td className="p-4 text-sm font-medium text-gray-500 bg-gray-50 align-middle">{label}</td>
                {items.map((p) => {
                  const d = getDetail(p.id);
                  const val = (d as any)[key];
                  const isRating = key === 'average_rating';
                  return (
                    <td key={p.id} className="p-4 text-sm text-gray-900 text-center align-middle">
                      {isRating ? (
                        <div className="flex justify-center">
                          <RatingStars rating={val} />
                        </div>
                      ) : (
                        format(val)
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}

            {/* CTA row */}
            <tr>
              <td className="p-4 bg-gray-50" />
              {items.map((p) => (
                <td key={p.id} className="p-4 text-center">
                  <Link
                    href={`/products/${p.slug}`}
                    className="inline-flex items-center gap-1.5 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    View Product
                  </Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
