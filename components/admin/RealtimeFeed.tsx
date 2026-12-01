'use client';

import { useEffect, useRef, useState } from 'react';
import { isDemoModeClient } from '@/lib/demo/isDemoMode';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';

interface RealtimeOrder {
    id: string;
    order_number: string;
    customer_name: string;
    customer_email: string;
    total: number;
    status: string;
    payment_status: string;
    created_at: string;
    isNew?: boolean;
}

const STATUS_COLORS: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    processing: 'bg-blue-100 text-blue-800',
    shipped: 'bg-indigo-100 text-indigo-800',
    delivered: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800',
    refunded: 'bg-gray-100 text-gray-700',
};

interface Props {
    initialOrders: RealtimeOrder[];
}

export function AdminRealtimeFeed({ initialOrders }: Props) {
    const [orders, setOrders] = useState<RealtimeOrder[]>(initialOrders);
    const [connected, setConnected] = useState(false);
    const supabase = useRef<ReturnType<typeof createClient> | null>(null);

    useEffect(() => {
        if (isDemoModeClient()) {
            setConnected(true);
            return;
        }
        supabase.current = createClient();
        const channel = supabase.current
            .channel('admin-orders-feed')
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'orders',
                },
                (payload) => {
                    const newOrder: RealtimeOrder = {
                        id: payload.new.id,
                        order_number: payload.new.order_number,
                        customer_name: payload.new.customer_name,
                        customer_email: payload.new.customer_email,
                        total: payload.new.total,
                        status: payload.new.status,
                        payment_status: payload.new.payment_status,
                        created_at: payload.new.created_at,
                        isNew: true,
                    };
                    setOrders((prev) => {
                        const updated = [newOrder, ...prev].slice(0, 10);
                        return updated;
                    });
                    // Clear "new" highlight after 3 seconds
                    setTimeout(() => {
                        setOrders((prev) =>
                            prev.map((o) => (o.id === newOrder.id ? { ...o, isNew: false } : o))
                        );
                    }, 3000);
                }
            )
            .subscribe((status) => {
                setConnected(status === 'SUBSCRIBED');
            });

        return () => {
            supabase.current.removeChannel(channel);
        };
    }, []);

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-6">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <h2 className="font-semibold text-gray-900">Recent Orders</h2>
                    <span className="flex items-center gap-1 text-xs font-medium" title={connected ? 'Live updates active' : 'Connecting...'}>
                        <span className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-green-500 animate-pulse' : 'bg-yellow-400'}`} />
                        <span className={connected ? 'text-green-600' : 'text-yellow-600'}>
                            {isDemoModeClient() ? 'Demo' : connected ? 'Live' : 'Connecting...'}
                        </span>
                    </span>
                </div>
                <Link href="/admin/orders" className="text-sm text-indigo-600 hover:underline">
                    View all →
                </Link>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-gray-100">
                            <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Order</th>
                            <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Customer</th>
                            <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Total</th>
                            <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Status</th>
                            <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Date</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {orders.map((order) => (
                            <tr
                                key={order.id}
                                className={`transition-colors ${order.isNew ? 'bg-indigo-50' : 'hover:bg-gray-50'}`}
                            >
                                <td className="px-5 py-3 font-mono text-xs text-indigo-600">
                                    <Link href="/admin/orders">#{order.order_number}</Link>
                                    {order.isNew && (
                                        <span className="ml-2 inline-flex px-1.5 py-0.5 bg-indigo-600 text-white text-xs rounded-full">New</span>
                                    )}
                                </td>
                                <td className="px-5 py-3">
                                    <div className="font-medium">{order.customer_name}</div>
                                    <div className="text-xs text-gray-400">{order.customer_email}</div>
                                </td>
                                <td className="px-5 py-3 font-semibold">${order.total.toFixed(2)}</td>
                                <td className="px-5 py-3">
                                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[order.status] ?? 'bg-gray-100 text-gray-700'}`}>
                                        {order.status}
                                    </span>
                                </td>
                                <td className="px-5 py-3 text-gray-400 text-xs">
                                    {new Date(order.created_at).toLocaleDateString()}
                                </td>
                            </tr>
                        ))}
                        {orders.length === 0 && (
                            <tr>
                                <td colSpan={5} className="px-5 py-8 text-center text-gray-400">
                                    No orders yet
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
