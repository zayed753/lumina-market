import { requireSeller } from '@/lib/utils/auth';
import { getSellerEarningsSummary } from '@/lib/utils/seller';
import { NextResponse } from 'next/server';

export async function GET() {
  let user;
  try {
    user = await requireSeller();
  } catch {
    return NextResponse.json({ error: 'Seller access required' }, { status: 403 });
  }

  try {
    const summary = await getSellerEarningsSummary(user.id);
    return NextResponse.json(summary);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
