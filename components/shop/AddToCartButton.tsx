"use client";

import { useState } from "react";
import { useDemo } from "@/components/demo/DemoProvider";
import { useToast } from "@/components/ui/ToastProvider";

interface AddToCartButtonProps {
    productId: string;
    variantId?: string;
    hasVariants?: boolean;
}

export default function AddToCartButton({ productId, variantId, hasVariants }: AddToCartButtonProps) {
    const [quantity, setQuantity] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const demo = useDemo();
    const toast = useToast();

    const handleAddToCart = async () => {
        if (hasVariants && !variantId) {
            setError("Please select a variant");
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const res = await fetch("/api/cart", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId, variantId, quantity }),
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error || "Failed to add to cart");
            }

            demo.refresh();
            toast.success("Added to cart");
            const announcer = document.getElementById("cart-announcer");
            if (announcer) announcer.textContent = "Item added to cart";
        } catch (err: any) {
            toast.error(err.message);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mt-10 flex flex-col gap-4">
            {error && <div className="text-red-500 text-sm">{error}</div>}
            <form className="flex gap-4" onSubmit={(e) => { e.preventDefault(); handleAddToCart(); }}>
                <div className="w-24">
                    <label htmlFor="quantity" className="sr-only">Quantity</label>
                    <input
                        type="number"
                        id="quantity"
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                        min={1}
                        className="w-full h-full border border-gray-300 rounded-md py-3 px-4 focus:outline-none focus:ring-1 focus:ring-blue-500 text-black"
                    />
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-blue-600 border border-transparent rounded-md py-3 px-8 flex items-center justify-center text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-50 focus:ring-blue-500 disabled:bg-blue-300 disabled:cursor-not-allowed"
                >
                    {loading ? "Adding..." : "Add to Cart"}
                </button>
            </form>
        </div>
    );
}
