import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/utils/auth';
import { updateOrderStatus, getOrderWithDetails, OrderStatus } from '@/lib/utils/order';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await req.json();
    const { status, notes } = body;
    if (!status) return NextResponse.json({ error: 'Status is required' }, { status: 400 });
    const validStatuses: OrderStatus[] = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];
    if (!validStatuses.includes(status)) return NextResponse.json({ error: 'Invalid status value' }, { status: 400 });
    const updatedOrder = await updateOrderStatus(id, status, notes);
    const orderDetails = await getOrderWithDetails(id);
    return NextResponse.json({ message: 'Order status updated successfully', order: orderDetails || updatedOrder });
  } catch (error: any) {
    console.error('Order status update error:', error);
    if (error.message === 'Unauthorized' || error.message === 'Admin access required') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (error.message.startsWith('Cannot transition')) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: error.message || 'Failed to update order status' }, { status: 500 });
  }
}