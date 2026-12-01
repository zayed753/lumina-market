'use client';

import { useEffect, useState } from 'react';
import { BarChart2, TrendingUp, Package, Star, DollarSign, CreditCard } from 'lucide-react';

type Period = '7d' | '30d' | '90d' | '1y';

function SparkBar({
  data,
  valueKey,
  color = '#6366f1',
}: {
  data: Array<Record<string, any>>;
  valueKey: string;
  color?: string;
}) {
  if (!data || data.length === 0)
    return <p className="text-gray-400 text-xs text-center py-4">No data for this period</p>;
  const max = Math.max(...data.map((d) => d[valueKey] ?? 0), 1);
  return (
    <div className="flex items-end gap-0.5 h-16 w-full">
      {data.map((d, i) => {
        const h = Math.max(2, Math.round(((d[valueKey] ?? 0) / max) * 64));
        return (
          <div
            key={i}
            className="flex-1 rounded-t transition-all"
            style={{ height: h, backgroundColor: color, opacity: 0.8 }}
            title={`${d.date}: ${d[valueKey]}`}
          />
        );
      })}
    </div>
  );
}

const PERIOD_LABELS: Record<Period, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  '1y': 'Last year',
};

export default function SellerAnalyticsPage() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>('30d');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/seller/analytics?period=${period}`);
        if (res.ok) setAnalytics(await res.json());
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [period]);

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-gray-500 text-sm mt-1">Your store performance</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {(['7d', '30d', '90d', '1y'] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${period === p ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                }`}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="animate-pulse space-y-4">
          <div className="grid grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => <div key={i} className="h-32 bg-gray-200 rounded-lg" />)}
          </div>
          <div className="h-48 bg-gray-200 rounded-lg" />
        </div>
      ) : !analytics ? (
        <div className="text-center py-12 text-gray-400">
          <BarChart2 className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>No analytics data available yet.</p>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <p className="text-xs text-gray-500">Revenue</p>
              </div>
              <p className="text-2xl font-bold text-green-600">${(analytics.revenue ?? 0).toFixed(2)}</p>
            </div>
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="w-4 h-4 text-indigo-500" />
                <p className="text-xs text-gray-500">Net Earnings</p>
              </div>
              <p className="text-2xl font-bold text-indigo-600">${(analytics.earnings?.net ?? analytics.revenue ?? 0).toFixed(2)}</p>
              {analytics.earnings?.platformFee > 0 && (
                <p className="text-xs text-gray-400 mt-1">Platform fee: ${(analytics.earnings.platformFee ?? 0).toFixed(2)}</p>
              )}
            </div>
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-center gap-2 mb-2">
                <Package className="w-4 h-4 text-blue-500" />
                <p className="text-xs text-gray-500">Orders</p>
              </div>
              <p className="text-2xl font-bold text-blue-600">{analytics.orderCount ?? 0}</p>
            </div>
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-center gap-2 mb-2">
                <Star className="w-4 h-4 text-yellow-500" />
                <p className="text-xs text-gray-500">Avg Rating</p>
              </div>
              <p className="text-2xl font-bold text-yellow-500">{(analytics.avgRating ?? 0).toFixed(1)}</p>
              <p className="text-xs text-gray-400 mt-1">{analytics.totalReviews ?? 0} reviews total</p>
            </div>
          </div>

          {/* Revenue Chart */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 mb-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-gray-900">Revenue Over Time</h2>
              <span className="text-xs text-gray-400">{PERIOD_LABELS[period]}</span>
            </div>
            <SparkBar data={analytics.dailyRevenue ?? []} valueKey="revenue" color="#6366f1" />
            <div className="flex justify-between mt-2 text-xs text-gray-400">
              <span>{analytics.dailyRevenue?.[0]?.date ?? ''}</span>
              <span>{analytics.dailyRevenue?.[analytics.dailyRevenue.length - 1]?.date ?? ''}</span>
            </div>
          </div>

          {/* Best Sellers + Review Trend */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="p-5 border-b border-gray-100">
                <h2 className="font-semibold text-gray-900">Best Selling Products</h2>
              </div>
              {!analytics.topProducts || analytics.topProducts.length === 0 ? (
                <p className="p-5 text-gray-400 text-sm">No sales data yet.</p>
              ) : (
                <div className="divide-y divide-gray-50">
                  {analytics.topProducts.map((p: any, idx: number) => (
                    <div key={idx} className="px-5 py-3 flex items-center justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-600 text-xs flex items-center justify-center font-bold flex-shrink-0">
                          {idx + 1}
                        </span>
                        <p className="font-medium text-gray-900 text-sm truncate">{p.productName}</p>
                      </div>
                      <div className="text-right flex-shrink-0 ml-3">
                        <p className="font-semibold text-gray-900 text-sm">${(p.revenue ?? 0).toFixed(2)}</p>
                        <p className="text-xs text-gray-400">{p.quantity} sold</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Review Trend */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="p-5 border-b border-gray-100">
                <h2 className="font-semibold text-gray-900">Review Trend</h2>
              </div>
              <div className="p-5">
                {!analytics.reviewTrend || analytics.reviewTrend.length === 0 ? (
                  <p className="text-gray-400 text-sm">No reviews this period.</p>
                ) : (
                  <>
                    <SparkBar data={analytics.reviewTrend} valueKey="count" color="#f59e0b" />
                    <div className="mt-4 space-y-1">
                      {analytics.reviewTrend.slice(-5).reverse().map((r: any) => (
                        <div key={r.date} className="flex justify-between text-xs text-gray-500">
                          <span>{new Date(r.date).toLocaleDateString()}</span>
                          <span>{r.count} review{r.count !== 1 ? 's' : ''} · avg {r.avgRating}★</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Payout History */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-6">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-indigo-500" />
                <h2 className="font-semibold text-gray-900">Recent Payouts</h2>
              </div>
              <span className="text-sm text-gray-500">
                Total paid out: <span className="font-semibold text-indigo-600">${(analytics.payouts?.totalPaidOut ?? 0).toFixed(2)}</span>
              </span>
            </div>
            {!analytics.payouts?.recent || analytics.payouts.recent.length === 0 ? (
              <p className="p-5 text-gray-400 text-sm">No payouts this period.</p>
            ) : (
              <>
                {analytics.payouts.chart.length > 0 && (
                  <div className="p-5 pb-2">
                    <SparkBar data={analytics.payouts.chart} valueKey="amount" color="#10b981" />
                  </div>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b border-gray-100">
                      <tr>
                        <th className="text-left px-5 py-2 text-xs font-medium text-gray-500">Date</th>
                        <th className="text-left px-5 py-2 text-xs font-medium text-gray-500">Status</th>
                        <th className="text-right px-5 py-2 text-xs font-medium text-gray-500">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {analytics.payouts.recent.map((p: any, i: number) => (
                        <tr key={i} className="hover:bg-gray-50">
                          <td className="px-5 py-2 text-gray-600">{new Date(p.created_at).toLocaleDateString()}</td>
                          <td className="px-5 py-2">
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${p.status === 'completed' ? 'bg-green-100 text-green-700' :
                                p.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                  'bg-gray-100 text-gray-600'
                              }`}>
                              {p.status}
                            </span>
                          </td>
                          <td className="px-5 py-2 text-right font-semibold">${(p.amount ?? 0).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {/* Daily Revenue Table */}
          {analytics.dailyRevenue && analytics.dailyRevenue.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="p-5 border-b border-gray-100">
                <h2 className="font-semibold text-gray-900">Daily Breakdown</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="text-left px-5 py-3 text-gray-500 font-medium">Date</th>
                      <th className="text-right px-5 py-3 text-gray-500 font-medium">Orders</th>
                      <th className="text-right px-5 py-3 text-gray-500 font-medium">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {[...analytics.dailyRevenue].reverse().map((row: any) => (
                      <tr key={row.date} className="hover:bg-gray-50">
                        <td className="px-5 py-3 text-gray-600">{new Date(row.date).toLocaleDateString()}</td>
                        <td className="px-5 py-3 text-right text-gray-700">{row.orders}</td>
                        <td className="px-5 py-3 text-right font-semibold text-gray-900">${(row.revenue ?? 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
