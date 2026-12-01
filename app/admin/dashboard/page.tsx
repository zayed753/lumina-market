"use client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { AdminRealtimeFeed } from "@/components/admin/RealtimeFeed";

type Period = "7d" | "30d" | "90d" | "1y";

interface Analytics {
  period: { startDate: string; endDate: string; label: string };
  revenue: {
    total: number;
    avgOrderValue: number;
    byDay: Array<{ date: string; revenue: number; orders: number }>;
    couponUsageRate: number;
    couponOrderCount: number;
  };
  orders: {
    total: number;
    byStatus: Record<string, number>;
    fulfillmentRate: number;
    returnRate: number;
  };
  customers: { total: number; newInPeriod: number; returningInPeriod: number };
  products: {
    topSellers: Array<{ productName: string; revenue: number; quantity: number }>;
    lowStock: Array<{ productName: string; quantity: number; threshold: number }>;
  };
  bookings: {
    total: number;
    revenue: number;
    byStatus: Record<string, number>;
    cancellationRate: number;
  };
  marketing: { referralConversions: number; couponUsageRate: number };
  recentOrders: Array<{
    id: string;
    order_number: string;
    customer_name: string;
    customer_email: string;
    total: number;
    status: string;
    payment_status: string;
    created_at: string;
  }>;
}

