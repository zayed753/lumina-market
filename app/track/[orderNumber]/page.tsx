'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Package, Truck, CheckCircle, Clock, XCircle, MapPin, Hash } from 'lucide-react';

interface TrackingEvent {
    id: string;
    status: string;
    location: string | null;
    description: string;
    occurred_at: string;
}

interface OrderData {
    order_number: string;
    status: string;
    carrier: string | null;
    tracking_number: string | null;
    tracking_url: string | null;
    estimated_delivery: string | null;
    created_at: string;
    shipping_address: Record<string, string>;
    items: Array<{ name: string; quantity: number; price: number; image: string | null }>;
    tracking_events: TrackingEvent[];
}

const statusConfig: Record<string, { icon: React.ElementType; color: string; label: string }> = {
    pending: { icon: Clock, color: 'text-yellow-600 bg-yellow-50', label: 'Pending' },
    processing: { icon: Package, color: 'text-blue-600 bg-blue-50', label: 'Processing' },
    shipped: { icon: Truck, color: 'text-indigo-600 bg-indigo-50', label: 'Shipped' },
    delivered: { icon: CheckCircle, color: 'text-green-600 bg-green-50', label: 'Delivered' },
    cancelled: { icon: XCircle, color: 'text-red-600 bg-red-50', label: 'Cancelled' },
};

const orderStatuses = ['pending', 'processing', 'shipped', 'delivered'];

export default function TrackOrderPage() {
    const params = useParams();
    const orderNumber = params.orderNumber as string;
    const [order, setOrder] = useState<OrderData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!orderNumber) return;
        fetch(`/api/orders/track/${orderNumber}`)
            .then(r => r.json())
            .then(d => {
                if (d.error) setError(d.error);
                else setOrder(d.order);
            })
            .catch(() => setError('Failed to load tracking information'))
            .finally(() => setLoading(false));
    }, [orderNumber]);

    if (loading) {
        return (
            <div className="max-w-2xl mx-auto px-4 py-20 text-center text-gray-500">
                Loading tracking info...
            </div>
        );
    }

    if (error || !order) {
        return (
            <div className="max-w-2xl mx-auto px-4 py-20 text-center">
                <Package className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                <h1 className="text-2xl font-bold text-gray-800 mb-2">Order Not Found</h1>
                <p className="text-gray-500">{error || 'No order found with this tracking number.'}</p>
            </div>
        );
    }

    const cfg = statusConfig[order.status] ?? statusConfig.pending;
    const StatusIcon = cfg.icon;
    const currentStep = orderStatuses.indexOf(order.status);

    return (
        <div className="max-w-3xl mx-auto px-4 py-10 space-y-8">
            {/* Header */}
            <div className="text-center">
                <h1 className="text-3xl font-bold text-gray-900">Track Your Order</h1>
                <p className="text-gray-500 mt-1">Order #{order.order_number}</p>
            </div>

            {/* Status card */}
            <div className={`rounded-2xl p-6 flex items-center gap-4 ${cfg.color}`}>
                <StatusIcon className="w-10 h-10 flex-shrink-0" />
                <div>
                    <p className="font-semibold text-lg">{cfg.label}</p>
                    {order.estimated_delivery && (
                        <p className="text-sm mt-0.5">
                            Estimated delivery: {new Date(order.estimated_delivery).toLocaleDateString()}
                        </p>
                    )}
                </div>
            </div>

            {/* Progress stepper */}
            {order.status !== 'cancelled' && (
                <div className="flex items-center justify-between">
                    {orderStatuses.map((s, i) => {
                        const done = i <= currentStep;
                        const sCfg = statusConfig[s];
                        const SIcon = sCfg.icon;
                        return (
                            <div key={s} className="flex-1 flex flex-col items-center relative">
                                {i < orderStatuses.length - 1 && (
                                    <div
                                        className={`absolute top-4 left-1/2 w-full h-0.5 ${done && i < currentStep ? 'bg-indigo-500' : 'bg-gray-200'
                                            }`}
                                    />
                                )}
                                <div
                                    className={`w-8 h-8 rounded-full flex items-center justify-center z-10 ${done ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-400'
                                        }`}
                                >
                                    <SIcon className="w-4 h-4" />
                                </div>
                                <p className={`text-xs mt-1 font-medium ${done ? 'text-indigo-600' : 'text-gray-400'}`}>
                                    {sCfg.label}
                                </p>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Carrier info */}
            {order.carrier && (
                <div className="rounded-xl border border-gray-200 p-4 flex items-center gap-4 bg-white">
                    <Truck className="w-6 h-6 text-indigo-500" />
                    <div className="flex-1">
                        <p className="font-medium text-gray-800">{order.carrier}</p>
                        {order.tracking_number && (
                            <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
                                <Hash className="w-3.5 h-3.5" /> {order.tracking_number}
                            </p>
                        )}
                    </div>
                    {order.tracking_url && (
                        <a
                            href={order.tracking_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-indigo-600 hover:underline"
                        >
                            Track on carrier →
                        </a>
                    )}
                </div>
            )}

            {/* Tracking events */}
            {order.tracking_events.length > 0 && (
                <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
                    <div className="px-5 py-4 border-b border-gray-100">
                        <h2 className="font-semibold text-gray-800">Tracking History</h2>
                    </div>
                    <ul className="divide-y divide-gray-100">
                        {order.tracking_events.map((ev) => (
                            <li key={ev.id} className="px-5 py-3 flex gap-4 items-start">
                                <div className="w-2 h-2 rounded-full bg-indigo-400 mt-2 flex-shrink-0" />
                                <div className="flex-1">
                                    <p className="text-sm font-medium text-gray-800">{ev.description}</p>
                                    {ev.location && (
                                        <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                                            <MapPin className="w-3 h-3" /> {ev.location}
                                        </p>
                                    )}
                                </div>
                                <p className="text-xs text-gray-400 flex-shrink-0">
                                    {new Date(ev.occurred_at).toLocaleDateString()} {new Date(ev.occurred_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Order items */}
            <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100">
                    <h2 className="font-semibold text-gray-800">Items in This Order</h2>
                </div>
                <ul className="divide-y divide-gray-100">
                    {order.items.map((item, i) => (
                        <li key={i} className="px-5 py-3 flex items-center gap-4">
                            {item.image && (
                                <img src={item.image} alt={item.name} className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />
                            )}
                            <div className="flex-1">
                                <p className="text-sm font-medium text-gray-800">{item.name}</p>
                                <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                            </div>
                            <p className="text-sm font-medium text-gray-700">${(item.price * item.quantity).toFixed(2)}</p>
                        </li>
                    ))}
                </ul>
            </div>

            {/* Delivery address */}
            {order.shipping_address && (
                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <h2 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-indigo-500" /> Delivery Address
                    </h2>
                    <p className="text-sm text-gray-600">
                        {order.shipping_address.fullName || `${order.shipping_address.firstName ?? ''} ${order.shipping_address.lastName ?? ''}`.trim()}
                        <br />
                        {order.shipping_address.addressLine1}
                        {order.shipping_address.addressLine2 && <>, {order.shipping_address.addressLine2}</>}
                        <br />
                        {order.shipping_address.city}, {order.shipping_address.state} {order.shipping_address.postalCode ?? order.shipping_address.zip}
                        <br />
                        {order.shipping_address.country}
                    </p>
                </div>
            )}
        </div>
    );
}
