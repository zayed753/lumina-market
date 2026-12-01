"use client";
import { useState } from "react";

export default function NewsletterSignup({ variant = "footer" }: { variant?: "footer" | "popup" }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name: name || undefined }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage("Successfully subscribed! Check your email.");
        setEmail("");
        setName("");
      } else {
        setError(data.error || "Failed to subscribe");
      }
    } catch (e) {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (variant === "footer") {
    return (
      <div className="bg-gray-100 p-6 rounded-lg">
        <h3 className="text-lg font-bold mb-2">Subscribe to Our Newsletter</h3>
        <p className="text-sm text-gray-600 mb-4">Get exclusive offers and updates delivered to your inbox.</p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input type="text" placeholder="Your name (optional)" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"/>
          <input type="email" placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"/>
          <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition">{loading ? "Subscribing..." : "Subscribe"}</button>
        </form>
        {message && <p className="text-sm text-green-600 mt-3">{message}</p>}
        {error && <p className="text-sm text-red-600 mt-3">{error}</p>}
      </div>
    );
  }

  return (
    <div className="fixed bottom-8 right-8 bg-white p-6 rounded-lg shadow-2xl max-w-sm z-50 border-2 border-blue-500">
      <h3 className="text-lg font-bold mb-2">Join Our Newsletter</h3>
      <p className="text-sm text-gray-600 mb-4">Stay updated with our latest products!</p>
      <form onSubmit={handleSubmit} className="space-y-3">
        <input type="text" placeholder="Your name (optional)" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm"/>
        <input type="email" placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm"/>
        <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition text-sm">{loading ? "..." : "Subscribe"}</button>
      </form>
      {message && <p className="text-xs text-green-600 mt-2">{message}</p>}
      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
    </div>
  );
}
