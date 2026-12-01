"use client";
import { getDemoShippingMethods } from "@/lib/demo/fallbacks";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import PaymentGateway from "@/components/checkout/PaymentGateway";
import { useCurrency } from "@/components/payments/CurrencyProvider";
import { useDemo } from "@/components/demo/DemoProvider";

const EMPTY_ADDRESS = {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "US",
};

function parsePlans(raw: any, basePrice: number) {
    if (!Array.isArray(raw)) return [];
    return raw
        .map((plan: any, index: number) => {
            if (!plan || typeof plan !== "object") return null;
            const interval = plan.interval === "weekly" || plan.interval === "annual" ? plan.interval : "monthly";
            const discount = typeof plan.discountPercentage === "number" ? plan.discountPercentage : 0;
            return {
                id: typeof plan.id === "string" ? plan.id : `${interval}-${index + 1}`,
                label: typeof plan.label === "string" ? plan.label : interval,
                interval,
                price: typeof plan.price === "number" ? plan.price : Math.round(basePrice * (1 - discount / 100) * 100) / 100,
                stripePriceId: typeof plan.stripePriceId === "string" ? plan.stripePriceId : null,
            };
        })
        .filter(Boolean);
}

export default function CheckoutPage() {
    const router = useRouter();
    const currency = useCurrency();
    const demo = useDemo();
    const [loading, setLoading] = useState(true);
    const [calculating, setCalculating] = useState(false);
    const [preparing, setPreparing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [cart, setCart] = useState<any>(null);
    const [summary, setSummary] = useState<any>(null);
    const [shippingMethods, setShippingMethods] = useState<any[]>([]);
    const [shippingAddress, setShippingAddress] = useState({ ...EMPTY_ADDRESS });
    const [shippingMethodId, setShippingMethodId] = useState<string>("");
    const [couponCode, setCouponCode] = useState("");
    const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
    const [couponError, setCouponError] = useState<string | null>(null);
    const [preparedOrder, setPreparedOrder] = useState<any>(null);
    const [business, setBusiness] = useState(false);
    const [b2bDetails, setB2bDetails] = useState({ companyName: "", taxId: "", vatNumber: "", gstNumber: "" });
    const [selectedPlanId, setSelectedPlanId] = useState("");

    const subscriptionItem = cart?.items?.find((item: any) => item.product?.is_subscription && item.quantity === 1) ?? null;
    const subscriptionPlans = parsePlans(subscriptionItem?.product?.subscription_plans, Number(subscriptionItem?.product?.base_price ?? 0));

    useEffect(() => {
        fetchCart();
    }, []);

    useEffect(() => {
        if (!selectedPlanId && subscriptionPlans[0]) setSelectedPlanId(subscriptionPlans[0].id);
    }, [selectedPlanId, subscriptionPlans]);

    const resetPreparedOrder = () => preparedOrder && setPreparedOrder(null);

    const fetchCart = async () => {
        try {
            const res = await fetch("/api/cart");
            if (!res.ok) throw new Error("Failed to load cart");
            const data = await res.json();

            if (!data.cart || data.cart.items.length === 0) {
                router.push("/cart");
                return;
            }

            setCart(data.cart);
            await calculateSummary(data.cart, shippingAddress, "");
        } catch (err: any) {
            setError(err.message);
            setLoading(false);
        }
    };

    const calculateSummary = async (
        currentCart: any,
        address: any,
        methodId: string,
        coupon: string = appliedCoupon || ""
    ) => {
        setCalculating(true);
        try {
            const res = await fetch("/api/checkout/calculate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    shippingAddress: address.addressLine1 ? address : undefined,
                    shippingMethodId: methodId || undefined,
                    couponCode: coupon || undefined,
                }),
            });

            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.error || "Failed to calculate totals");
            }

            const data = await res.json();
            setSummary(data.summary);
            if (address.addressLine1 && address.country && shippingMethods.length === 0) {
                await fetchShippingRates(address, currentCart.subtotal);
            }
        } catch (err) {
            console.error("Calculation error:", err);
        } finally {
            setCalculating(false);
            setLoading(false);
        }
    };

    const fetchShippingRates = async (address: any, subtotal: number) => {
        try {
            const res = await fetch("/api/shipping/calculate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    shippingAddress: address,
                    cartSubtotal: subtotal,
                }),
            });

            const data = res.ok ? await res.json() : {};
                const shipping = data.shipping?.methods?.length
                    ? data.shipping
                    : getDemoShippingMethods(subtotal);
                setShippingMethods(shipping.methods || []);

                // Auto-select cheapest if none selected
                if (!shippingMethodId && shipping.cheapest?.id) {
                    setShippingMethodId(shipping.cheapest.id);
                    await calculateSummary(cart, address, shipping.cheapest.id);
                }
        } catch (err) {
            console.error("Failed to fetch shipping rates", err);
        }
    };

    const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        resetPreparedOrder();
        setShippingAddress((current) => ({ ...current, [e.target.name]: e.target.value }));
    };

    const handleAddressBlur = async () => {
        if (shippingAddress.addressLine1 && shippingAddress.city && shippingAddress.country) {
            await fetchShippingRates(shippingAddress, cart?.subtotal || 0);
            await calculateSummary(cart, shippingAddress, shippingMethodId);
        }
    };

    const handleShippingMethodChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        resetPreparedOrder();
        const newMethodId = e.target.value;
        setShippingMethodId(newMethodId);
        await calculateSummary(cart, shippingAddress, newMethodId);
    };

    const applyCoupon = async () => {
        if (!couponCode) return;

        setCouponError(null);
        setCalculating(true);
        resetPreparedOrder();

        try {
            const res = await fetch("/api/checkout/validate-coupon", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    code: couponCode,
                    subtotal: cart?.subtotal || 0,
                }),
            });

            const data = await res.json();

            if (!res.ok || !data.valid) {
                throw new Error(data.error || "Invalid coupon");
            }

            setAppliedCoupon(couponCode);
            await calculateSummary(cart, shippingAddress, shippingMethodId, couponCode);
        } catch (err: any) {
            setCouponError(err.message);
            setCalculating(false);
        }
    };

    const removeCoupon = async () => {
        resetPreparedOrder();
        setAppliedCoupon(null);
        setCouponCode("");
        await calculateSummary(cart, shippingAddress, shippingMethodId, "");
    };
    const selectedPlan = subscriptionPlans.find((plan: any) => plan.id === selectedPlanId) ?? null;
    const subscriptionSelection = subscriptionItem && selectedPlan
        ? { enabled: true, productId: subscriptionItem.product.id, planId: selectedPlan.id, planSnapshot: selectedPlan }
        : undefined;

    const prepareOrder = async () => {
        if (demo.isDemo && !demo.user) {
            demo.requireAuth("Sign in to complete your purchase");
            return null;
        }
        if (!shippingMethodId) return setError("Please select a shipping method"), null;
        if (!shippingAddress.email) return setError("Please enter your email address"), null;
        setPreparing(true);
        setError(null);
        try {
            const res = await fetch("/api/checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    shippingAddress,
                    billingAddress: shippingAddress,
                    shippingMethodId,
                    couponCode: appliedCoupon || undefined,
                    displayCurrency: currency.selectedCurrency,
                    exchangeRate: currency.rates[currency.selectedCurrency],
                    b2bDetails: business ? b2bDetails : undefined,
                    subscriptionSelection,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to prepare order");
            setPreparedOrder(data.order);
            return data.order;
        } catch (err: any) {
            setError(err.message);
            return null;
        } finally {
            setPreparing(false);
        }
    };

    if (loading && !cart) {
        return <div className="text-center py-20">Loading checkout...</div>;
    }

    return (
        <div className="bg-gray-50 min-h-screen">
            <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Checkout</h1>
                <p className="text-sm text-gray-500 mb-8">
                    Prices are shown in {currency.selectedCurrency}. Payment is charged in {currency.baseCurrency}.
                </p>

                {error && (
                    <div className="bg-red-50 p-4 rounded-md mb-8 border border-red-200">
                        <p className="text-red-700">{error}</p>
                    </div>
                )}

                <div className="flex flex-col lg:flex-row gap-12 text-black">
                    <div className="lg:w-2/3 space-y-8">
                        {(() => {
                            const addressFields = [
                                { name: "firstName", label: "First name", type: "text", required: true },
                                { name: "lastName", label: "Last name", type: "text", required: true },
                                { name: "email", label: "Email", type: "email", required: true },
                                { name: "phone", label: "Phone", type: "tel", required: false },
                                { name: "city", label: "City", type: "text", required: true },
                                { name: "state", label: "State / Province", type: "text", required: true },
                                { name: "postalCode", label: "Postal code", type: "text", required: true },
                            ];
                            return (
                        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                            <h2 className="text-xl font-bold mb-6">Shipping Address</h2>
                            <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-2">
                                {addressFields.map((field) => (
                                    <div key={field.name}>
                                        <label htmlFor={field.name} className="block text-sm font-medium text-gray-700">{field.label}</label>
                                        <input id={field.name} name={field.name} type={field.type} required={field.required} value={(shippingAddress as any)[field.name]} onChange={handleAddressChange} onBlur={handleAddressBlur} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                                    </div>
                                ))}
                                <div className="sm:col-span-2">
                                    <label htmlFor="addressLine1" className="block text-sm font-medium text-gray-700">Address</label>
                                    <input id="addressLine1" name="addressLine1" required value={shippingAddress.addressLine1} onChange={handleAddressChange} onBlur={handleAddressBlur} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                                </div>
                                <div className="sm:col-span-2">
                                    <label htmlFor="addressLine2" className="block text-sm font-medium text-gray-700">Address Line 2</label>
                                    <input id="addressLine2" name="addressLine2" value={shippingAddress.addressLine2} onChange={handleAddressChange} onBlur={handleAddressBlur} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                                </div>
                                <div>
                                    <label htmlFor="country" className="block text-sm font-medium text-gray-700">Country</label>
                                    <select id="country" name="country" required value={shippingAddress.country} onChange={handleAddressChange} onBlur={handleAddressBlur} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm">
                                        <option value="US">United States</option>
                                        <option value="CA">Canada</option>
                                        <option value="GB">United Kingdom</option>
                                        <option value="BD">Bangladesh</option>
                                        <option value="IN">India</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                            );
                        })()}

                        <div className={`bg-white p-6 rounded-lg shadow-sm border border-gray-200 ${!shippingAddress.addressLine1 ? 'opacity-50 pointer-events-none' : ''}`}>
                            <h2 className="text-xl font-bold mb-6">Shipping Method</h2>
                            {shippingMethods.length > 0 ? (
                                <div className="space-y-4">
                                    {shippingMethods.map((method) => (
                                        <div key={method.id} className="flex items-center">
                                            <input
                                                id={method.id} name="shippingMethod" type="radio" value={method.id}
                                                checked={shippingMethodId === method.id}
                                                onChange={handleShippingMethodChange}
                                                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                                            />
                                            <label htmlFor={method.id} className="ml-3 flex flex-col cursor-pointer">
                                                <span className="block text-sm font-medium text-gray-900">{method.name}</span>
                                                <span className="block text-sm text-gray-500">{method.estimated_days} • {currency.formatFromBase(method.rate || 0)}</span>
                                            </label>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm text-gray-500">
                                    {shippingAddress.addressLine1 ? "No shipping methods available for this address." : "Enter your address to view shipping options."}
                                </p>
                            )}
                        </div>

                        {subscriptionItem && (
                            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                                <h2 className="text-xl font-bold mb-2">Subscription Options</h2>
                                <p className="text-sm text-gray-500 mb-4">This product can renew through Stripe after your first payment.</p>
                                {subscriptionPlans.length > 0 ? subscriptionPlans.map((plan: any) => (
                                    <label key={plan.id} className={`flex items-center gap-3 border rounded-lg p-4 mb-3 cursor-pointer ${selectedPlanId === plan.id ? "border-blue-500 bg-blue-50" : "border-gray-200"}`}>
                                        <input type="radio" checked={selectedPlanId === plan.id} onChange={() => { resetPreparedOrder(); setSelectedPlanId(plan.id); }} />
                                        <div>
                                            <div className="font-semibold capitalize">{plan.label}</div>
                                            <div className="text-sm text-gray-500">{currency.formatFromBase(plan.price)} every {plan.interval === "annual" ? "year" : plan.interval.replace("ly", "")}</div>
                                        </div>
                                    </label>
                                )) : <p className="text-sm text-gray-500">No subscription plans are configured yet.</p>}
                            </div>
                        )}

                        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                            <label className="flex items-center gap-3 text-sm font-medium text-gray-900">
                                <input type="checkbox" checked={business} onChange={(e) => { resetPreparedOrder(); setBusiness(e.target.checked); }} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                                Add business invoice details
                            </label>
                            {business && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                                    {[
                                        ["companyName", "Company name"],
                                        ["taxId", "Tax ID"],
                                        ["vatNumber", "VAT number"],
                                        ["gstNumber", "GST number"],
                                    ].map(([name, label]) => (
                                        <div key={name}>
                                            <label htmlFor={name} className="block text-sm font-medium text-gray-700">{label}</label>
                                            <input id={name} value={(b2bDetails as any)[name]} onChange={(e) => { resetPreparedOrder(); setB2bDetails((current) => ({ ...current, [name]: e.target.value })); }} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {preparedOrder ? (
                            <PaymentGateway orderId={preparedOrder.id} orderTotal={summary?.total || 0} requiresStripe={Boolean(subscriptionItem)} onSuccess={() => router.push(`/checkout/success?orderId=${preparedOrder.id}`)} onError={(err: string) => setError(err)} />
                        ) : (
                            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                                <h2 className="text-xl font-bold mb-2">Payment</h2>
                                <p className="text-sm text-gray-500 mb-4">Save your order first to load payment methods, BNPL, and invoice generation.</p>
                                <button type="button" onClick={prepareOrder} disabled={preparing || calculating || !shippingMethodId} className="w-full bg-blue-600 text-white py-3 rounded-md font-medium hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed">
                                    {preparing ? "Preparing payment..." : "Continue to payment"}
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="lg:w-1/3">
                        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 sticky top-6">
                            <h2 className="text-xl font-bold mb-6">Order Summary</h2>
                            <ul className="divide-y divide-gray-200 mb-6 max-h-60 overflow-y-auto pr-2">
                                {cart?.items?.map((item: any) => (
                                    <li key={item.id} className="py-4 flex">
                                        <div className="flex-1 flex flex-col text-sm">
                                            <span className="font-medium text-gray-900">{item.product?.name}</span>
                                            <span className="text-gray-500">Qty: {item.quantity}</span>
                                        </div>
                                        <span className="text-sm font-medium text-gray-900">{currency.formatFromBase((item.product?.base_price || 0) * item.quantity)}</span>
                                    </li>
                                ))}
                            </ul>
                            <div className="mb-6 pt-6 border-t border-gray-200">
                                {!appliedCoupon ? (
                                    <div className="flex gap-2">
                                        <input type="text" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} placeholder="Try LUMINA10" className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm uppercase" />
                                        <button type="button" onClick={applyCoupon} disabled={calculating || !couponCode} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-300 disabled:opacity-50">Apply</button>
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-md">
                                        <span className="text-sm font-medium text-green-800">{appliedCoupon} applied</span>
                                        <button type="button" onClick={removeCoupon} className="text-sm text-green-600 hover:text-green-800">Remove</button>
                                    </div>
                                )}
                                {couponError && <p className="mt-2 text-sm text-red-600">{couponError}</p>}
                            </div>
                            <dl className="space-y-3 text-sm text-gray-600">
                                <div className="flex items-center justify-between">
                                    <dt>Subtotal</dt>
                                    <dd className="text-gray-900 font-medium">{currency.formatFromBase(summary?.subtotal ?? cart?.subtotal ?? 0)}</dd>
                                </div>

                                {summary?.discount > 0 && (
                                    <div className="flex items-center justify-between text-green-600">
                                        <dt>Discount</dt>
                                        <dd className="font-medium">-{currency.formatFromBase(summary.discount)}</dd>
                                    </div>
                                )}

                                <div className="flex items-center justify-between">
                                    <dt>Shipping</dt>
                                    <dd className="text-gray-900 font-medium">
                                        {summary?.shipping === 0 ? (
                                            <span className="text-green-600 font-semibold">Free</span>
                                        ) : summary?.shipping !== undefined ? (
                                            currency.formatFromBase(summary.shipping)
                                        ) : "Calculated later"}
                                    </dd>
                                </div>

                                <div className="flex items-center justify-between">
                                    <dt>Taxes</dt>
                                    <dd className="text-gray-900 font-medium">{summary?.tax !== undefined ? currency.formatFromBase(summary.tax) : "Calculated later"}</dd>
                                </div>

                                <div className="border-t border-gray-200 pt-4 flex items-center justify-between">
                                    <dt className="text-base font-bold text-gray-900">Total</dt>
                                    <dd className="text-xl font-bold text-gray-900">{currency.formatFromBase(summary?.total ?? cart?.subtotal ?? 0)}</dd>
                                </div>
                            </dl>
                            {preparedOrder && <div className="mt-6 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900">Order <span className="font-mono font-semibold">#{preparedOrder.order_number || preparedOrder.id?.slice(0, 8)}</span> is ready for payment.</div>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
