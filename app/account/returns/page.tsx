'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { RotateCcw, Plus } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  requested: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-blue-100 text-blue-700',
  rejected: 'bg-red-100 text-red-700',
  received: 'bg-purple-100 text-purple-700',
  refunded: 'bg-green-100 text-green-700',
  closed: 'bg-gray-100 text-gray-600',
};

export default function ReturnsPage() {
  const [returns, setReturns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/returns')
      .then((r) => r.json())
      .then((data) => { setReturns(data.returns ?? []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <RotateCcw className="w-6 h-6 text-indigo-600" />
          <h1 className="text-2xl font-bold text-gray-900">Returns & Refunds</h1>
        </div>
        <Link
          href="/account/orders"
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          <Plus className="w-4 h-4" /> Request Return
        </Link>
      </div>
      <p className="text-sm text-gray-500 mb-6">To start a return, go to your Orders and select the order you want to return.</p>

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="animate-pulse h-24 bg-gray-100 rounded-xl" />)}
        </div>
      ) : returns.length === 0 ? (
        <div className="text-center py-12">
          <RotateCcw className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400">No return requests yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {returns.map((ret: any) => (
            <div key={ret.id} className="bg-white rounded-xl border border-gray-100 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold text-gray-900">
                    Return for Order #{ret.orders?.order_number ?? '—'}
                  </p>
                  <p className="text-sm text-gray-500 mt-0.5">
                    Requested {new Date(ret.created_at).toLocaleDateString()}
                  </p>
                  <p className="text-sm text-gray-600 mt-1 line-clamp-2">{ret.reason}</p>
                  {ret.refund_amount && (
                    <p className="text-sm font-semibold text-green-600 mt-1">
                      Refund: ${ret.refund_amount.toFixed(2)}
                    </p>
                  )}
                  {ret.notes && (
                    <p className="text-xs text-gray-400 mt-1 italic">Note: {ret.notes}</p>
                  )}
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium shrink-0 ${STATUS_COLORS[ret.status] ?? 'bg-gray-100 text-gray-600'}`}>
                  {ret.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
