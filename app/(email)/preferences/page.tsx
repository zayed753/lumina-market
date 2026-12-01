'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Mail } from 'lucide-react';

type Prefs = {
    email_orders: boolean;
    email_promotions: boolean;
    email_reviews: boolean;
    email_loyalty: boolean;
    email_support: boolean;
};

const defaults: Prefs = {
    email_orders: true,
    email_promotions: true,
    email_reviews: true,
    email_loyalty: true,
    email_support: true,
};

const items = [
    { key: 'email_orders', label: 'Order updates', desc: 'Shipping, delivery, and status changes' },
    { key: 'email_promotions', label: 'Promotions & offers', desc: 'Coupons, flash sales, and discounts' },
    { key: 'email_reviews', label: 'Review replies', desc: 'When a seller responds to your review' },
    { key: 'email_loyalty', label: 'Loyalty milestones', desc: 'Points earned, tier upgrades' },
    { key: 'email_support', label: 'Support replies', desc: 'Responses to your support tickets' },
];

function PreferencesForm() {
    const searchParams = useSearchParams();
    const emailParam = searchParams.get('email') ?? '';
    const [prefs, setPrefs] = useState<Prefs>(defaults);
    const [loaded, setLoaded] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [unsubscribed, setUnsubscribed] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        // If logged in, fetch real prefs
        fetch('/api/account/notification-preferences')
            .then(r => r.json())
            .then(d => {
                if (d.preferences) setPrefs({ ...defaults, ...d.preferences });
            })
            .catch(() => { })
            .finally(() => setLoaded(true));
    }, []);

    const toggle = (key: keyof Prefs) => setPrefs(p => ({ ...p, [key]: !p[key] }));

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setError('');
        const res = await fetch('/api/account/notification-preferences', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(prefs),
        });
        const data = await res.json();
        setSaving(false);
        if (!res.ok) { setError(data.error ?? 'Failed to save'); return; }
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    const handleUnsubscribeAll = async () => {
        setSaving(true);
        const res = await fetch('/api/account/unsubscribe-all', { method: 'POST' });
        setSaving(false);
        if (res.ok) { setUnsubscribed(true); setPrefs(p => ({ ...p, email_promotions: false, email_reviews: false, email_loyalty: false })); }
    };

    if (unsubscribed) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
                <div className="max-w-md w-full bg-white rounded-2xl shadow-md p-8 text-center">
                    <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
                    <h1 className="text-2xl font-bold mb-2">Unsubscribed from all</h1>
                    <p className="text-gray-600 mb-6">You will only receive essential transactional emails (order updates, support replies).</p>
                    <a href="/" className="inline-block bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 text-sm">Return to Home</a>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
            <div className="max-w-lg w-full bg-white rounded-2xl shadow-md overflow-hidden">
                <div className="bg-indigo-600 px-6 py-5 flex items-center gap-3">
                    <Mail className="w-6 h-6 text-white" />
                    <div>
                        <h1 className="text-xl font-bold text-white">Email Preferences</h1>
                        {emailParam && <p className="text-indigo-200 text-sm">{emailParam}</p>}
                    </div>
                </div>

                {error && (
                    <div className="mx-6 mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
                )}

                <form onSubmit={handleSave} className="p-6 space-y-4">
                    {items.map(item => (
                        <div key={item.key} className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-900">{item.label}</p>
                                <p className="text-xs text-gray-400">{item.desc}</p>
                            </div>
                            <button
                                type="button"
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

                    <div className="pt-2 flex flex-wrap gap-2">
                        <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
                            {saving ? 'Saving...' : saved ? '✓ Saved' : 'Save Preferences'}
                        </button>
                        <button
                            type="button"
                            onClick={handleUnsubscribeAll}
                            disabled={saving}
                            className="rounded-lg border border-gray-300 px-5 py-2 text-sm text-gray-600 hover:bg-gray-50"
                        >
                            Unsubscribe from all
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function PreferencesPage() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
            <PreferencesForm />
        </Suspense>
    );
}
