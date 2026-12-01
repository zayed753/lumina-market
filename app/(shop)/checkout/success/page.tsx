"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useCurrency } from "@/components/payments/CurrencyProvider";

function OrderSuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");
  const currency = useCurrency();
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<any>(null);

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      return;
    }

    fetch(`/api/orders/${orderId}`)
      .then((response) => response.json())
      .then((data) => setOrder(data.order ?? null))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-xl font-medium text-gray-600">Verifying your order...</div>
      </div>
    );
  }

  if (!orderId) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4 text-center text-black">
        <h1 className="text-3xl font-bold text-red-600 mb-4">Order Not Found</h1>
        <p className="text-gray-600 mb-8">We couldn't find the order associated with this request.</p>
        <Link href="/products" className="text-blue-600 hover:text-blue-700 font-medium">
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen py-16 px-4 text-black">
      <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">

        {/* Success Header */}
        <div className="bg-green-600 text-white text-center py-12 px-6">
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-500 mb-6">
            <svg className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold mb-2">Order Confirmed!</h1>
          <p className="text-green-100 text-lg">Thank you for your purchase.</p>
          <div className="mt-4 font-mono select-all bg-green-700 bg-opacity-30 inline-block px-4 py-2 rounded">
            {order?.order_number ?? `Order #${orderId.substring(0, 8).toUpperCase()}`}
          </div>
        </div>

        <div className="p-8">
          <h2 className="text-xl font-semibold mb-6">Order Details</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8 pb-8 border-b border-gray-200">
            <div>
              <h3 className="text-sm font-medium text-gray-500 uppercase mb-2">Shipping Information</h3>
              <p className="font-medium text-gray-900">{order?.customer_name ?? "Your order is being finalized"}</p>
              <p className="text-gray-600">{order?.shipping_address?.addressLine1 ?? "We will email your receipt and invoice shortly."}</p>
              <p className="text-gray-600">
                {[order?.shipping_address?.city, order?.shipping_address?.state, order?.shipping_address?.postalCode].filter(Boolean).join(", ")}
              </p>
              <p className="text-gray-600">{order?.shipping_address?.country}</p>
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-500 uppercase mb-2">Payment Method</h3>
              <p className="font-medium text-gray-900 capitalize">{order?.payment_method ?? "Processing"}</p>
              <h3 className="text-sm font-medium text-gray-500 uppercase mt-4 mb-2">Order Total</h3>
              <p className="text-gray-600">
                {currency.formatAmount(order?.display_total_amount ?? order?.total_amount ?? order?.total ?? 0, order?.display_currency ?? currency.selectedCurrency)}
              </p>
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-6 border border-gray-100">
            <h3 className="text-base font-semibold mb-4 text-gray-900">Expected Delivery</h3>
            <p className="text-gray-600">Your items will be shipped within 1-2 business days. A tracking number and invoice PDF will be available from your order history.</p>
          </div>

          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link href="/products" className="bg-white text-gray-600 hover:text-gray-900 border border-gray-300 font-medium py-3 px-6 rounded-lg transition-colors">
              Continue Shopping
            </Link>
            {order?.order_number && (
              <Link href={`/track/${order.order_number}`} className="bg-teal-600 hover:bg-teal-700 text-white font-medium py-3 px-6 rounded-lg transition-colors">
                Track Order
              </Link>
            )}
            <Link href="/account/orders" className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg transition-colors">
              View Order History
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-gray-50">Verifying your order...</div>}>
      <OrderSuccessContent />
    </Suspense>
  );
}
