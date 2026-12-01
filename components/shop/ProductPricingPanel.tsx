'use client';

import { useCurrency } from '@/components/payments/CurrencyProvider';

function parsePlans(raw: any, basePrice: number) {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((plan: any, index: number) => {
      if (!plan || typeof plan !== 'object') return null;
      const interval = plan.interval === 'weekly' || plan.interval === 'annual' ? plan.interval : 'monthly';
      const discount = typeof plan.discountPercentage === 'number' ? plan.discountPercentage : 0;
      return {
        id: typeof plan.id === 'string' ? plan.id : `${interval}-${index + 1}`,
        label: typeof plan.label === 'string' ? plan.label : interval,
        interval,
        price: typeof plan.price === 'number' ? plan.price : Math.round(basePrice * (1 - discount / 100) * 100) / 100,
      };
    })
    .filter(Boolean);
}

export default function ProductPricingPanel({
  basePrice,
  compareAtPrice,
  isSubscription,
  subscriptionPlans,
}: {
  basePrice: number;
  compareAtPrice?: number | null;
  isSubscription?: boolean | null;
  subscriptionPlans?: any;
}) {
  const currency = useCurrency();
  const plans = parsePlans(subscriptionPlans, basePrice);

  return (
    <div className="mt-3">
      <div className="flex items-center gap-4">
        <p className="text-3xl text-gray-900 font-bold">{currency.formatFromBase(basePrice)}</p>
        {compareAtPrice && compareAtPrice > basePrice && (
          <p className="text-xl text-gray-500 line-through">{currency.formatFromBase(compareAtPrice)}</p>
        )}
      </div>
      <p className="mt-2 text-sm text-gray-500">
        Or 4 payments of {currency.formatFromBase(basePrice / 4)} with eligible buy now, pay later methods at checkout.
      </p>
      {isSubscription && plans.length > 0 && (
        <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4">
          <p className="text-sm font-semibold text-blue-950">Subscription plans</p>
          <div className="mt-2 space-y-2 text-sm text-blue-900">
            {plans.map((plan: any) => (
              <div key={plan.id} className="flex items-center justify-between">
                <span className="capitalize">{plan.label}</span>
                <span>{currency.formatFromBase(plan.price)} / {plan.interval === 'annual' ? 'year' : plan.interval.replace('ly', '')}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
