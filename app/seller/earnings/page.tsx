'use client';

import { useEffect, useState } from 'react';
import { DollarSign, TrendingUp, CreditCard, Clock } from 'lucide-react';

const PAYOUT_STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  processing: 'bg-blue-100 text-blue-700',
  paid: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
};

export default function SellerEarningsPage() {
  const [summary, setSummary] = useState<any>(null);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  async function fetchData(page = 1) {
    setLoading(true);
    try {
      const [sumRes, payRes] = await Promise.all([
        fetch('/api/seller/earnings'),
        fetch(`/api/seller/payouts?page=${page}`),
      ]);
      if (sumRes.ok) setSummary(await sumRes.json());
      if (payRes.ok) {
        const data = await payRes.json();
        setPayouts(data.payouts ?? []);
        setPagination(data.pagination ?? { page: 1, totalPages: 1, total: 0 });
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchData(); }, []);

  const statCards = [
    { label: 'Pending Balance', value: `$${(summary?.pendingBalance ?? 0).toFixed(2)}`, icon: Clock, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Total Paid Out', value: `$${(summary?.totalPayouts ?? 0).toFixed(2)}`, icon: CreditCard, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Total Sales', value: `$${(summary?.totalSales ?? 0).toFixed(2)}`, icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Platform Commission', value: `${summary?.commissionRate ?? 10}%`, icon: DollarSign, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Earnings & Payouts</h1>
        <p className="text-gray-500 text-sm mt-1">Track your revenue and payout history</p>
      </div>

      {loading ? (
        <div className="animate-pulse space-y-4">
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-gray-200 rounded-lg" />)}
          </div>
        </div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {statCards.map(({ label, value, icon: Icon, color, bg }) => (
              <div key={label} className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm text-gray-500">{label}</p>
                  <div className={`p-2 rounded-lg ${bg}`}>
                    <Icon className={`w-5 h-5 ${color}`} />
                  </div>
                </div>
                <p className={`text-3xl font-bold ${color}`}>{value}</p>
              </div>
            ))}
          </div>

          {/* Info banner */}
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 mb-8 text-sm text-indigo-800">
            <strong>Payout schedule:</strong> Payouts are processed according to your chosen schedule. Contact support to request an early payout or to change your schedule.
          </div>

          {/* Payout history */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="p-6 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">Payout History</h2>
            </div>
            {payouts.length === 0 ? (
              <div className="p-8 text-center text-gray-400">No payouts yet.</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="text-left px-6 py-3 text-gray-500 font-medium">Period</th>
                    <th className="text-right px-6 py-3 text-gray-500 font-medium">Amount</th>
                    <th className="text-center px-6 py-3 text-gray-500 font-medium">Method</th>
                    <th className="text-center px-6 py-3 text-gray-500 font-medium">Status</th>
                    <th className="text-right px-6 py-3 text-gray-500 font-medium">Paid At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {payouts.map((payout: any) => (
                    <tr key={payout.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-gray-600">
                        {payout.period_start && payout.period_end
                          ? `${new Date(payout.period_start).toLocaleDateString()} – ${new Date(payout.period_end).toLocaleDateString()}`
                          : new Date(payout.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right font-semibold text-gray-900">
                        ${payout.amount.toFixed(2)} {payout.currency}
                      </td>
                      <td className="px-6 py-4 text-center text-gray-500 capitalize">
                        {payout.payout_method.replace('_', ' ')}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${PAYOUT_STATUS_COLORS[payout.status] ?? 'bg-gray-100 text-gray-600'}`}>
                          {payout.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right text-gray-500">
                        {payout.paid_at ? new Date(payout.paid_at).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <button onClick={() => fetchData(pagination.page - 1)} disabled={pagination.page <= 1} className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-40 hover:bg-gray-50">Previous</button>
              <span className="text-sm text-gray-500">Page {pagination.page} of {pagination.totalPages}</span>
              <button onClick={() => fetchData(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages} className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-40 hover:bg-gray-50">Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