function SparkBar({
  data,
  valueKey,
  color = "#6366f1",
}: {
  data: Array<Record<string, any>>;
  valueKey: string;
  color?: string;
}) {
  if (!data || data.length === 0)
    return <div className="text-gray-400 text-xs text-center py-4">No data</div>;
  const max = Math.max(...data.map((d) => d[valueKey] ?? 0), 1);
  return (
    <div className="flex items-end gap-0.5 h-16 w-full">
      {data.map((d, i) => {
        const h = Math.max(2, Math.round(((d[valueKey] ?? 0) / max) * 64));
        return (
          <div
            key={i}
            className="flex-1 rounded-t"
            style={{ height: h, backgroundColor: color, opacity: 0.85 }}
            title={`${d.date ?? ""}: ${d[valueKey]}`}
          />
        );
      })}
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string | number;
  sub?: string;
  color: string;
}) {
  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      <p className={`text-3xl font-bold ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState<Period>("30d");

  const fetchAnalytics = useCallback(async (p: Period) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/analytics?period=${p}`);
      if (res.ok) {
        setAnalytics(await res.json());
      } else {
        setError("Failed to load analytics");
      }
    } catch {
      setError("Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics(period);
  }, [period, fetchAnalytics]);

  const handleExport = (type: string) => {
    window.open(`/api/admin/analytics/export?type=${type}&period=${period}`, "_blank");
  };

  const periodLabels: Record<Period, string> = {
    "7d": "Last 7 days",
    "30d": "Last 30 days",
    "90d": "Last 90 days",
    "1y": "Last year",
  };

  if (loading)
    return (
      <div className="p-8 animate-pulse space-y-4">
        <div className="h-8 bg-gray-200 rounded w-56" />
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-gray-200 rounded-xl" />)}
        </div>
        <div className="h-48 bg-gray-200 rounded-xl" />
      </div>
    );

  if (error) return <div className="p-8 text-red-600">{error}</div>;
  if (!analytics) return null;

  const { revenue, orders, customers, products, bookings, marketing, recentOrders } = analytics;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <div className="flex items-center gap-2 flex-wrap">
          {(["7d", "30d", "90d", "1y"] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${period === p
                ? "bg-indigo-600 text-white border-indigo-600"
                : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"
                }`}
            >
              {periodLabels[p]}
            </button>
          ))}
          <div className="relative group">
            <button className="px-3 py-1.5 rounded-lg text-sm font-medium border border-gray-300 bg-white text-gray-600 hover:bg-gray-50 transition-colors">
              Export CSV ▾
            </button>
            <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 hidden group-hover:block min-w-[140px]">
              {["orders", "products", "customers"].map((t) => (
                <button
                  key={t}
                  onClick={() => handleExport(t)}
                  className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 capitalize"
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Revenue"
          value={`$${revenue.total.toFixed(2)}`}
          sub={`Avg order: $${revenue.avgOrderValue.toFixed(2)}`}
          color="text-green-600"
        />
        <StatCard
          label="Total Orders"
          value={orders.total}
          sub={`Fulfillment: ${orders.fulfillmentRate}%`}
          color="text-blue-600"
        />
        <StatCard
          label="Customers"
          value={customers.total}
          sub={`${customers.newInPeriod} new this period`}
          color="text-purple-600"
        />
        <StatCard
          label="Bookings"
          value={bookings.total}
          sub={`$${bookings.revenue.toFixed(2)} revenue`}
          color="text-orange-600"
        />
      </div>

      {/* Revenue Chart */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900">Revenue Over Time</h2>
          <span className="text-xs text-gray-400">{periodLabels[period]}</span>
        </div>
        <SparkBar data={revenue.byDay} valueKey="revenue" color="#6366f1" />
        <div className="flex justify-between mt-2 text-xs text-gray-400">
          <span>{revenue.byDay[0]?.date ?? ""}</span>
          <span>{revenue.byDay[revenue.byDay.length - 1]?.date ?? ""}</span>
        </div>
      </div>

      {/* Orders / Bookings status + Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        {/* Orders by Status */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h2 className="font-semibold text-gray-900 mb-4">Orders by Status</h2>
          <div className="space-y-2">
            {Object.entries(orders.byStatus).map(([status, count]) => {
              const pct = orders.total > 0 ? Math.round((count / orders.total) * 100) : 0;
              return (
                <div key={status}>
                  <div className="flex justify-between text-sm mb-0.5">
                    <span className="capitalize">{status}</span>
                    <span className="font-semibold">{count}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-1.5">
                    <div className="bg-indigo-500 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Key Metrics */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h2 className="font-semibold text-gray-900 mb-4">Key Metrics</h2>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Return Rate</span>
              <span className={`font-semibold ${orders.returnRate > 10 ? "text-red-600" : "text-green-600"}`}>
                {orders.returnRate}%
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Fulfillment Rate</span>
              <span className={`font-semibold ${orders.fulfillmentRate < 70 ? "text-yellow-600" : "text-green-600"}`}>
                {orders.fulfillmentRate}%
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Coupon Usage</span>
              <span className="font-semibold text-blue-600">{revenue.couponUsageRate}%</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Booking Cancel Rate</span>
              <span className={`font-semibold ${bookings.cancellationRate > 20 ? "text-red-600" : "text-gray-700"}`}>
                {bookings.cancellationRate}%
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Referral Conversions</span>
              <span className="font-semibold text-purple-600">{marketing.referralConversions}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">New Customers</span>
              <span className="font-semibold text-indigo-600">{customers.newInPeriod}</span>
            </div>
          </div>
        </div>

        {/* Bookings by Status */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h2 className="font-semibold text-gray-900 mb-4">Bookings by Status</h2>
          {Object.keys(bookings.byStatus).length === 0 ? (
            <p className="text-gray-400 text-sm">No bookings this period</p>
          ) : (
            <div className="space-y-2">
              {Object.entries(bookings.byStatus).map(([status, count]) => {
                const pct = bookings.total > 0 ? Math.round(((count as number) / bookings.total) * 100) : 0;
                return (
                  <div key={status}>
                    <div className="flex justify-between text-sm mb-0.5">
                      <span className="capitalize">{status}</span>
                      <span className="font-semibold">{count as number}</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5">
                      <div className="bg-orange-400 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Top Products + Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-5 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Top Selling Products</h2>
          </div>
          {products.topSellers.length === 0 ? (
            <p className="p-5 text-gray-400 text-sm">No sales data yet</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {products.topSellers.slice(0, 8).map((p, i) => (
                <div key={i} className="px-5 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs text-gray-400 w-4 flex-shrink-0">#{i + 1}</span>
                    <span className="text-sm truncate">{p.productName}</span>
                  </div>
                  <div className="flex-shrink-0 text-right ml-4">
                    <span className="text-sm font-semibold text-green-600">${p.revenue.toFixed(2)}</span>
                    <span className="text-xs text-gray-400 ml-2">{p.quantity} units</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-5 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Low Stock Alert</h2>
          </div>
          {products.lowStock.length === 0 ? (
            <p className="p-5 text-gray-400 text-sm">All products well-stocked</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {products.lowStock.map((p, i) => (
                <div key={i} className="px-5 py-3 flex items-center justify-between">
                  <span className="text-sm truncate">{p.productName}</span>
                  <span className={`text-sm font-semibold ${p.quantity === 0 ? "text-red-600" : "text-yellow-600"}`}>
                    {p.quantity} left
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="p-4 border-t border-gray-100">
            <Link href="/admin/inventory" className="text-sm text-indigo-600 hover:underline">
              View full inventory →
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Orders — Live Feed (F3) */}
      <AdminRealtimeFeed initialOrders={recentOrders} />

      {/* Quick Actions */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h2 className="font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {[
            { href: "/admin/orders", icon: "📦", label: "Orders" },
            { href: "/admin/inventory", icon: "📊", label: "Inventory" },
            { href: "/admin/customers", icon: "👥", label: "Customers" },
            { href: "/admin/bookings", icon: "📅", label: "Bookings" },
            { href: "/admin/sellers", icon: "🏪", label: "Sellers" },
            { href: "/admin/returns", icon: "↩️", label: "Returns" },
            { href: "/admin/promotions", icon: "⚡", label: "Promotions" },
            { href: "/admin/hero-slides", icon: "🖼️", label: "Hero Slides" },
          ].map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="flex flex-col items-center p-4 border rounded-lg hover:bg-gray-50 text-center transition-colors"
            >
              <div className="text-2xl mb-1">{action.icon}</div>
              <div className="text-sm font-medium">{action.label}</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
