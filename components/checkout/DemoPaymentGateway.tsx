'use client';

import { useState } from 'react';
import { CreditCard, Lock } from 'lucide-react';
import { BRAND } from '@/lib/demo/config';

interface DemoPaymentGatewayProps {
  orderId: string;
  orderTotal: number;
  onSuccess: () => void;
  onError: (message: string) => void;
}

export default function DemoPaymentGateway({ orderId, orderTotal, onSuccess, onError }: DemoPaymentGatewayProps) {
  const [processing, setProcessing] = useState(false);
  const [method, setMethod] = useState<'card' | 'paypal'>('card');

  const handlePay = async () => {
    setProcessing(true);
    try {
      await new Promise((r) => setTimeout(r, 1200));
      const res = await fetch('/api/payments/stripe/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentIntentId: `demo_pi_${orderId}`, orderId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Payment failed');
      }
      onSuccess();
    } catch (e: unknown) {
      onError(e instanceof Error ? e.message : 'Payment failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
      <div className="flex items-center gap-2 mb-1">
        <Lock className="w-4 h-4 text-teal-600" />
        <h2 className="text-xl font-bold text-slate-900">Secure Payment</h2>
      </div>
      <p className="text-sm text-slate-500 mb-6">
        Portfolio demo — no real charge. Simulates a production checkout on {BRAND.fullName}.
      </p>

      <div className="flex gap-2 mb-6">
        <button
          type="button"
          onClick={() => setMethod('card')}
          className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium border ${method === 'card' ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-200 text-slate-600'}`}
        >
          Card
        </button>
        <button
          type="button"
          onClick={() => setMethod('paypal')}
          className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium border ${method === 'paypal' ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-200 text-slate-600'}`}
        >
          PayPal
        </button>
      </div>

      {method === 'card' && (
        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Card number</label>
            <div className="relative">
              <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                readOnly
                value="4242 4242 4242 4242"
                className="w-full pl-10 pr-3 py-2.5 border border-slate-300 rounded-lg bg-slate-50 text-slate-700 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Expiry</label>
              <input readOnly value="12/28" className="w-full px-3 py-2.5 border border-slate-300 rounded-lg bg-slate-50 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">CVC</label>
              <input readOnly value="123" className="w-full px-3 py-2.5 border border-slate-300 rounded-lg bg-slate-50 text-sm" />
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handlePay}
        disabled={processing}
        className="w-full py-3.5 rounded-lg font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 transition-colors"
      >
        {processing ? 'Processing payment...' : `Pay $${orderTotal.toFixed(2)}`}
      </button>
    </div>
  );
}
