'use client';

import { useEffect, useState } from 'react';
import { Repeat, PauseCircle, PlayCircle, XCircle } from 'lucide-react';
import { useCurrency } from '@/components/payments/CurrencyProvider';

export default function AccountSubscriptionsPage() {
  const currency = useCurrency();
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function fetchSubscriptions() {
    setLoading(true);
    const response = await fetch('/api/subscriptions');
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || 'Failed to load subscriptions');
      setLoading(false);
      return;
    }
    setSubscriptions(data.subscriptions ?? []);
    setLoading(false);
  }

  async function runAction(id: string, action: string, planId?: string) {
    const response = await fetch(`/api/subscriptions/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, planId }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || 'Subscription update failed');
      return;
    }
    await fetchSubscriptions();
  }

  useEffect(() => {
    fetchSubscriptions().catch((err) => {
      setError(err.message);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="max-w-5xl mx-auto px-4 py-10 text-gray-500">Loading subscriptions...</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <div className="flex items-center gap-3 mb-8">
        <Repeat className="w-6 h-6 text-indigo-600" />
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Your Subscriptions</h1>
          <p className="text-sm text-gray-500">Pause, cancel, or review recurring billing history.</p>
        </div>
      </div>

      {error && <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {subscriptions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center text-gray-500">
          No active subscriptions yet.
        </div>
      ) : (
        <div className="space-y-4">
          {subscriptions.map((subscription) => (
            <div key={subscription.id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="font-semibold text-gray-900">{subscription.product?.name ?? 'Subscription product'}</p>
                  <p className="text-sm text-gray-500 capitalize">{subscription.plan} plan</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 font-medium text-blue-700">{subscription.status}</span>
                    <span className="rounded-full bg-gray-100 px-2.5 py-1 font-medium text-gray-700">
                      Next billing {subscription.next_billing_date ? new Date(subscription.next_billing_date).toLocaleDateString() : 'TBD'}
                    </span>
                  </div>
                </div>
                <div className="text-left md:text-right">
                  <p className="text-sm text-gray-500">Recurring amount</p>
                  <p className="text-xl font-bold text-gray-900">
                    {currency.formatAmount(subscription.price_amount ?? 0, subscription.currency ?? currency.selectedCurrency)}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                {subscription.status === 'active' && (
                  <button onClick={() => runAction(subscription.id, 'pause')} className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                    <PauseCircle className="h-4 w-4" /> Pause
                  </button>
                )}
                {subscription.status === 'paused' && (
                  <button onClick={() => runAction(subscription.id, 'resume')} className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                    <PlayCircle className="h-4 w-4" /> Resume
                  </button>
                )}
                {subscription.status !== 'cancelled' && (
                  <button onClick={() => runAction(subscription.id, 'cancel')} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700">
                    <XCircle className="h-4 w-4" /> Cancel
                  </button>
                )}
              </div>

              {(subscription.billing_history ?? []).length > 0 && (
                <div className="mt-5 rounded-xl border border-gray-100 bg-gray-50 p-4">
                  <p className="text-sm font-semibold text-gray-900 mb-3">Billing history</p>
                  <div className="space-y-2 text-sm text-gray-600">
                    {subscription.billing_history.slice(0, 5).map((row: any) => (
                      <div key={row.id} className="flex items-center justify-between">
                        <span>{new Date(row.billed_at).toLocaleDateString()} • {row.status}</span>
                        <span>{currency.formatAmount(row.amount, row.currency ?? currency.selectedCurrency)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
