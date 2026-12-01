'use client';

import { useDemo } from '@/components/demo/DemoProvider';

export default function SupportDemoTip() {
  const demo = useDemo();
  if (demo.user) {
    return (
      <p className="text-center text-sm text-slate-500 mt-10">
        You are signed in as <strong>{demo.user.full_name}</strong>. Open{' '}
        <a href="/account/orders" className="text-teal-700 hover:underline">orders</a>,{' '}
        <a href="/account/returns" className="text-teal-700 hover:underline">returns</a>, or{' '}
        <a href="/account/support" className="text-teal-700 hover:underline">support tickets</a> from your account.
      </p>
    );
  }
  return (
    <p className="text-center text-sm text-slate-500 mt-10">
      Demo tip: click <strong>Demo Customer</strong> in the header to access orders, returns, and support tickets.
    </p>
  );
}
