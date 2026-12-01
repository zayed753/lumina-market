"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import EmptyState from "@/components/ui/EmptyState";
import { CartSkeleton } from "@/components/ui/Skeletons";
import { useDemo } from "@/components/demo/DemoProvider";
import { useToast } from "@/components/ui/ToastProvider";

interface CartItem {
    id: string;
    quantity: number;
    product: {
        id: string;
        name: string;
        slug: string;
        base_price: number;
        product_images?: { image_url: string; is_primary: boolean }[];
    };
}

export default function CartPage() {
    const [items, setItems] = useState<CartItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();
    const demo = useDemo();
    const toast = useToast();

    useEffect(() => {
        fetchCart();
    }, []);

    const fetchCart = async () => {
        try {
            const res = await fetch("/api/cart");
            if (!res.ok) throw new Error("Failed to load cart");
            const data = await res.json();
            setItems(data.cart?.items || []);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const updateQuantity = async (itemId: string, quantity: number) => {
        if (quantity < 1) return removeItem(itemId);

        try {
            setLoading(true);
            const res = await fetch("/api/cart", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ itemId, quantity }),
            });
            if (!res.ok) throw new Error("Failed to update quantity");
            demo.refresh();
            await fetchCart();
        } catch (err: any) {
            setError(err.message);
            setLoading(false);
        }
    };

    const removeItem = async (itemId: string) => {
        try {
            setLoading(true);
            const res = await fetch(`/api/cart?itemId=${itemId}`, {
                method: "DELETE",
            });
            if (!res.ok) throw new Error("Failed to remove item");
            demo.refresh();
            toast.info("Item removed");
            await fetchCart();
        } catch (err: any) {
            setError(err.message);
            setLoading(false);
        }
    };

    const clearCart = async () => {
        try {
            setLoading(true);
            const res = await fetch("/api/cart", {
                method: "DELETE",
            });
            if (!res.ok) throw new Error("Failed to clear cart");
            await fetchCart();
        } catch (err: any) {
            setError(err.message);
            setLoading(false);
        }
    };

    const subtotal = items.reduce((acc, item) => acc + (item.product.base_price * item.quantity), 0);

    if (loading && items.length === 0) {
        return (
            <div className="max-w-4xl mx-auto py-12 px-4">
                <div className="h-8 w-40 bg-slate-200 rounded animate-pulse mb-8" />
                <CartSkeleton count={3} />
            </div>
        );
    }

    if (error) {
        return <div className="text-center text-red-500 py-20">{error}</div>;
    }

    if (items.length === 0) {
        return (
            <div className="max-w-2xl mx-auto py-16 px-4">
                <EmptyState
                    icon={ShoppingCart}
                    title="Your cart is empty"
                    description="Browse the catalog and add items — your demo session will remember them until you close the tab."
                    actionLabel="Start shopping"
                    actionHref="/products"
                />
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-8">Shopping Cart</h1>

            <div className="flex flex-col lg:flex-row gap-12">
                <div className="lg:w-2/3">
                    <ul className="border-t border-b border-gray-200 divide-y divide-gray-200">
                        {items.map((item) => {
                            const image = item.product.product_images?.find(img => img.is_primary)?.image_url
                                || item.product.product_images?.[0]?.image_url
                                || "/images/placeholder.png";

                            return (
                                <li key={item.id} className="flex py-6">
                                    <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-md border border-gray-200 relative bg-gray-100">
                                        <Image src={image} alt={item.product.name} fill className="object-cover object-center" />
                                    </div>
                                    <div className="ml-4 flex flex-1 flex-col">
                                        <div>
                                            <div className="flex justify-between text-base font-medium text-gray-900">
                                                <h3>
                                                    <Link href={`/products/${item.product.slug}`}>{item.product.name}</Link>
                                                </h3>
                                                <p className="ml-4">${(item.product.base_price * item.quantity).toFixed(2)}</p>
                                            </div>
                                            <p className="mt-1 text-sm text-gray-500">${item.product.base_price.toFixed(2)} each</p>
                                        </div>
                                        <div className="flex flex-1 items-end justify-between text-sm">
                                            <div className="flex items-center border rounded">
                                                <button
                                                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                                    className="px-3 py-1 bg-gray-50 hover:bg-gray-100"
                                                >
                                                    -
                                                </button>
                                                <span className="px-4 py-1 border-x">{item.quantity}</span>
                                                <button
                                                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                                    className="px-3 py-1 bg-gray-50 hover:bg-gray-100"
                                                >
                                                    +
                                                </button>
                                            </div>
                                            <div className="flex">
                                                <button
                                                    type="button"
                                                    onClick={() => removeItem(item.id)}
                                                    className="font-medium text-red-600 hover:text-red-500"
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>

                    <div className="mt-6 flex justify-between">
                        <Link href="/products" className="text-blue-600 hover:text-blue-500 font-medium">
                            &larr; Continue Shopping
                        </Link>
                        <button
                            onClick={clearCart}
                            className="text-gray-500 hover:text-red-600 font-medium"
                        >
                            Clear Cart
                        </button>
                    </div>
                </div>

                <div className="lg:w-1/3">
                    <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                        <h2 className="text-lg font-medium text-gray-900 mb-4">Order Summary</h2>
                        <div className="flow-root">
                            <dl className="-my-4 text-sm divide-y divide-gray-200">
                                <div className="py-4 flex items-center justify-between">
                                    <dt className="text-gray-600">Subtotal</dt>
                                    <dd className="font-medium text-gray-900">${subtotal.toFixed(2)}</dd>
                                </div>
                                <div className="py-4 flex items-center justify-between">
                                    <dt className="text-gray-600">Shipping</dt>
                                    <dd className="font-medium text-gray-900">Calculated at checkout</dd>
                                </div>
                                <div className="py-4 flex items-center justify-between">
                                    <dt className="text-gray-600">Taxes</dt>
                                    <dd className="font-medium text-gray-900">Calculated at checkout</dd>
                                </div>
                                <div className="py-4 flex items-center justify-between">
                                    <dt className="text-base font-medium text-gray-900">Order Total</dt>
                                    <dd className="text-base font-medium text-gray-900">${subtotal.toFixed(2)}</dd>
                                </div>
                            </dl>
                        </div>
                        <div className="mt-6">
                            <button
                                onClick={() => router.push("/checkout")}
                                className="w-full flex justify-center items-center px-6 py-3 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-blue-600 hover:bg-blue-700"
                            >
                                Proceed to Checkout
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
