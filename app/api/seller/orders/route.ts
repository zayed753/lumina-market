import { requireSeller } from '@/lib/utils/auth';
import { getSellerOrders } from '@/lib/utils/seller';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  let user;
  try {
    user = await requireSeller();
  } catch {
    return NextResponse.json({ error: 'Seller access required' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  const status = searchParams.get('status') || '';

  try {
    const result = await getSellerOrders(user.id, { page, limit, status });
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
