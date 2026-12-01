import { requireSeller } from '@/lib/utils/auth';
import { getSellerPayouts } from '@/lib/utils/seller';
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

  try {
    const result = await getSellerPayouts(user.id, { page, limit });
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
