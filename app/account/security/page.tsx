'use client';

import { useEffect, useState } from 'react';
import { ShieldCheck, Smartphone, Key, AlertTriangle, CheckCircle2, Copy, RefreshCw } from 'lucide-react';

interface Factor {
    id: string;
    status: 'verified' | 'unverified';
    factor_type: string;
    friendly_name?: string;
}

type Step = 'idle' | 'setup' | 'verify' | 'backup-codes';

export default function SecurityPage() {
    const [factors, setFactors] = useState<Factor[]>([]);
    const [totpEnabled, setTotpEnabled] = useState(false);
    const [loading, setLoading] = useState(true);
    const [step, setStep] = useState<Step>('idle');
    const [enrollData, setEnrollData] = useState<{ factorId: string; qrCode: string; secret: string } | null>(null);
    const [verifyCode, setVerifyCode] = useState('');
    const [backupCodes, setBackupCodes] = useState<string[]>([]);
    const [error, setError] = useState('');
    const [actionLoading, setActionLoading] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => { loadFactors(); }, []);

    async function loadFactors() {
        setLoading(true);
        const res = await fetch('/api/auth/2fa/unenroll');
        const data = await res.json();
        setFactors(data.factors ?? []);
        setTotpEnabled(data.totpEnabled ?? false);
        setLoading(false);
    }

    async function startEnroll() {
        setError('');
        setActionLoading(true);
        const res = await fetch('/api/auth/2fa/enroll', { method: 'POST' });
        const data = await res.json();
        setActionLoading(false);
        if (!res.ok) { setError(data.error); return; }
        setEnrollData({ factorId: data.factorId, qrCode: data.qrCode, secret: data.secret });
        setStep('setup');
    }

    async function submitVerify() {
        if (!enrollData) return;
        setError('');
        setActionLoading(true);
        const res = await fetch('/api/auth/2fa/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ factorId: enrollData.factorId, code: verifyCode }),
        });
        const data = await res.json();
        setActionLoading(false);
        if (!res.ok) { setError(data.error); return; }
        setBackupCodes(data.backupCodes ?? []);
        setStep('backup-codes');
        loadFactors();
    }

    async function handleUnenroll(factorId: string) {
        if (!confirm('Disable two-factor authentication? This will reduce your account security.')) return;
        setError('');
        setActionLoading(true);
        const res = await fetch('/api/auth/2fa/unenroll', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ factorId }),
        });
        const data = await res.json();
        setActionLoading(false);
        if (!res.ok) { setError(data.error); return; }
        loadFactors();
        setStep('idle');
    }

    async function regenerateBackupCodes() {
        if (!confirm('This will invalidate all existing backup codes. Continue?')) return;
        setActionLoading(true);
        const res = await fetch('/api/auth/2fa/backup-codes', { method: 'POST' });
        const data = await res.json();
        setActionLoading(false);
        if (!res.ok) { setError(data.error); return; }
        setBackupCodes(data.backupCodes ?? []);
        setStep('backup-codes');
    }

    function copyBackupCodes() {
        navigator.clipboard.writeText(backupCodes.join('\n'));
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    if (loading) {
        return <div className="max-w-2xl mx-auto px-4 py-10 text-gray-500">Loading security settings...</div>;
    }

    return (
        <div className="max-w-2xl mx-auto px-4 py-10 space-y-8">
            {/* Header */}
            <div className="flex items-center gap-3">
                <ShieldCheck className="w-7 h-7 text-indigo-600" />
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Security Settings</h1>
                    <p className="text-sm text-gray-500">Manage two-factor authentication and account security.</p>
                </div>
            </div>

            {error && (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    {error}
                </div>
            )}

            {/* 2FA Status Card */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                        <Smartphone className="w-5 h-5 text-gray-600" />
                        <div>
                            <p className="font-semibold text-gray-900">Two-Factor Authentication (2FA)</p>
                            <p className="text-sm text-gray-500 mt-0.5">
                                {totpEnabled
                                    ? 'Your account is protected with an authenticator app.'
                                    : 'Add an extra layer of security to your account.'}
                            </p>
                        </div>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${totpEnabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                        {totpEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                    {!totpEnabled && step === 'idle' && (
                        <button
                            onClick={startEnroll}
                            disabled={actionLoading}
                            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                            {actionLoading ? 'Starting...' : 'Enable 2FA'}
                        </button>
                    )}
                    {totpEnabled && (
                        <>
                            <button
                                onClick={regenerateBackupCodes}
                                disabled={actionLoading}
                                className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                            >
                                <RefreshCw className="w-3.5 h-3.5" /> Regenerate Backup Codes
                            </button>
                            {factors.filter(f => f.status === 'verified').map(f => (
                                <button
                                    key={f.id}
                                    onClick={() => handleUnenroll(f.id)}
                                    disabled={actionLoading}
                                    className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                                >
                                    Disable 2FA
                                </button>
                            ))}
                        </>
                    )}
                </div>
            </div>

            {/* Setup Step — QR Code */}
            {step === 'setup' && enrollData && (
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-6 space-y-4">
                    <p className="font-semibold text-indigo-900">Step 1: Scan QR Code</p>
                    <p className="text-sm text-indigo-700">Open your authenticator app (Google Authenticator, Authy, etc.) and scan the code below.</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={enrollData.qrCode} alt="2FA QR Code" className="w-48 h-48 border border-indigo-200 rounded-lg bg-white p-2" />
                    <p className="text-xs text-indigo-600">
                        Can't scan? Enter this secret manually: <code className="bg-white px-2 py-0.5 rounded font-mono tracking-widest">{enrollData.secret}</code>
                    </p>
                    <div className="pt-2">
                        <p className="font-semibold text-indigo-900 text-sm mb-2">Step 2: Enter the 6-digit code from your app</p>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                value={verifyCode}
                                onChange={e => setVerifyCode(e.target.value.replace(/\D/g, ''))}
                                placeholder="000000"
                                className="w-32 border border-indigo-300 rounded-lg px-3 py-2 text-center font-mono text-lg tracking-widest focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                            <button
                                onClick={submitVerify}
                                disabled={verifyCode.length !== 6 || actionLoading}
                                className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {actionLoading ? 'Verifying...' : 'Verify & Enable'}
                            </button>
                            <button onClick={() => { setStep('idle'); setEnrollData(null); setVerifyCode(''); }} className="rounded-lg border px-4 py-2 text-sm text-gray-600 hover:bg-gray-50">
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Backup Codes */}
            {step === 'backup-codes' && backupCodes.length > 0 && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 space-y-4">
                    <div className="flex items-center gap-2">
                        <Key className="w-5 h-5 text-amber-700" />
                        <p className="font-semibold text-amber-900">Save Your Backup Codes</p>
                    </div>
                    <p className="text-sm text-amber-800">
                        Store these codes in a safe place. Each code can only be used once if you lose access to your authenticator app.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                        {backupCodes.map((code) => (
                            <code key={code} className="rounded bg-white border border-amber-200 px-3 py-1.5 text-sm font-mono tracking-widest text-center">
                                {code}
                            </code>
                        ))}
                    </div>
                    <div className="flex gap-2">
                        <button onClick={copyBackupCodes} className="flex items-center gap-1.5 rounded-lg border border-amber-300 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-100">
                            {copied ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                            {copied ? 'Copied!' : 'Copy All'}
                        </button>
                        <button onClick={() => setStep('idle')} className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700">
                            I've Saved My Codes
                        </button>
                    </div>
                </div>
            )}

            {/* Social / OAuth info */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <p className="font-semibold text-gray-900 mb-1">Connected Sign-In Methods</p>
                <p className="text-sm text-gray-500">Sign in with Google is available on the login page. Your account is automatically linked when you use the same email address.</p>
            </div>
        </div>
    );
}
