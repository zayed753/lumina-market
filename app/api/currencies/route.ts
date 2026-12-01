import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getCurrencyStatePayload } from '@/lib/payments/currency-server';
import { sanitizeCurrency } from '@/lib/payments/currency';

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const currencyState = await getCurrencyStatePayload(user?.id);

  return NextResponse.json({ currencyState });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const body = await request.json();
  const currency = sanitizeCurrency(body?.currency);

  if (user?.id) {
    await (supabase as any)
      .from('profiles')
      .update({
        preferred_currency: currency,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id);
  }

  const currencyState = await getCurrencyStatePayload(user?.id);
  const response = NextResponse.json({ currencyState });

  response.cookies.set('preferred_currency', currency, {
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    httpOnly: false,
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });

  return response;
}
