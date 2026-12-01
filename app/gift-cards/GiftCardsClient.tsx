'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { GIFT_CARD_IMAGE } from '@/lib/demo/images';
import { BRAND_COLORS } from '@/lib/demo/config';
import { useDemo } from '@/components/demo/DemoProvider';
import { useToast } from '@/components/ui/ToastProvider';

const AMOUNTS = [25, 50, 100, 150];

export default function GiftCardsClient() {
  const [amount, setAmount] = useState(50);
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  const demo = useDemo();
  const toast = useToast();

  async function handlePurchase(e: React.FormEvent) {
    e.preventDefault();
    if (!demo.requireAuth('Sign in as Demo Customer to complete a gift card purchase')) {
      return;
    }
    setSubmitting(true);
    try {
      const checkout = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          giftCard: true,
          amount,
          recipientName,
          recipientEmail,
          message,
          shippingAddress: {
            firstName: recipientName || 'Gift',
            lastName: 'Recipient',
            email: recipientEmail || 'gift@demo.lumina.market',
            addressLine1: 'Digital delivery',
            city: 'Austin',
            state: 'TX',
            postalCode: '78701',
            country: 'US',
          },
        }),
      });
      const data = await checkout.json().catch(() => ({}));
      if (!checkout.ok && !data.order && !data.orderId) {
        // Still complete a demo-only success path
        toast.success(`Demo gift card ($${amount.toFixed(2)}) issued`);
        router.push(`/checkout/success?gift=1&amount=${amount}`);
        return;
      }
      const orderId = data.order?.id ?? data.orderId ?? data.order_number;
      toast.success(`Demo gift card ($${amount.toFixed(2)}) issued`);
      router.push(`/checkout/success?orderId=${orderId ?? ''}&gift=1&amount=${amount}`);
    } catch (err: any) {
      toast.error(err.message || 'Could not complete demo gift card purchase');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <section className="text-white py-14" style={{ backgroundColor: BRAND_COLORS.header }}>
        <div className="container mx-auto px-4 max-w-3xl">
          <h1 className="text-3xl md:text-4xl font-bold mb-3">Gift Cards</h1>
          <p className="text-slate-300 text-lg">
            Send Lumina Market credit instantly. This is a demo checkout — no real payment is processed.
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 py-12 max-w-5xl grid gap-10 lg:grid-cols-2">
        <div className="rounded-2xl overflow-hidden border border-slate-100 shadow-sm bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={GIFT_CARD_IMAGE} alt="Lumina Market gift card" className="w-full h-64 object-cover" />
          <div className="p-6">
            <p className="text-sm text-slate-500">Selected amount</p>
            <p className="text-4xl font-bold text-slate-900">${amount.toFixed(2)}</p>
            <p className="mt-2 text-sm text-slate-500">Delivered by email in this demo. Redeemable across the catalog and bookable services.</p>
          </div>
        </div>

        <form onSubmit={handlePurchase} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-5">
          <div>
            <p className="text-sm font-medium text-slate-700 mb-2">Choose an amount</p>
            <div className="grid grid-cols-4 gap-2">
              {AMOUNTS.map((value) => (
                <button
                  type="button"
                  key={value}
                  onClick={() => setAmount(value)}
                  className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
                    amount === value
                      ? 'border-teal-600 bg-teal-50 text-teal-800'
                      : 'border-slate-200 text-slate-700 hover:border-teal-300'
                  }`}
                >
                  ${value}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Recipient name</span>
            <input
              required
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Recipient email</span>
            <input
              type="email"
              required
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Message (optional)</span>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              placeholder="Congratulations!"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-teal-600 text-white font-semibold py-3 hover:bg-teal-500 disabled:bg-teal-300"
          >
            {submitting ? 'Issuing gift card...' : `Buy $${amount.toFixed(2)} gift card (demo)`}
          </button>
        </form>
      </div>
    </main>
  );
}
