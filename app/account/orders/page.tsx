'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FileDown, Package } from 'lucide-react';
import { useCurrency } from '@/components/payments/CurrencyProvider';

export default function AccountOrdersPage() {
  const currency = useCurrency();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/orders')
      .then((response) => response.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
          return;
        }
        setOrders(data.orders ?? []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="max-w-5xl mx-auto px-4 py-10 text-gray-500">Loading your orders...</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <div className="flex items-center gap-3 mb-8">
        <Package className="w-6 h-6 text-indigo-600" />
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Your Orders</h1>
          <p className="text-sm text-gray-500">Invoices are available as downloadable PDFs.</p>
        </div>
      </div>

      {error && <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center text-gray-500">
          No orders yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="font-semibold text-gray-900">#{order.order_number ?? order.id.slice(0, 8).toUpperCase()}</p>
                  <p className="text-sm text-gray-500">{new Date(order.created_at).toLocaleString()}</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-gray-100 px-2.5 py-1 font-medium text-gray-700">{order.status}</span>
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 font-medium text-blue-700">{order.payment_status}</span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">{order.display_currency ?? order.base_currency ?? 'USD'}</span>
                  </div>
                </div>
                <div className="text-left md:text-right">
                  <p className="text-sm text-gray-500">Total</p>
                  <p className="text-xl font-bold text-gray-900">
                    {currency.formatAmount(order.display_total_amount ?? order.total_amount ?? order.total ?? 0, order.display_currency ?? currency.selectedCurrency)}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2 text-sm text-gray-600">
                {(order.items ?? []).slice(0, 4).map((item: any) => (
                  <div key={item.id} className="flex items-center justify-between">
                    <span>{item.product_name || 'Product'} x{item.quantity}</span>
                    <span>{currency.formatFromBase(item.subtotal ?? item.unit_price ?? 0)}</span>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <Link href={`/account/returns`} className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                  Start return
                </Link>
                <a href={`/api/orders/${order.id}/invoice`} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700">
                  <FileDown className="h-4 w-4" /> Download invoice
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
