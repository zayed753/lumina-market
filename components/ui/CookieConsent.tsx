'use client';

import { useEffect, useState } from 'react';
import { Cookie, X, ChevronDown, ChevronUp } from 'lucide-react';

interface ConsentState {
    essential: boolean;
    analytics: boolean;
    marketing: boolean;
}

const STORAGE_KEY = 'cookie_consent';

export default function CookieConsent() {
    const [visible, setVisible] = useState(false);
    const [showDetails, setShowDetails] = useState(false);
    const [consent, setConsent] = useState<ConsentState>({
        essential: true,
        analytics: false,
        marketing: false,
    });

    useEffect(() => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (!stored) setVisible(true);
        } catch {
            setVisible(true);
        }
    }, []);

    useEffect(() => {
        if (visible) {
            document.body.style.paddingBottom = '12rem';
            return () => { document.body.style.paddingBottom = ''; };
        }
        document.body.style.paddingBottom = '';
        return undefined;
    }, [visible]);

    const save = (c: ConsentState) => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...c, ts: Date.now() }));
        } catch { }
        setVisible(false);
        // Fire consent log (non-blocking, best-effort)
        fetch('/api/gdpr/consent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(c),
        }).catch(() => { });
    };

    const acceptAll = () => save({ essential: true, analytics: true, marketing: true });
    const rejectAll = () => save({ essential: true, analytics: false, marketing: false });
    const saveCustom = () => save(consent);

    if (!visible) return null;

    return (
        <div
            role="dialog"
            aria-label="Cookie consent"
            className="fixed bottom-0 inset-x-0 z-[9999] p-3 sm:p-4 pointer-events-none"
        >
            <div className="max-w-2xl mx-auto rounded-2xl border border-gray-200 bg-white shadow-xl pointer-events-auto">
                <div className="flex items-start justify-between p-5 pb-3">
                    <div className="flex items-center gap-2">
                        <Cookie className="w-5 h-5 text-amber-500 flex-shrink-0" />
                        <h2 className="font-semibold text-gray-900 text-sm">We use cookies</h2>
                    </div>
                    <button
                        onClick={rejectAll}
                        aria-label="Reject all and close"
                        className="text-gray-400 hover:text-gray-600 ml-2"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="px-5 pb-3">
                    <p className="text-sm text-gray-600">
                        We use cookies to improve your experience, analyse site traffic, and personalise content.
                        You can choose which categories to allow.{' '}
                        <a href="/privacy" className="text-indigo-600 hover:underline text-xs">Privacy Policy</a>
                    </p>

                    <button
                        onClick={() => setShowDetails(d => !d)}
                        className="flex items-center gap-1 text-xs text-indigo-600 hover:underline mt-2"
                    >
                        {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        {showDetails ? 'Hide details' : 'Manage preferences'}
                    </button>

                    {showDetails && (
                        <div className="mt-3 space-y-2 border-t border-gray-100 pt-3">
                            {[
                                { key: 'essential', label: 'Essential', desc: 'Required for the site to work (login, cart). Cannot be disabled.', disabled: true },
                                { key: 'analytics', label: 'Analytics', desc: 'Help us understand how visitors use the site (anonymous).', disabled: false },
                                { key: 'marketing', label: 'Marketing', desc: 'Personalised ads and promotions based on your interests.', disabled: false },
                            ].map(item => (
                                <div key={item.key} className="flex items-start gap-3">
                                    <button
                                        role="switch"
                                        aria-checked={consent[item.key as keyof ConsentState]}
                                        disabled={item.disabled}
                                        onClick={() => !item.disabled && setConsent(c => ({ ...c, [item.key]: !c[item.key as keyof ConsentState] }))}
                                        className={`relative mt-0.5 inline-flex h-5 w-9 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none ${item.disabled ? 'cursor-not-allowed opacity-60' : ''
                                            } ${consent[item.key as keyof ConsentState] ? 'bg-indigo-600' : 'bg-gray-200'}`}
                                    >
                                        <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${consent[item.key as keyof ConsentState] ? 'translate-x-4' : 'translate-x-1'
                                            }`} />
                                    </button>
                                    <div>
                                        <p className="text-xs font-medium text-gray-800">{item.label}</p>
                                        <p className="text-xs text-gray-500">{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex flex-wrap gap-2 px-5 pb-5 pt-2">
                    {showDetails ? (
                        <button onClick={saveCustom} className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700">
                            Save Preferences
                        </button>
                    ) : (
                        <button onClick={acceptAll} className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700">
                            Accept All
                        </button>
                    )}
                    <button onClick={rejectAll} className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50">
                        Reject Non-Essential
                    </button>
                </div>
            </div>
        </div>
    );
}
