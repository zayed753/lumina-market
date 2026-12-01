'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useCallback, useState, useTransition } from 'react';
import Link from 'next/link';
import { SlidersHorizontal, RotateCcw } from 'lucide-react';

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface Props {
  categories: Category[];
  activeCategory?: string;
}

const SORT_OPTIONS = [
  { value: '',           label: 'Newest' },
  { value: 'price_asc',  label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating',     label: 'Best Rated' },
  { value: 'popular',    label: 'Most Reviewed' },
];

export default function ProductFilters({ categories, activeCategory }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const [minPrice, setMinPrice] = useState(searchParams.get('min_price') ?? '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('max_price') ?? '');

  const currentSort    = searchParams.get('sort') ?? '';
  const currentSearch  = searchParams.get('search') ?? '';
  const inStock        = searchParams.get('in_stock') === '1';

  const buildUrl = useCallback((overrides: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());
    // Reset page on filter change
    params.delete('page');
    Object.entries(overrides).forEach(([k, v]) => {
      if (v == null || v === '') params.delete(k);
      else params.set(k, v);
    });
    return `${pathname}?${params.toString()}`;
  }, [pathname, searchParams]);

  const navigate = useCallback((overrides: Record<string, string | undefined>) => {
    startTransition(() => router.push(buildUrl(overrides)));
  }, [router, buildUrl]);

  const applyPriceFilter = () => {
    navigate({ min_price: minPrice || undefined, max_price: maxPrice || undefined });
  };

  const hasActiveFilters = currentSort || minPrice || maxPrice || inStock || activeCategory;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <SlidersHorizontal className="w-4 h-4 text-gray-500" />
          <h3 className="font-semibold text-gray-900">Filters</h3>
        </div>
        {hasActiveFilters && (
          <Link
            href={currentSearch ? `${pathname}?search=${currentSearch}` : pathname}
            className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </Link>
        )}
      </div>

      {/* Search */}
      <div>
        <h4 className="text-sm font-medium text-gray-700 mb-2">Search</h4>
        <form
          className="flex"
          action={pathname}
          method="GET"
          onSubmit={(e) => {
            e.preventDefault();
            const q = (e.currentTarget.elements.namedItem('search') as HTMLInputElement).value;
            navigate({ search: q || undefined });
          }}
        >
          <input
            type="text"
            name="search"
            defaultValue={currentSearch}
            placeholder="Search products..."
            className="flex-1 border rounded-l px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-400"
          />
          <button type="submit" className="bg-indigo-600 text-white px-3 py-2 rounded-r text-sm font-medium hover:bg-indigo-700">
            Go
          </button>
        </form>
      </div>

      {/* Sort */}
      <div>
        <h4 className="text-sm font-medium text-gray-700 mb-2">Sort By</h4>
        <select
          value={currentSort}
          onChange={(e) => navigate({ sort: e.target.value || undefined })}
          className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-400"
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {/* Categories */}
      <div>
        <h4 className="text-sm font-medium text-gray-700 mb-2">Categories</h4>
        <ul className="space-y-1.5">
          <li>
            <Link
              href={buildUrl({ category: undefined })}
              className={`text-sm hover:text-indigo-600 transition-colors ${!activeCategory ? 'font-semibold text-indigo-600' : 'text-gray-600'}`}
            >
              All Categories
            </Link>
          </li>
          {categories.map((cat) => (
            <li key={cat.id}>
              <Link
                href={buildUrl({ category: cat.slug })}
                className={`text-sm hover:text-indigo-600 transition-colors ${activeCategory === cat.slug ? 'font-semibold text-indigo-600' : 'text-gray-600'}`}
              >
                {cat.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Price Range */}
      <div>
        <h4 className="text-sm font-medium text-gray-700 mb-2">Price Range</h4>
        <div className="flex gap-2 items-center">
          <input
            type="number"
            min={0}
            step={1}
            placeholder="Min"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="w-full border rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-400"
          />
          <span className="text-gray-400 text-xs">–</span>
          <input
            type="number"
            min={0}
            step={1}
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-full border rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-400"
          />
        </div>
        <button
          onClick={applyPriceFilter}
          className="mt-2 w-full text-sm border border-indigo-300 text-indigo-600 rounded py-1.5 hover:bg-indigo-50 transition-colors"
        >
          Apply
        </button>
      </div>

      {/* In Stock Toggle */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-700">In Stock Only</span>
        <button
          role="switch"
          aria-checked={inStock}
          onClick={() => navigate({ in_stock: inStock ? undefined : '1' })}
          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${inStock ? 'bg-indigo-600' : 'bg-gray-200'}`}
        >
          <span
            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${inStock ? 'translate-x-4' : 'translate-x-0.5'}`}
          />
        </button>
      </div>
    </div>
  );
}
