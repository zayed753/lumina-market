"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function SignupForm() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [fullName, setFullName] = useState("");
    const [accountType, setAccountType] = useState<"customer" | "seller">("customer");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [socialLoading, setSocialLoading] = useState(false);
    const [referralCode, setReferralCode] = useState("");
    const router = useRouter();
    const searchParams = useSearchParams();

    useEffect(() => {
        const ref = searchParams.get('ref');
        if (ref) setReferralCode(ref.toUpperCase());
        // Allow ?type=seller to pre-select seller signup
        const type = searchParams.get('type');
        if (type === 'seller') setAccountType('seller');
    }, [searchParams]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const res = await fetch("/api/auth/signup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password, fullName, referralCode: referralCode || undefined }),
            });

            const data = await res.json();

            if (!res.ok) {
                // If user already exists, guide them to log in
                const msg = data.error || "Failed to sign up";
                if (msg.toLowerCase().includes("already") || msg.toLowerCase().includes("registered") || msg.toLowerCase().includes("exists")) {
                    throw new Error("An account with this email already exists. Please log in instead.");
                }
                throw new Error(msg);
            }

            // If Supabase requires email confirmation (no session returned), show a message
            if (!data.session) {
                setError("Account created! Please check your email to confirm your account before logging in.");
                setLoading(false);
                return;
            }

            // Mark this browser session so SessionGuard doesn't force-logout on reload
            sessionStorage.setItem('sb_browser_session_active', '1');
            // Sellers go to onboarding; customers go to dashboard
            router.push(accountType === "seller" ? "/seller/onboarding" : "/account");
            router.refresh();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleSignUp = async () => {
        setSocialLoading(true);
        setError(null);
        try {
            const supabase = createClient();
            const { error: oauthError } = await supabase.auth.signInWithOAuth({
                provider: "google",
                options: {
                    redirectTo: `${window.location.origin}/api/auth/callback?next=/account`,
                },
            });
            if (oauthError) throw new Error(oauthError.message);
        } catch (err: any) {
            setError(err.message);
            setSocialLoading(false);
        }
    };

    return (
        <div className="w-full max-w-md mx-auto p-6 bg-white rounded-lg shadow-md text-gray-900">
            <h2 className="text-2xl font-bold mb-4 text-center text-gray-900">Create Account</h2>
            {error && (
                <div className="bg-red-100 text-red-700 p-3 rounded mb-4 text-sm">
                    {error}
                </div>
            )}
            {/* Account type selector */}
            <div className="mb-5">
                <p className="text-sm font-medium text-gray-900 mb-2">I want to…</p>
                <div className="grid grid-cols-2 gap-3">
                    <button
                        type="button"
                        onClick={() => setAccountType("customer")}
                        className={`flex flex-col items-center gap-1 border-2 rounded-lg p-3 text-sm font-medium transition-colors ${accountType === "customer"
                            ? "border-blue-600 bg-blue-50 text-blue-700"
                            : "border-gray-200 text-gray-700 hover:border-gray-300"
                            }`}
                    >
                        <span className="text-2xl">🛍️</span>
                        Shop &amp; Buy
                    </button>
                    <button
                        type="button"
                        onClick={() => setAccountType("seller")}
                        className={`flex flex-col items-center gap-1 border-2 rounded-lg p-3 text-sm font-medium transition-colors ${accountType === "seller"
                            ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                            : "border-gray-200 text-gray-700 hover:border-gray-300"
                            }`}
                    >
                        <span className="text-2xl">🏪</span>
                        Sell Products
                    </button>
                </div>
                {accountType === "seller" && (
                    <p className="mt-2 text-xs text-gray-500">
                        After signing up you&apos;ll be taken to the seller onboarding to set up your store.
                    </p>
                )}
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-900 mb-1" htmlFor="fullName">
                        Full Name
                    </label>
                    <input
                        id="fullName"
                        type="text"
                        required
                        className="w-full border border-gray-300 rounded p-2 text-gray-900 placeholder-gray-400"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-900 mb-1" htmlFor="email">
                        Email
                    </label>
                    <input
                        id="email"
                        type="email"
                        required
                        className="w-full border border-gray-300 rounded p-2 text-gray-900 placeholder-gray-400"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-900 mb-1" htmlFor="password">
                        Password
                    </label>
                    <input
                        id="password"
                        type="password"
                        required
                        className="w-full border border-gray-300 rounded p-2 text-gray-900 placeholder-gray-400"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-900 mb-1" htmlFor="referralCode">
                        Referral Code <span className="text-gray-500 font-normal">(optional)</span>
                    </label>
                    <input
                        id="referralCode"
                        type="text"
                        className="w-full border border-gray-300 rounded p-2 text-gray-900 uppercase tracking-widest placeholder-gray-400"
                        placeholder="e.g. AB12CD34"
                        value={referralCode}
                        onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                        maxLength={20}
                    />
                </div>
                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-blue-600 text-white rounded p-2 hover:bg-blue-700 disabled:opacity-50"
                >
                    {loading ? "Signing up..." : accountType === "seller" ? "Sign Up as Seller" : "Sign Up"}
                </button>
            </form>
            {/* Social login */}
            <div className="mt-4 flex items-center gap-3">
                <div className="flex-1 border-t border-gray-200" />
                <span className="text-xs text-gray-500">or</span>
                <div className="flex-1 border-t border-gray-200" />
            </div>
            <button
                type="button"
                onClick={handleGoogleSignUp}
                disabled={socialLoading}
                className="mt-3 w-full flex items-center justify-center gap-2 border border-gray-300 rounded p-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                {socialLoading ? "Redirecting..." : "Continue with Google"}
            </button>
            <div className="mt-4 text-center text-sm space-y-1">
                <Link href="/login" className="text-blue-600 hover:underline block">
                    Already have an account? Login
                </Link>
                <Link href="/seller/onboarding" className="text-indigo-600 hover:underline block">
                    Already a customer? Become a Seller
                </Link>
            </div>
        </div>
    );
}
