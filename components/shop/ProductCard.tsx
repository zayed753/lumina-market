'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Star } from 'lucide-react';
import CompareButton from '@/components/compare/CompareButton';
import { useCurrency } from '@/components/payments/CurrencyProvider';

interface Product {
    id: string;
    name: string;
    slug: string;
    base_price: number;
    compare_at_price?: number;
    average_rating?: number;
    review_count?: number;
    product_categories?: { name: string; slug: string } | null;
    product_images?: Array<{ image_url: string; is_primary: boolean }> | null;
}

export default function ProductCard({ product, hrefOverride, buttonText }: { product: Product, hrefOverride?: string, buttonText?: string }) {
    const currency = useCurrency();
    const primaryImage = product.product_images?.find(img => img.is_primary)?.image_url
        || product.product_images?.[0]?.image_url
        || '/images/placeholder.png';

    const finalHref = hrefOverride || `/products/${product.slug}`;

    return (
        <div className="group bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden transition-shadow hover:shadow-md">
            <Link href={finalHref} className="block">
                <div className="relative aspect-square w-full bg-gray-100 overflow-hidden">
                    <Image
                        src={primaryImage}
                        alt={product.name}
                        fill
                        className="object-cover object-center group-hover:scale-105 transition-transform duration-300"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    />
                </div>
                <div className="p-4">
                    {product.product_categories && (
                        <p className="text-xs text-gray-500 mb-1 uppercase tracking-wider">
                            {product.product_categories.name}
                        </p>
                    )}
                    <h3 className="font-medium text-gray-900 mb-1 truncate">
                        {product.name}
                    </h3>
                    {(product.review_count ?? 0) > 0 && (
                        <div className="flex items-center gap-1 mb-1">
                            <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                            <span className="text-xs text-gray-500">
                                {(product.average_rating ?? 0).toFixed(1)} ({product.review_count})
                            </span>
                        </div>
                    )}
                    <div className="flex items-center space-x-2">
                        <span className="font-bold text-gray-900">{currency.formatFromBase(product.base_price)}</span>
                        {product.compare_at_price && product.compare_at_price > product.base_price && (
                            <span className="text-sm text-gray-500 line-through">
                                {currency.formatFromBase(product.compare_at_price)}
                            </span>
                        )}
                    </div>
                </div>
            </Link>
            {/* Compare button outside the Link to avoid nested interactive elements */}
            <div className="px-4 pb-3">
                <CompareButton
                    product={{
                        id: product.id,
                        name: product.name,
                        slug: product.slug,
                        base_price: product.base_price,
                        average_rating: product.average_rating,
                        review_count: product.review_count,
                        image: primaryImage,
                        category: product.product_categories?.name,
                    }}
                />
            </div>
        </div>
    );
}
