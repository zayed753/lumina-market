'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Clock } from 'lucide-react';

interface Product {
    id: string;
    name: string;
    slug: string;
    price: number;
    compare_at_price: number | null;
    images: string[] | null;
}

// Track a viewed product (call from server-side via product page or client hook)
export function trackView(productId: string) {
    if (typeof window === 'undefined') return;

    try {
        const key = 'rv_products';
        const current: string[] = JSON.parse(sessionStorage.getItem(key) ?? '[]');
        const updated = [productId, ...current.filter(id => id !== productId)].slice(0, 20);
        sessionStorage.setItem(key, JSON.stringify(updated));
    } catch { }

    // Persist to server for logged-in users (fire-and-forget)
    fetch('/api/recently-viewed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: productId }),
    }).catch(() => { });
}

export default function RecentlyViewedSection({ excludeId }: { excludeId?: string }) {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        // Try server first (logged-in users)
        try {
            const res = await fetch('/api/recently-viewed?limit=8');
            if (res.ok) {
                const d = await res.json();
                const items: Product[] = (d.products ?? [])
                    .map((p: any) => ({
                        id: p.id,
                        name: p.name,
                        slug: p.slug,
                        price: p.price ?? p.base_price ?? 0,
                        compare_at_price: p.compare_at_price ?? null,
                        images: p.images ?? p.product_images?.map((i: any) => i.image_url) ?? null,
                    }))
                    .filter((p: Product) => p?.id && p.id !== excludeId);
                if (items.length > 0) {
                    setProducts(items);
                    setLoading(false);
                    return;
                }
            }
        } catch { }

        // Fallback: localStorage IDs — no detailed product data without extra fetches
        // Show empty if no server data
        setLoading(false);
    }, [excludeId]);

    useEffect(() => { load(); }, [load]);

    if (loading || products.length === 0) return null;

    return (
        <section className="mt-12">
            <div className="flex items-center gap-2 mb-4">
                <Clock className="w-5 h-5 text-gray-400" />
                <h2 className="text-lg font-semibold text-gray-900">Recently Viewed</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {products.map(p => (
                    <Link
                        key={p.id}
                        href={`/products/${p.slug}`}
                        className="group rounded-xl border border-gray-200 bg-white overflow-hidden hover:shadow-md transition"
                    >
                        {p.images?.[0] ? (
                            <img
                                src={p.images[0]}
                                alt={p.name}
                                className="w-full aspect-square object-cover group-hover:scale-105 transition-transform"
                            />
                        ) : (
                            <div className="w-full aspect-square bg-gray-100" />
                        )}
                        <div className="p-3">
                            <p className="text-sm font-medium text-gray-800 line-clamp-2">{p.name}</p>
                            <div className="flex items-center gap-2 mt-1">
                                <span className="text-sm font-semibold text-indigo-600">${p.price.toFixed(2)}</span>
                                {p.compare_at_price && p.compare_at_price > p.price && (
                                    <span className="text-xs text-gray-400 line-through">${p.compare_at_price.toFixed(2)}</span>
                                )}
                            </div>
                        </div>
                    </Link>
                ))}
            </div>
        </section>
    );
}
