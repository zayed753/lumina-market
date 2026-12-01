'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Heart, ShoppingCart, Trash2, Star, Package } from 'lucide-react';

export default function WishlistPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchWishlist() {
    const res = await fetch('/api/wishlist');
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
    }
    setLoading(false);
  }

  useEffect(() => { fetchWishlist(); }, []);

  const removeItem = async (productId: string) => {
    await fetch(`/api/wishlist?product_id=${productId}`, { method: 'DELETE' });
    setItems((prev) => prev.filter((i) => i.product_id !== productId));
  };

  const addToCart = async (productId: string) => {
    await fetch('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product_id: productId, quantity: 1 }),
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center gap-2 mb-6">
        <Heart className="w-6 h-6 text-red-500" />
        <h1 className="text-2xl font-bold text-gray-900">My Wishlist</h1>
        {items.length > 0 && (
          <span className="text-sm text-gray-500">({items.length} item{items.length !== 1 ? 's' : ''})</span>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="animate-pulse bg-gray-100 h-64 rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-16">
          <Heart className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-400 mb-2">Your wishlist is empty</h2>
          <p className="text-gray-400 mb-6">Save items you love to your wishlist</p>
          <Link
            href="/products"
            className="inline-block bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition-colors"
          >
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item: any) => {
            const product = item.products;
            if (!product) return null;
            return (
              <div key={item.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden group">
                <Link href={`/products/${product.slug}`} className="block relative aspect-square bg-gray-50">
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
                </Link>

                <div className="p-4">
                  <Link
                    href={`/products/${product.slug}`}
                    className="font-medium text-gray-900 text-sm line-clamp-2 hover:text-indigo-600 transition-colors"
                  >
                    {product.name}
                  </Link>

                  {product.product_categories?.name && (
                    <p className="text-xs text-gray-400 mt-0.5">{product.product_categories.name}</p>
                  )}

                  {product.review_count > 0 && (
                    <div className="flex items-center gap-1 mt-1">
                      <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                      <span className="text-xs text-gray-500">
                        {(product.average_rating || 0).toFixed(1)} ({product.review_count})
                      </span>
                    </div>
                  )}

                  <p className="text-indigo-600 font-bold mt-2">${(product.base_price ?? 0).toFixed(2)}</p>

                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => addToCart(product.id)}
                      className="flex-1 flex items-center justify-center gap-1 bg-indigo-600 text-white py-1.5 rounded-lg text-xs font-medium hover:bg-indigo-700 transition-colors"
                    >
                      <ShoppingCart className="w-3 h-3" /> Add to Cart
                    </button>
                    <button
                      onClick={() => removeItem(product.id)}
                      className="p-1.5 border border-gray-200 rounded-lg text-gray-400 hover:text-red-500 hover:border-red-200 transition-colors"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
