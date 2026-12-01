'use client';

import { useEffect, useState } from 'react';
import { Star, ThumbsUp, User, CheckCircle, ChevronDown } from 'lucide-react';
import WriteReview from './WriteReview';
import { useDemo } from '@/components/demo/DemoProvider';

interface ReviewSectionProps {
  productId: string;
  averageRating: number;
  reviewCount: number;
  userId?: string | null;
}

interface Review {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  verified_purchase: boolean;
  seller_response: string | null;
  seller_response_at: string | null;
  helpful_count: number;
  created_at: string;
  profiles: { full_name: string | null; avatar_url: string | null } | null;
}

const SORT_OPTIONS = [
  { value: 'newest', label: 'Most Recent' },
  { value: 'highest', label: 'Highest Rated' },
  { value: 'lowest', label: 'Lowest Rated' },
  { value: 'helpful', label: 'Most Helpful' },
];

function StarRow({ count, max = 5 }: { count: number; max?: number }) {
  return (
    <div className="flex">
      {Array.from({ length: max }).map((_, i) => (
        <Star
          key={i}
          className={`w-4 h-4 ${i < count ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200'}`}
        />
      ))}
    </div>
  );
}

export default function ReviewSection({ productId, averageRating, reviewCount, userId: serverUserId }: ReviewSectionProps) {
  const demo = useDemo();
  const userId = demo.isDemo ? demo.user?.id : serverUserId;
  const [reviews, setReviews] = useState<Review[]>([]);
  const [distribution, setDistribution] = useState<{ rating: number; count: number }[]>([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [showWriteReview, setShowWriteReview] = useState(false);

  async function fetchReviews(page = 1, sortBy = sort) {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/reviews?product_id=${productId}&page=${page}&sort=${sortBy}&limit=5`
      );
      if (res.ok) {
        const data = await res.json();
        setReviews(data.reviews ?? []);
        setDistribution(data.distribution ?? []);
        setPagination(data.pagination ?? { page: 1, totalPages: 1, total: 0 });
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchReviews(); }, [productId]);

  const handleSortChange = (s: string) => {
    setSort(s);
    fetchReviews(1, s);
  };

  const totalDist = distribution.reduce((s, d) => s + d.count, 0);

  return (
    <section className="mt-12">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Customer Reviews</h2>

      {/* Summary */}
      <div className="bg-gray-50 rounded-2xl p-6 mb-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="flex flex-col items-center justify-center">
          <p className="text-6xl font-bold text-gray-900">{(averageRating || 0).toFixed(1)}</p>
          <StarRow count={Math.round(averageRating)} />
          <p className="text-sm text-gray-500 mt-1">{reviewCount} review{reviewCount !== 1 ? 's' : ''}</p>
          {userId && (
            <button
              onClick={() => {
                if (demo.isDemo && !demo.user) {
                  demo.requireAuth('Sign in to write a review');
                  return;
                }
                setShowWriteReview(true);
              }}
              className="mt-4 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
            >
              Write a Review
            </button>
          )}
        </div>

        <div className="space-y-2">
          {distribution.map(({ rating, count }) => (
            <div key={rating} className="flex items-center gap-2">
              <span className="text-xs text-gray-500 w-3">{rating}</span>
              <Star className="w-3 h-3 text-yellow-400 fill-yellow-400 shrink-0" />
              <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-yellow-400 rounded-full"
                  style={{ width: totalDist > 0 ? `${(count / totalDist) * 100}%` : '0%' }}
                />
              </div>
              <span className="text-xs text-gray-500 w-4 text-right">{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Write Review Modal */}
      {showWriteReview && (
        <WriteReview
          productId={productId}
          onClose={() => setShowWriteReview(false)}
          onSubmitted={() => {
            setShowWriteReview(false);
            fetchReviews(1);
          }}
        />
      )}

      {/* Sort controls */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-gray-500">{pagination.total} review{pagination.total !== 1 ? 's' : ''}</p>
        <div className="relative">
          <select
            value={sort}
            onChange={(e) => handleSortChange(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 pr-8 appearance-none bg-white"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" />
        </div>
      </div>

      {/* Reviews list */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse bg-gray-100 h-24 rounded-xl" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-8 text-gray-400">
          <Star className="w-10 h-10 mx-auto mb-2 text-gray-300" />
          <p>No reviews yet. Be the first to review this product!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {reviews.map((review) => (
            <div key={review.id} className="border-b border-gray-100 pb-6 last:border-0">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
                  {review.profiles?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={review.profiles.avatar_url} alt="" className="w-9 h-9 rounded-full object-cover" />
                  ) : (
                    <User className="w-5 h-5 text-indigo-400" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-gray-900 text-sm">
                      {review.profiles?.full_name ?? 'Anonymous'}
                    </p>
                    {review.verified_purchase && (
                      <span className="flex items-center gap-1 text-xs text-green-600">
                        <CheckCircle className="w-3 h-3" /> Verified Purchase
                      </span>
                    )}
                    <span className="text-xs text-gray-400">
                      {new Date(review.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <StarRow count={review.rating} />
                  {review.title && (
                    <p className="font-semibold text-gray-900 mt-1">{review.title}</p>
                  )}
                  {review.body && (
                    <p className="text-gray-600 text-sm mt-1">{review.body}</p>
                  )}
                  {review.helpful_count > 0 && (
                    <div className="flex items-center gap-1 mt-2">
                      <ThumbsUp className="w-3 h-3 text-gray-400" />
                      <span className="text-xs text-gray-400">{review.helpful_count} found this helpful</span>
                    </div>
                  )}

                  {/* Seller response */}
                  {review.seller_response && (
                    <div className="mt-3 bg-indigo-50 border-l-4 border-indigo-400 p-3 rounded-r-lg">
                      <p className="text-xs font-semibold text-indigo-700 mb-1">Seller Response</p>
                      <p className="text-sm text-indigo-900">{review.seller_response}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            onClick={() => fetchReviews(pagination.page - 1)}
            disabled={pagination.page <= 1}
            className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-40 hover:bg-gray-50"
          >
            Previous
          </button>
          <span className="text-sm text-gray-500">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            onClick={() => fetchReviews(pagination.page + 1)}
            disabled={pagination.page >= pagination.totalPages}
            className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-40 hover:bg-gray-50"
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
