import { requireSeller } from '@/lib/utils/auth';
import { getSellerDashboardStats } from '@/lib/utils/seller';
import { NextResponse } from 'next/server';

export async function GET() {
  let user;
  try {
    user = await requireSeller();
  } catch {
    return NextResponse.json({ error: 'Seller access required' }, { status: 403 });
  }

  try {
    const stats = await getSellerDashboardStats(user.id);
    return NextResponse.json(stats);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
