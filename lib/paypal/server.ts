import paypal from '@paypal/checkout-server-sdk';

function environment() {
  if (!process.env.PAYPAL_CLIENT_ID || !process.env.PAYPAL_CLIENT_SECRET) {
    throw new Error('PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET must be defined');
  }

  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

  // Use sandbox for development, live for production
  if (process.env.NODE_ENV === 'production') {
    return new paypal.core.LiveEnvironment(clientId, clientSecret);
  } else {
    return new paypal.core.SandboxEnvironment(clientId, clientSecret);
  }
}

function client() {
  return new paypal.core.PayPalHttpClient(environment());
}

export interface CreateOrderParams {
  amount: number;
  currency?: string;
  orderId: string;
  returnUrl: string;
  cancelUrl: string;
}

export async function createOrder({
  amount,
  currency = 'USD',
  orderId,
  returnUrl,
  cancelUrl,
}: CreateOrderParams) {
  const request = new paypal.orders.OrdersCreateRequest();
  request.prefer('return=representation');
  request.requestBody({
    intent: 'CAPTURE',
    application_context: {
      return_url: returnUrl,
      cancel_url: cancelUrl,
      brand_name: 'Ecommerce Platform',
      user_action: 'PAY_NOW',
    },
    purchase_units: [
      {
        reference_id: orderId,
        amount: {
          currency_code: currency,
          value: amount.toFixed(2),
        },
        description: `Order #${orderId}`,
      },
    ],
  });

  const response = await client().execute(request);
  return response.result;
}

export async function captureOrder(paypalOrderId: string) {
  const request = new paypal.orders.OrdersCaptureRequest(paypalOrderId);
  request.requestBody({});

  const response = await client().execute(request);
  return response.result;
}

export async function getOrder(paypalOrderId: string) {
  const request = new paypal.orders.OrdersGetRequest(paypalOrderId);
  const response = await client().execute(request);
  return response.result;
}

export async function refundCapture(captureId: string, amount?: number, currency = 'USD') {
  const request = new paypal.payments.CapturesRefundRequest(captureId);

  if (amount) {
    request.requestBody({
      amount: {
        value: amount.toFixed(2),
        currency_code: currency,
      },
    });
  } else {
    request.requestBody({});
  }

  const response = await client().execute(request);
  return response.result;
}

export function verifyWebhookSignature(
  webhookId: string,
  headers: Record<string, string>,
  body: string
): boolean {
  // PayPal webhook verification would go here
  // This is a simplified version - in production, you'd verify the signature
  const transmissionId = headers['paypal-transmission-id'];
  const transmissionTime = headers['paypal-transmission-time'];
  const certUrl = headers['paypal-cert-url'];
  const authAlgo = headers['paypal-auth-algo'];
  const transmissionSig = headers['paypal-transmission-sig'];

  // For now, just check if required headers exist
  return !!(transmissionId && transmissionTime && certUrl && authAlgo && transmissionSig);
}
