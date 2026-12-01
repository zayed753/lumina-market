import Stripe from 'stripe';

let stripeInstance: Stripe | null = null;

function getStripe() {
  if (!stripeInstance) {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error('STRIPE_SECRET_KEY is not defined');
    }

    stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2025-02-24.acacia',
      typescript: true,
    });
  }
  return stripeInstance;
}

export interface CreatePaymentIntentParams {
  amount: number;
  currency?: string;
  orderId: string;
  customerId?: string;
  customerEmail?: string;
  metadata?: Record<string, string>;
}

export async function createPaymentIntent({
  amount,
  currency = 'usd',
  orderId,
  customerId,
  customerEmail,
  metadata = {},
}: CreatePaymentIntentParams) {
  const stripe = getStripe();
  const paymentIntent = await stripe.paymentIntents.create({
    amount: Math.round(amount * 100), // Convert to cents
    currency,
    metadata: {
      orderId,
      ...metadata,
    },
    customer: customerId,
    receipt_email: customerEmail,
    automatic_payment_methods: {
      enabled: true,
      allow_redirects: 'always',
    },
  });

  return paymentIntent;
}

export async function confirmPaymentIntent(paymentIntentId: string) {
  const stripe = getStripe();
  const paymentIntent = await stripe.paymentIntents.confirm(paymentIntentId);
  return paymentIntent;
}

export async function retrievePaymentIntent(paymentIntentId: string) {
  const stripe = getStripe();
  const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
  return paymentIntent;
}

export async function cancelPaymentIntent(paymentIntentId: string) {
  const stripe = getStripe();
  const paymentIntent = await stripe.paymentIntents.cancel(paymentIntentId);
  return paymentIntent;
}

export async function createRefund(paymentIntentId: string, amount?: number) {
  const stripe = getStripe();
  const refund = await stripe.refunds.create({
    payment_intent: paymentIntentId,
    amount: amount ? Math.round(amount * 100) : undefined,
  });
  return refund;
}

export async function ensureStripeCustomer(params: {
  customerId?: string | null;
  email?: string | null;
  name?: string | null;
}) {
  const stripe = getStripe();

  if (params.customerId) {
    return params.customerId;
  }

  if (!params.email) {
    return null;
  }

  const customers = await stripe.customers.list({
    email: params.email,
    limit: 1,
  });

  if (customers.data[0]) {
    return customers.data[0].id;
  }

  const customer = await stripe.customers.create({
    email: params.email,
    name: params.name ?? undefined,
  });

  return customer.id;
}

export async function createRecurringSubscription(params: {
  customerId: string;
  priceId: string;
  paymentMethodId?: string | null;
  metadata?: Record<string, string>;
}) {
  const stripe = getStripe();

  if (params.paymentMethodId) {
    await stripe.paymentMethods.attach(params.paymentMethodId, {
      customer: params.customerId,
    }).catch(() => null);

    await stripe.customers.update(params.customerId, {
      invoice_settings: {
        default_payment_method: params.paymentMethodId,
      },
    });
  }

  return stripe.subscriptions.create({
    customer: params.customerId,
    items: [{ price: params.priceId }],
    metadata: params.metadata,
  });
}

export async function constructWebhookEvent(
  payload: string | Buffer,
  signature: string
) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new Error('STRIPE_WEBHOOK_SECRET is not defined');
  }

  const event = stripe.webhooks.constructEvent(
    payload,
    signature,
    webhookSecret
  );

  return event;
}
