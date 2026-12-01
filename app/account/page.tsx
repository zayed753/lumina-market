'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
    User, Package, Heart, Star, CreditCard, ShieldCheck,
    Bell, Ticket, ArrowRight, Settings
} from 'lucide-react';

interface AccountSummary {
    profile: {
        full_name: string;
        email: string;
        avatar_url: string | null;
        phone: string | null;
    } | null;
    recentOrders: Array<{
        id: string;
        order_number: string | null;
        status: string;
        payment_status: string;
        total_amount: number;
        base_currency: string;
        created_at: string;
    }>;
    wishlistCount: number;
    loyalty: { points_balance: number; lifetime_earned: number; tier: string };
    storeCredit: number;
}

const statusColors: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-700',
    processing: 'bg-blue-100 text-blue-700',
    shipped: 'bg-indigo-100 text-indigo-700',
    delivered: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-700',
};

const tierLabels: Record<string, { label: string; color: string }> = {
    bronze: { label: 'Bronze', color: 'text-amber-700' },
    silver: { label: 'Silver', color: 'text-gray-500' },
    gold: { label: 'Gold', color: 'text-yellow-500' },
    platinum: { label: 'Platinum', color: 'text-indigo-600' },
};

export default function AccountPage() {
    const [data, setData] = useState<AccountSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetch('/api/account/summary')
            .then(r => r.json())
            .then(d => {
                if (d.error) setError(d.error);
                else setData(d);
            })
            .catch(e => setError(e.message))
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return <div className="max-w-5xl mx-auto px-4 py-10 text-gray-500">Loading your account...</div>;
    }

    const tier = tierLabels[data?.loyalty?.tier ?? 'bronze'] ?? tierLabels.bronze;

    return (
        <div className="max-w-5xl mx-auto px-4 py-10 space-y-8">
            {/* Welcome header */}
            <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-indigo-100 flex items-center justify-center overflow-hidden">
                    {data?.profile?.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={data.profile.avatar_url} alt={data.profile.full_name} className="w-full h-full object-cover" />
                    ) : (
                        <User className="w-7 h-7 text-indigo-500" />
                    )}
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        Welcome back{data?.profile?.full_name ? `, ${data.profile.full_name.split(' ')[0]}` : ''}!
                    </h1>
                    <p className="text-sm text-gray-500">{data?.profile?.email}</p>
                </div>
                <Link href="/account/profile" className="ml-auto flex items-center gap-1.5 text-sm text-indigo-600 hover:underline">
                    <Settings className="w-4 h-4" /> Edit Profile
                </Link>
            </div>

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
            )}

            {/* Stats grid */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <StatCard
                    icon={<Star className="w-5 h-5 text-yellow-500" />}
                    label="Reward Points"
                    value={data?.loyalty?.points_balance?.toLocaleString() ?? '0'}
                    sub={<span className={`text-xs font-semibold ${tier.color}`}>{tier.label} Member</span>}
                    href="/account/rewards"
                />
                <StatCard
                    icon={<Heart className="w-5 h-5 text-rose-500" />}
                    label="Wishlist"
                    value={String(data?.wishlistCount ?? 0)}
                    sub="saved items"
                    href="/account/wishlist"
                />
                <StatCard
                    icon={<CreditCard className="w-5 h-5 text-emerald-500" />}
                    label="Store Credit"
                    value={`$${(data?.storeCredit ?? 0).toFixed(2)}`}
                    sub="available balance"
                    href="/account/store-credit"
                />
                <StatCard
                    icon={<Package className="w-5 h-5 text-indigo-500" />}
                    label="Orders"
                    value={String(data?.recentOrders?.length ?? 0)}
                    sub="recent"
                    href="/account/orders"
                />
            </div>

            {/* Recent orders */}
            <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                    <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                        <Package className="w-4 h-4 text-indigo-500" /> Recent Orders
                    </h2>
                    <Link href="/account/orders" className="text-sm text-indigo-600 hover:underline flex items-center gap-1">
                        View all <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                </div>
                {!data?.recentOrders?.length ? (
                    <div className="px-5 py-10 text-center text-sm text-gray-400">No orders yet.</div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {data.recentOrders.map((order) => (
                            <div key={order.id} className="flex items-center justify-between px-5 py-3 text-sm">
                                <div>
                                    <p className="font-medium text-gray-900">#{order.order_number ?? order.id.slice(0, 8).toUpperCase()}</p>
                                    <p className="text-gray-400">{new Date(order.created_at).toLocaleDateString()}</p>
                                </div>
                                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[order.status] ?? 'bg-gray-100 text-gray-600'}`}>
                                    {order.status}
                                </span>
                                <p className="font-semibold text-gray-800">{order.base_currency} {order.total_amount.toFixed(2)}</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Quick links */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                    { href: '/account/addresses', label: 'Address Book', icon: <User className="w-4 h-4" /> },
                    { href: '/account/returns', label: 'Returns', icon: <Package className="w-4 h-4" /> },
                    { href: '/account/support', label: 'Support', icon: <Ticket className="w-4 h-4" /> },
                    { href: '/account/subscriptions', label: 'Subscriptions', icon: <CreditCard className="w-4 h-4" /> },
                    { href: '/account/notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
                    { href: '/account/security', label: 'Security (2FA)', icon: <ShieldCheck className="w-4 h-4" /> },
                    { href: '/account/store-credit', label: 'Store Credit', icon: <CreditCard className="w-4 h-4" /> },
                ].map((link) => (
                    <Link key={link.href} href={link.href} className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 hover:bg-indigo-50 hover:border-indigo-200 transition-colors">
                        {link.icon} {link.label}
                    </Link>
                ))}
            </div>
        </div>
    );
}

function StatCard({
    icon, label, value, sub, href,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
    sub: React.ReactNode;
    href: string;
}) {
    return (
        <Link href={href} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-2 mb-2">{icon}<span className="text-xs text-gray-500">{label}</span></div>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <div className="text-xs text-gray-400 mt-0.5">{sub}</div>
        </Link>
    );
}
