'use client';

import { useEffect, useState } from 'react';
import { Bell, Mail, Smartphone, MessageSquare, Save, CheckCircle2 } from 'lucide-react';

type Prefs = {
    email_orders: boolean;
    email_promotions: boolean;
    email_reviews: boolean;
    email_loyalty: boolean;
    email_support: boolean;
    push_orders: boolean;
    push_promotions: boolean;
    sms_orders: boolean;
    sms_promotions: boolean;
};

const defaults: Prefs = {
    email_orders: true,
    email_promotions: true,
    email_reviews: true,
    email_loyalty: true,
    email_support: true,
    push_orders: false,
    push_promotions: false,
    sms_orders: false,
    sms_promotions: false,
};

const sections = [
    {
        key: 'email',
        label: 'Email Notifications',
        icon: <Mail className="w-4 h-4 text-indigo-500" />,
        items: [
            { key: 'email_orders', label: 'Order updates', desc: 'Shipping, delivery, and status changes' },
            { key: 'email_promotions', label: 'Promotions & offers', desc: 'Coupons, flash sales, and discounts' },
            { key: 'email_reviews', label: 'Review replies', desc: 'When a seller responds to your review' },
            { key: 'email_loyalty', label: 'Loyalty milestones', desc: 'Points earned and tier upgrades' },
            { key: 'email_support', label: 'Support tickets', desc: 'Replies to your support requests' },
        ],
    },
    {
        key: 'push',
        label: 'Push Notifications',
        icon: <Bell className="w-4 h-4 text-indigo-500" />,
        items: [
            { key: 'push_orders', label: 'Order updates', desc: 'Real-time shipping and delivery alerts' },
            { key: 'push_promotions', label: 'Flash sales', desc: 'Time-limited deals and restocks' },
        ],
    },
    {
        key: 'sms',
        label: 'SMS Notifications',
        icon: <MessageSquare className="w-4 h-4 text-indigo-500" />,
        items: [
            { key: 'sms_orders', label: 'Order updates', desc: 'SMS alerts for order status changes' },
            { key: 'sms_promotions', label: 'Promotions', desc: 'Exclusive SMS-only offers' },
        ],
    },
];

export default function NotificationsPreferencesPage() {
    const [prefs, setPrefs] = useState<Prefs>(defaults);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        fetch('/api/account/notification-preferences')
            .then(r => r.json())
            .then(d => {
                if (d.preferences) setPrefs({ ...defaults, ...d.preferences });
            })
            .finally(() => setLoading(false));
    }, []);

    const toggle = (key: keyof Prefs) => {
        setPrefs(p => ({ ...p, [key]: !p[key] }));
        setSaved(false);
    };

    const handleSave = async () => {
        setSaving(true);
        setError('');
        const res = await fetch('/api/account/notification-preferences', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(prefs),
        });
        const data = await res.json();
        setSaving(false);
        if (!res.ok) { setError(data.error); return; }
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    if (loading) {
        return <div className="max-w-2xl mx-auto px-4 py-10 text-gray-500">Loading preferences...</div>;
    }

    return (
        <div className="max-w-2xl mx-auto px-4 py-10 space-y-8">
            <div className="flex items-center gap-3">
                <Bell className="w-7 h-7 text-indigo-600" />
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Notification Preferences</h1>
                    <p className="text-sm text-gray-500">Choose how and when you'd like to be notified.</p>
                </div>
            </div>

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
            )}

            {sections.map(section => (
                <div key={section.key} className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                    <div className="flex items-center gap-2 px-5 py-3 bg-gray-50 border-b border-gray-100">
                        {section.icon}
                        <h2 className="font-semibold text-gray-800 text-sm">{section.label}</h2>
                    </div>
                    <div className="divide-y divide-gray-100">
                        {section.items.map(item => (
                            <div key={item.key} className="flex items-center justify-between px-5 py-4">
                                <div>
                                    <p className="text-sm font-medium text-gray-900">{item.label}</p>
                                    <p className="text-xs text-gray-400">{item.desc}</p>
                                </div>
                                <button
                                    role="switch"
                                    aria-checked={prefs[item.key as keyof Prefs]}
                                    onClick={() => toggle(item.key as keyof Prefs)}
                                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 ${prefs[item.key as keyof Prefs] ? 'bg-indigo-600' : 'bg-gray-200'
                                        }`}
                                >
                                    <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${prefs[item.key as keyof Prefs] ? 'translate-x-4' : 'translate-x-1'
                                        }`} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            ))}

            <div className="flex items-center gap-3">
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                    {saving ? 'Saving...' : <><Save className="w-4 h-4" /> Save Preferences</>}
                </button>
                {saved && (
                    <span className="flex items-center gap-1.5 text-sm text-green-600">
                        <CheckCircle2 className="w-4 h-4" /> Saved!
                    </span>
                )}
            </div>

            <div className="rounded-xl border border-gray-200 bg-gray-50 px-5 py-4 text-sm text-gray-500">
                Want to unsubscribe from all emails?{' '}
                <a href="/unsubscribe" className="text-indigo-600 hover:underline">Click here to unsubscribe</a>.
                Or manage email preferences:{' '}
                <a href="/preferences" className="text-indigo-600 hover:underline">Email preferences center</a>.
            </div>
        </div>
    );
}
