import { getProducts } from '@/services/productService';
import { getCategories } from '@/services/categoryService';
import ProductCard from '@/components/shop/ProductCard';
import ProductFilters from '@/components/shop/ProductFilters';
import EmptyState from '@/components/ui/EmptyState';
import Link from 'next/link';
import { Suspense } from 'react';
import { PackageSearch } from 'lucide-react';

export const dynamic = 'force-dynamic';

type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'rating' | 'popular';

export default async function ProductsPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const sp = await searchParams;
    const page         = typeof sp.page       === 'string' ? parseInt(sp.page, 10) : 1;
    const categorySlug = typeof sp.category   === 'string' ? sp.category   : undefined;
    const search       = typeof sp.search     === 'string' ? sp.search     : undefined;
    const sort         = typeof sp.sort       === 'string' ? sp.sort as SortOption : undefined;
    const minPrice     = typeof sp.min_price  === 'string' ? parseFloat(sp.min_price) : undefined;
    const maxPrice     = typeof sp.max_price  === 'string' ? parseFloat(sp.max_price) : undefined;
    const inStock      = sp.in_stock === '1';
    const limit        = 12;

    const categories = await getCategories() as any[];
    let categoryId: string | undefined;
    const activeCategory = categories?.find((c: any) => c.slug === categorySlug);
    if (activeCategory) categoryId = activeCategory.id;

    const { products, pagination } = await getProducts(
        { category: categoryId, search, sort, minPrice, maxPrice, inStock },
        page,
        limit
    );

    const buildPageUrl = (newPage: number) => {
        const params = new URLSearchParams();
        if (categorySlug) params.set('category', categorySlug);
        if (search)       params.set('search', search);
        if (sort)         params.set('sort', sort);
        if (minPrice)     params.set('min_price', String(minPrice));
        if (maxPrice)     params.set('max_price', String(maxPrice));
        if (inStock)      params.set('in_stock', '1');
        params.set('page', newPage.toString());
        return `/products?${params.toString()}`;
    };

    const pageTitle = activeCategory?.name
        ?? (search ? `Results for "${search}"` : 'All Products');

    return (
        <div className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row gap-8">
            {/* Sidebar Filters — client component for interactivity */}
            <div className="w-full md:w-64 flex-shrink-0">
                <Suspense>
                    <ProductFilters categories={categories} activeCategory={categorySlug} />
                </Suspense>
            </div>

            {/* Main Content */}
            <div className="flex-1">
                <div className="flex items-baseline justify-between mb-4">
                    <h1 className="text-2xl font-bold text-gray-900">{pageTitle}</h1>
                    <p className="text-sm text-gray-500">
                        {pagination.total} product{pagination.total !== 1 ? 's' : ''}
                    </p>
                </div>

                {products && products.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {(products as any[]).map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                ) : (
                    <EmptyState
                        icon={PackageSearch}
                        title="No products found"
                        description="Try adjusting your filters or search terms."
                        actionLabel="Browse all products"
                        actionHref="/products"
                    />
                )}

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                    <div className="flex justify-center items-center mt-10 gap-2">
                        {page > 1 && (
                            <Link href={buildPageUrl(page - 1)} className="px-4 py-2 border rounded-lg hover:bg-gray-50 text-sm font-medium transition-colors">
                                Previous
                            </Link>
                        )}
                        <span className="px-4 py-2 text-sm text-gray-500">
                            Page {page} of {pagination.totalPages}
                        </span>
                        {page < pagination.totalPages && (
                            <Link href={buildPageUrl(page + 1)} className="px-4 py-2 border rounded-lg hover:bg-gray-50 text-sm font-medium transition-colors">
                                Next
                            </Link>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
