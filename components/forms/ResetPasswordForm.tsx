"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordForm() {
    const [email, setEmail] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const [loading, setLoading] = useState(false);
    // "request" = show forgot-password form; "update" = show new-password form
    const [mode, setMode] = useState<"request" | "update">("request");
    const router = useRouter();

    useEffect(() => {
        // If the user arrived via the password reset email link, they'll have an
        // active Supabase session (set by the /api/auth/callback route). Detect
        // that and switch to "update password" mode.
        const supabase = createClient();
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) {
                setMode("update");
            }
        });

        // Also listen for the PASSWORD_RECOVERY event (hash-based older flow)
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
            if (event === "PASSWORD_RECOVERY") {
                setMode("update");
            }
        });
        return () => subscription.unsubscribe();
    }, []);

    // ── Request reset email ──────────────────────────────────────────────────
    const handleRequestReset = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setSuccess(false);

        try {
            const res = await fetch("/api/auth/reset-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to send reset email");
            setSuccess(true);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // ── Update password (after clicking email link) ──────────────────────────
    const handleUpdatePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }
        if (newPassword.length < 8) {
            setError("Password must be at least 8 characters");
            return;
        }
        setLoading(true);
        setError(null);

        try {
            const supabase = createClient();
            const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
            if (updateError) throw new Error(updateError.message);
            setSuccess(true);
            // Sign out after password change, send to login
            await supabase.auth.signOut();
            setTimeout(() => router.push("/login"), 2000);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // ── Render: request sent success ─────────────────────────────────────────
    if (mode === "request" && success) {
        return (
            <div className="w-full max-w-md mx-auto p-6 bg-white rounded-lg shadow-md text-center">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">Check your email</h2>
                <p className="text-gray-700 mb-6">
                    We&apos;ve sent a password reset link to <strong>{email}</strong>.
                </p>
                <Link href="/login" className="text-blue-600 hover:underline">
                    Return to login
                </Link>
            </div>
        );
    }

    // ── Render: password updated success ─────────────────────────────────────
    if (mode === "update" && success) {
        return (
            <div className="w-full max-w-md mx-auto p-6 bg-white rounded-lg shadow-md text-center">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">Password updated!</h2>
                <p className="text-gray-700 mb-6">Your password has been changed. Redirecting you to login…</p>
                <Link href="/login" className="text-blue-600 hover:underline">
                    Go to login
                </Link>
            </div>
        );
    }

    // ── Render: update password form (arrived from email link) ────────────────
    if (mode === "update") {
        return (
            <div className="w-full max-w-md mx-auto p-6 bg-white rounded-lg shadow-md">
                <h2 className="text-2xl font-bold text-gray-900 mb-2 text-center">Set New Password</h2>
                <p className="text-gray-600 text-sm text-center mb-6">Enter and confirm your new password.</p>
                {error && (
                    <div className="bg-red-100 text-red-700 p-3 rounded mb-4 text-sm">
                        {error}
                    </div>
                )}
                <form onSubmit={handleUpdatePassword} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-900 mb-1" htmlFor="newPassword">
                            New Password
                        </label>
                        <input
                            id="newPassword"
                            type="password"
                            required
                            minLength={8}
                            className="w-full border border-gray-300 rounded p-2 text-gray-900"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-900 mb-1" htmlFor="confirmPassword">
                            Confirm New Password
                        </label>
                        <input
                            id="confirmPassword"
                            type="password"
                            required
                            minLength={8}
                            className="w-full border border-gray-300 rounded p-2 text-gray-900"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 text-white rounded p-2 hover:bg-blue-700 disabled:opacity-50"
                    >
                        {loading ? "Updating..." : "Update Password"}
                    </button>
                </form>
            </div>
        );
    }

    // ── Render: forgot password form (default) ────────────────────────────────
    return (
        <div className="w-full max-w-md mx-auto p-6 bg-white rounded-lg shadow-md">
            <h2 className="text-2xl font-bold text-gray-900 mb-2 text-center">Forgot Password</h2>
            <p className="text-gray-600 text-sm text-center mb-6">
                Enter your email and we&apos;ll send you a reset link.
            </p>
            {error && (
                <div className="bg-red-100 text-red-700 p-3 rounded mb-4 text-sm">
                    {error}
                </div>
            )}
            <form onSubmit={handleRequestReset} className="space-y-4">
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
                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-blue-600 text-white rounded p-2 hover:bg-blue-700 disabled:opacity-50"
                >
                    {loading ? "Sending..." : "Send Reset Link"}
                </button>
            </form>
            <div className="mt-4 text-center text-sm">
                <Link href="/login" className="text-blue-600 hover:underline">
                    Back to Login
                </Link>
            </div>
        </div>
    );
}
