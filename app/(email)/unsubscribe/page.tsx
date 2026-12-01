"use client";
import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";

function UnsubscribeForm() {
  const searchParams = useSearchParams();
  const emailParam = searchParams.get("email");
  const [email, setEmail] = useState(emailParam || "");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleUnsubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/newsletter/unsubscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const data = await res.json();
      if (res.ok) { setSuccess(true); } else { setError(data.error || "Failed to unsubscribe"); }
    } catch (e) { setError("Something went wrong."); } finally { setLoading(false); }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8 text-center">
          <div className="text-6xl mb-4">✓</div>
          <h1 className="text-2xl font-bold mb-2">Unsubscribed Successfully</h1>
          <p className="text-gray-600 mb-6">You have been unsubscribed. We are sorry to see you go!</p>
          <a href="/" className="inline-block mt-6 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700">Return to Home</a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8">
        <h1 className="text-2xl font-bold mb-2">Unsubscribe from Newsletter</h1>
        <p className="text-gray-600 mb-6">Enter your email to unsubscribe.</p>
        <form onSubmit={handleUnsubscribe} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium mb-2">Email Address</label>
            <input type="email" id="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" placeholder="your@email.com" />
          </div>
          <button type="submit" disabled={loading} className="w-full bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50">{loading ? "Unsubscribing..." : "Unsubscribe"}</button>
        </form>
        {error && <div className="mt-4 p-4 bg-red-50 text-red-800 rounded-lg text-sm">{error}</div>}
        <p className="mt-6 text-sm text-gray-600 text-center">Want to manage preferences? <a href="/preferences" className="text-blue-600 hover:underline">Click here</a></p>
      </div>
    </div>
  );
}

export default function UnsubscribePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <UnsubscribeForm />
    </Suspense>
  );
}
