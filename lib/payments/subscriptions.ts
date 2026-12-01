import { createClient } from '@/lib/supabase/server';
import { createRecurringSubscription, ensureStripeCustomer } from '@/lib/stripe/server';

export interface SubscriptionPlanSnapshot {
  id: string;
  label: string;
  interval: 'weekly' | 'monthly' | 'annual';
  price: number;
  stripePriceId?: string | null;
}

export function normalizeSubscriptionPlans(rawPlans: any, basePrice: number): SubscriptionPlanSnapshot[] {
  if (!Array.isArray(rawPlans)) {
    return [];
  }

  return rawPlans
    .map((plan, index) => {
      if (!plan || typeof plan !== 'object') {
        return null;
      }

      const interval = plan.interval === 'weekly' || plan.interval === 'annual' ? plan.interval : 'monthly';
      const discountPercentage =
        typeof plan.discountPercentage === 'number' && Number.isFinite(plan.discountPercentage)
          ? plan.discountPercentage
          : 0;
      const explicitPrice =
        typeof plan.price === 'number' && Number.isFinite(plan.price) ? plan.price : null;
      const computedPrice = explicitPrice ?? Math.round(basePrice * (1 - discountPercentage / 100) * 100) / 100;

      return {
        id: typeof plan.id === 'string' && plan.id ? plan.id : `${interval}-${index + 1}`,
        label: typeof plan.label === 'string' && plan.label ? plan.label : interval,
        interval,
        price: computedPrice,
        stripePriceId: typeof plan.stripePriceId === 'string' ? plan.stripePriceId : null,
      } satisfies SubscriptionPlanSnapshot;
    })
    .filter(Boolean) as SubscriptionPlanSnapshot[];
}

function getNextBillingDate(interval: SubscriptionPlanSnapshot['interval']) {
  const nextDate = new Date();

  if (interval === 'weekly') {
    nextDate.setDate(nextDate.getDate() + 7);
  } else if (interval === 'annual') {
    nextDate.setFullYear(nextDate.getFullYear() + 1);
  } else {
    nextDate.setMonth(nextDate.getMonth() + 1);
  }

  return nextDate.toISOString();
}

function mapStripeSubscriptionStatus(status?: string | null) {
  switch (status) {
    case 'active':
      return 'active';
    case 'past_due':
      return 'past_due';
    case 'paused':
      return 'paused';
    case 'canceled':
      return 'cancelled';
    default:
      return 'incomplete';
  }
}

export async function activateSubscriptionFromOrder(
  orderId: string,
  options?: {
    stripeCustomerId?: string | null;
    stripePaymentMethodId?: string | null;
  }
) {
  const supabase = await createClient();
  const { data: existing } = await (supabase as any)
    .from('subscriptions')
    .select('*')
    .eq('order_id', orderId)
    .single();

  if (existing) {
    return existing;
  }

  const { data: order, error } = await (supabase as any)
    .from('orders')
    .select(`
      *,
      items:order_items(product_id, quantity),
      products:order_items(product_id, products(id, name, base_price, subscription_plans))
    `)
    .eq('id', orderId)
    .single();

  if (error || !order) {
    throw error ?? new Error('Order not found for subscription activation');
  }

  const metadata = order.subscription_metadata ?? {};
  if (!metadata?.enabled) {
    return null;
  }

  const userId = order.user_id ?? order.customer_id;
  const productId = metadata.productId ?? order.items?.[0]?.product_id;

  if (!userId || !productId) {
    return null;
  }

  const productInfo = Array.isArray(order.products)
    ? order.products.find((entry: any) => entry.product_id === productId)?.products
    : null;

  const plans = normalizeSubscriptionPlans(productInfo?.subscription_plans, Number(productInfo?.base_price ?? 0));
  const selectedPlan =
    plans.find((plan) => plan.id === metadata.planId) ??
    (metadata.planSnapshot as SubscriptionPlanSnapshot | undefined) ??
    plans[0];

  if (!selectedPlan) {
    return null;
  }

  let subscriptionPayload: Record<string, any> = {
    user_id: userId,
    product_id: productId,
    order_id: orderId,
    plan: selectedPlan.interval,
    status: 'active',
    price_amount: selectedPlan.price,
    currency: order.base_currency ?? 'USD',
    next_billing_date: getNextBillingDate(selectedPlan.interval),
    last_billing_date: new Date().toISOString(),
    plan_snapshot: selectedPlan,
    metadata: {
      source: 'phase-e-checkout',
      planId: selectedPlan.id,
    },
  };

  if (selectedPlan.stripePriceId && process.env.STRIPE_SECRET_KEY) {
    const stripeCustomerId = await ensureStripeCustomer({
      customerId: options?.stripeCustomerId ?? null,
      email: order.customer_email ?? null,
      name: order.customer_name ?? null,
    });

    if (stripeCustomerId && options?.stripePaymentMethodId) {
      const stripeSubscription = await createRecurringSubscription({
        customerId: stripeCustomerId,
        priceId: selectedPlan.stripePriceId,
        paymentMethodId: options.stripePaymentMethodId,
        metadata: {
          orderId,
          productId,
          userId,
        },
      });

      subscriptionPayload = {
        ...subscriptionPayload,
        stripe_customer_id: stripeCustomerId,
        stripe_subscription_id: stripeSubscription.id,
        stripe_price_id: selectedPlan.stripePriceId,
        status: mapStripeSubscriptionStatus(stripeSubscription.status),
        cancel_at_period_end: stripeSubscription.cancel_at_period_end,
      };
    }
  }

  const { data: subscription, error: insertError } = await (supabase as any)
    .from('subscriptions')
    .insert(subscriptionPayload)
    .select()
    .single();

  if (insertError) {
    throw insertError;
  }

  await (supabase as any)
    .from('subscription_billing_history')
    .insert({
      subscription_id: subscription.id,
      order_id: orderId,
      amount: selectedPlan.price,
      currency: order.base_currency ?? 'USD',
      status: 'paid',
      billing_reason: 'initial',
      billed_at: new Date().toISOString(),
    });

  return subscription;
}
