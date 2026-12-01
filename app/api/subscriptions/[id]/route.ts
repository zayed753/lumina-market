import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { normalizeSubscriptionPlans } from '@/lib/payments/subscriptions';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await request.json();
  const action = body?.action as string | undefined;

  if (!action) {
    return NextResponse.json({ error: 'Action is required' }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: subscription, error } = await (supabase as any)
    .from('subscriptions')
    .select('*, product:products(id, base_price, subscription_plans)')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  if (error || !subscription) {
    return NextResponse.json({ error: 'Subscription not found' }, { status: 404 });
  }

  const timestamp = new Date().toISOString();
  const update: Record<string, any> = { updated_at: timestamp };

  if (action === 'pause') {
    update.status = 'paused';
    update.paused_at = timestamp;
  } else if (action === 'resume') {
    update.status = 'active';
    update.paused_at = null;
  } else if (action === 'cancel') {
    update.status = 'cancelled';
    update.cancelled_at = timestamp;
    update.cancel_at_period_end = true;
  } else if (action === 'change_plan') {
    const nextPlanId = body?.planId;
    const plans = normalizeSubscriptionPlans(subscription.product?.subscription_plans, Number(subscription.product?.base_price ?? 0));
    const nextPlan = plans.find((plan) => plan.id === nextPlanId);

    if (!nextPlan) {
      return NextResponse.json({ error: 'Plan not found' }, { status: 400 });
    }

    update.plan = nextPlan.interval;
    update.price_amount = nextPlan.price;
    update.plan_snapshot = nextPlan;
    update.next_billing_date = subscription.next_billing_date ?? timestamp;
  } else {
    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  }

  const { data: updated, error: updateError } = await (supabase as any)
    .from('subscriptions')
    .update(update)
    .eq('id', id)
    .select()
    .single();

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ subscription: updated });
}
