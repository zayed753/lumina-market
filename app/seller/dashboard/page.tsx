'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  DollarSign,
  ShoppingBag,
  Package,
  Star,
  TrendingUp,
  Clock,
  ArrowRight,
} from 'lucide-react';

interface Stats {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  activeProducts: number;
  pendingBalance: number;
  averageRating: number;
  reviewCount: number;
}

export default function SellerDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [statsRes, ordersRes] = await Promise.all([
          fetch('/api/seller/stats'),
          fetch('/api/seller/orders?limit=5'),
        ]);
        if (statsRes.ok) setStats(await statsRes.json());
        if (ordersRes.ok) {
          const data = await ordersRes.json();
          setRecentOrders(data.items ?? []);
        }
      } catch {
        // handled by empty state
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-48" />
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-28 bg-gray-200 rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Revenue',
      value: `$${(stats?.totalRevenue ?? 0).toFixed(2)}`,
      icon: DollarSign,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      label: 'Total Orders',
      value: stats?.totalOrders ?? 0,
      icon: ShoppingBag,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      label: 'Active Products',
      value: stats?.activeProducts ?? 0,
      icon: Package,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
    {
      label: 'Pending Balance',
      value: `$${(stats?.pendingBalance ?? 0).toFixed(2)}`,
      icon: TrendingUp,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
    },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Seller Dashboard</h1>
        <p className="text-gray-500 mt-1">Welcome back! Here&apos;s your store overview.</p>
      </div>

      {/* Stats */}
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

      {/* Rating & Pending Orders row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-4">
            <Star className="w-5 h-5 text-yellow-500" />
            <h2 className="font-semibold text-gray-900">Store Rating</h2>
          </div>
          <p className="text-4xl font-bold text-yellow-500">
            {(stats?.averageRating ?? 0).toFixed(1)}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Based on {stats?.reviewCount ?? 0} review{stats?.reviewCount !== 1 ? 's' : ''}
          </p>
          <div className="flex mt-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`w-4 h-4 ${s <= Math.round(stats?.averageRating ?? 0) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
              />
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-5 h-5 text-orange-500" />
            <h2 className="font-semibold text-gray-900">Pending Items</h2>
          </div>
          <p className="text-4xl font-bold text-orange-500">{stats?.pendingOrders ?? 0}</p>
          <p className="text-sm text-gray-500 mt-1">Order items awaiting fulfillment</p>
          <Link
            href="/seller/orders"
            className="mt-3 inline-flex items-center gap-1 text-sm text-indigo-600 hover:underline"
          >
            View orders <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Recent Order Items</h2>
          <Link href="/seller/orders" className="text-sm text-indigo-600 hover:underline flex items-center gap-1">
            View all <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <div className="p-8 text-center text-gray-400">No orders yet.</div>
        ) : (
          <div className="divide-y divide-gray-50">
            {recentOrders.map((item: any) => (
              <div key={item.id} className="px-6 py-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900 text-sm">
                    {item.products?.name ?? '—'}
                  </p>
                  <p className="text-xs text-gray-500">
                    Order #{item.orders?.order_number} · {item.orders?.profiles?.full_name ?? 'Customer'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-900 text-sm">
                    ${(item.total_price ?? 0).toFixed(2)}
                  </p>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      item.orders?.status === 'completed'
                        ? 'bg-green-100 text-green-700'
                        : item.orders?.status === 'pending'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {item.orders?.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { href: '/seller/products/new', label: 'Add Product', icon: Package },
          { href: '/seller/orders', label: 'View Orders', icon: ShoppingBag },
          { href: '/seller/earnings', label: 'Earnings', icon: DollarSign },
          { href: '/seller/storefront', label: 'Edit Storefront', icon: Star },
        ].map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col items-center gap-2 hover:border-indigo-300 hover:bg-indigo-50 transition-colors text-center"
          >
            <Icon className="w-6 h-6 text-indigo-600" />
            <span className="text-sm font-medium text-gray-700">{label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
