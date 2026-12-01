import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import { getCustomerStats } from '@/lib/utils/order';
import { createClient } from '@/lib/supabase/server';

// GET /api/admin/customers - Get all customers with stats
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const searchParams = req.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');
    const searchTerm = searchParams.get('searchTerm');

    const supabase = await createClient();

    let query = (supabase as any)
      .from('profiles')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (searchTerm) {
      query = query.or(`full_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`);
    }

    const { data: customers, error, count } = await query;

    if (error) {
      throw new Error('Failed to fetch customers');
    }

    // Get stats for each customer
    const customersWithStats = await Promise.all(
      (customers || []).map(async (customer: any) => {
        const stats = await getCustomerStats(customer.id);
        return {
          ...customer,
          stats,
        };
      })
    );

    return NextResponse.json({
      customers: customersWithStats,
      total: count || 0,
      limit,
      offset,
    });
  } catch (error: any) {
    console.error('Customers list error:', error);

    if (error.message === 'Unauthorized' || error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json(
      { error: error.message || 'Failed to get customers' },
      { status: 500 }
    );
  }
}
