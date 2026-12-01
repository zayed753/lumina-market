import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { getSellerBySlug, getSellerPublicProducts } from '@/lib/utils/seller';
import { Star, Globe, Package } from 'lucide-react';

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const seller = await getSellerBySlug(slug);
  if (!seller) return { title: 'Seller Not Found' };
  return {
    title: `${seller.business_name} — Store`,
    description: seller.bio ?? `Shop from ${seller.business_name}`,
  };
}

export default async function SellerStorefrontPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { page: pageStr } = await searchParams;
  const page = parseInt(pageStr ?? '1');

  const seller = await getSellerBySlug(slug);
  if (!seller) notFound();

  const { products, pagination } = await getSellerPublicProducts(seller.id, { page });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Banner */}
      <div className="relative h-48 bg-gradient-to-r from-indigo-600 to-purple-600 overflow-hidden">
        {seller.banner_url && (
          <Image
            src={seller.banner_url}
            alt="Store banner"
            fill
            className="object-cover opacity-60"
            unoptimized
          />
        )}
      </div>

      {/* Store header */}
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-end gap-4 -mt-12 mb-6">
          <div className="w-24 h-24 rounded-2xl border-4 border-white bg-white shadow-lg overflow-hidden shrink-0">
            {seller.logo_url ? (
              <Image
                src={seller.logo_url}
                alt={seller.business_name}
                width={96}
                height={96}
                className="object-cover w-full h-full"
                unoptimized
              />
            ) : (
              <div className="w-full h-full bg-indigo-100 flex items-center justify-center">
                <Package className="w-10 h-10 text-indigo-400" />
              </div>
            )}
          </div>

          <div className="pb-2 flex-1">
            <h1 className="text-2xl font-bold text-gray-900">{seller.business_name}</h1>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              {seller.rating > 0 && (
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                  <span className="text-sm font-medium text-gray-700">{seller.rating.toFixed(1)}</span>
                  <span className="text-sm text-gray-400">({seller.review_count} reviews)</span>
                </div>
              )}
              {seller.website_url && (
                <a
                  href={seller.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-sm text-indigo-600 hover:underline"
                >
                  <Globe className="w-3 h-3" /> Website
                </a>
              )}
            </div>
          </div>
        </div>

        {seller.bio && (
          <p className="text-gray-600 mb-8 max-w-2xl">{seller.bio}</p>
        )}

        {/* Products */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            Products ({pagination.total})
          </h2>

          {products.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Package className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No products listed yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((product: any) => (
                <Link
                  key={product.id}
                  href={`/products/${product.slug}`}
                  className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden group"
                >
                  <div className="aspect-square bg-gray-100 relative overflow-hidden">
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
                    <p className="font-medium text-gray-900 text-sm line-clamp-2">{product.name}</p>
                    {product.product_categories?.name && (
                      <p className="text-xs text-gray-400 mt-0.5">{product.product_categories.name}</p>
                    )}
                    <p className="text-indigo-600 font-bold mt-2">${(product.base_price ?? 0).toFixed(2)}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              {page > 1 && (
                <Link
                  href={`/sellers/${slug}?page=${page - 1}`}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"
                >
                  Previous
                </Link>
              )}
              <span className="text-sm text-gray-500">
                Page {page} of {pagination.totalPages}
              </span>
              {page < pagination.totalPages && (
                <Link
                  href={`/sellers/${slug}?page=${page + 1}`}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"
                >
                  Next
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
