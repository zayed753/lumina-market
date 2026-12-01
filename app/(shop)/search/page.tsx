'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { Search, Package, Star, ChevronDown, X } from 'lucide-react';

export default function SearchResultsPage() {
  const searchParams = useSearchParams();
  const q = searchParams.get('search') || '';

  const [products, setProducts] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [minRating, setMinRating] = useState('0');
  const [loading, setLoading] = useState(true);

  async function fetchResults(page = 1) {
    setLoading(true);
    const params = new URLSearchParams({
      q,
      page: String(page),
      limit: '20',
      ...priceRange,
      minRating,
    });

    const res = await fetch(`/api/search?${params}`);
    if (res.ok) {
      const data = await res.json();
      setProducts(data.products ?? []);
      setPagination(data.pagination ?? { page: 1, totalPages: 1, total: 0 });
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchResults();
  }, [q]);

  const handleFilterChange = () => {
    fetchResults(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <Search className="w-5 h-5 text-gray-400" />
          <h1 className="text-2xl font-bold text-gray-900">Search Results</h1>
        </div>
        <p className="text-gray-500">
          {!q
            ? 'Enter a search term to find products'
            : pagination.total === 0
              ? `No results found for "${q}"`
              : `Found ${pagination.total} result${pagination.total !== 1 ? 's' : ''} for "${q}"`}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar Filters */}
        <aside className="lg:col-span-1">
          <div className="bg-white rounded-xl border border-gray-100 p-4 sticky top-20 space-y-4">
            <h3 className="font-semibold text-gray-900">Filters</h3>

            {/* Price range */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-2">Price Range</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={priceRange.min}
                  onChange={(e) => setPriceRange({ ...priceRange, min: e.target.value })}
                  placeholder="Min"
                  className="flex-1 border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <span className="text-gray-400">—</span>
                <input
                  type="number"
                  value={priceRange.max}
                  onChange={(e) => setPriceRange({ ...priceRange, max: e.target.value })}
                  placeholder="Max"
                  className="flex-1 border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Minimum rating */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-2">Minimum Rating</label>
              <select
                value={minRating}
                onChange={(e) => setMinRating(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                {['0', '1', '2', '3', '4'].map((r) => (
                  <option key={r} value={r}>
                    {r === '0' ? 'Any' : `${r}+ stars`}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleFilterChange}
              className="w-full bg-indigo-600 text-white py-2 rounded-lg text-xs font-medium hover:bg-indigo-700 transition-colors"
            >
              Apply Filters
            </button>
          </div>
        </aside>

        {/* Results */}
        <div className="lg:col-span-3">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="animate-pulse bg-gray-100 h-64 rounded-xl" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-12">
              <Package className="w-16 h-16 text-gray-200 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-400 mb-1">No products found</h3>
              <p className="text-gray-400 text-sm">Try adjusting your search or filters</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                {products.map((product: any) => (
                  <Link
                    key={product.id}
                    href={`/products/${product.slug}`}
                    className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden group"
                  >
                    <div className="aspect-square bg-gray-50 relative overflow-hidden">
                      {product.images?.[0] ? (
                        <Image
                          src={product.images[0]}
                          alt={product.name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-200"
                          unoptimized
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package className="w-10 h-10 text-gray-300" />
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <p className="font-medium text-gray-900 text-sm line-clamp-2 group-hover:text-indigo-600 transition-colors">
                        {product.name}
                      </p>
                      {product.product_categories?.name && (
                        <p className="text-xs text-gray-400 mt-0.5">{product.product_categories.name}</p>
                      )}
                      {product.average_rating > 0 && (
                        <div className="flex items-center gap-1 mt-1">
                          <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                          <span className="text-xs text-gray-500">
                            {product.average_rating.toFixed(1)} ({product.review_count})
                          </span>
                        </div>
                      )}
                      <p className="text-indigo-600 font-bold mt-2">${(product.base_price ?? 0).toFixed(2)}</p>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-center gap-2">
                  <button
                    onClick={() => fetchResults(pagination.page - 1)}
                    disabled={pagination.page <= 1}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm disabled:opacity-40 hover:bg-gray-50"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-gray-500">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    onClick={() => fetchResults(pagination.page + 1)}
                    disabled={pagination.page >= pagination.totalPages}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm disabled:opacity-40 hover:bg-gray-50"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
