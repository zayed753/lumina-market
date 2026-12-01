"use client";
import { useState, useEffect } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { isDemoModeClient } from "@/lib/demo/isDemoMode";
import DemoPaymentGateway from "@/components/checkout/DemoPaymentGateway";

const stripePublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "";
const stripePromise = stripePublishableKey ? loadStripe(stripePublishableKey) : null;

function StripePaymentForm({ orderId, onSuccess, onError }: any) {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  
  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setIsProcessing(true);
    try {
      const result = await stripe.confirmPayment({
        elements,
        redirect: "if_required",
        confirmParams: {
          return_url: `${window.location.origin}/checkout/success?orderId=${orderId}`,
        },
      });
      if (result.error) {
        onError(result.error.message || "Payment failed");
      } else if (result.paymentIntent?.status === "succeeded" || result.paymentIntent?.status === "processing") {
        await fetch("/api/payments/stripe/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paymentIntentId: result.paymentIntent.id }),
        });
        onSuccess();
      }
    } catch (err: any) {
      onError(err.message || "Payment failed");
    } finally {
      setIsProcessing(false);
    }
  };
  
  return (
    <form onSubmit={handleSubmit} className="mt-4">
      <div className="mb-3 rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-900">
        Buy now, pay later options like Klarna or Afterpay appear automatically when Stripe determines they are eligible.
      </div>
      <div className="mb-4 rounded-md border border-gray-300 p-4">
        <PaymentElement />
      </div>
      <button type="submit" disabled={!stripe || isProcessing}
        className={`w-full py-3 px-4 rounded-md font-semibold text-white ${!stripe || isProcessing ? "bg-gray-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"}`}>
        {isProcessing ? "Processing..." : "Pay with Stripe"}
      </button>
    </form>
  );
}

export default function PaymentGateway({ orderTotal, orderId, onSuccess, onError, requiresStripe = false }: any) {
  const [method, setMethod] = useState("stripe");
  const [loading, setLoading] = useState(false);
  const [clientSecret, setClientSecret] = useState("");
  const [paypalLoaded, setPaypalLoaded] = useState(false);
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);

  useEffect(() => {
    if (!orderId) return;
    fetch("/api/payments/stripe/create-intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: orderTotal, orderId, currency: "usd" }),
    })
      .then((response) => response.json())
      .then((data) => data.clientSecret && setClientSecret(data.clientSecret))
      .catch((error) => onError(error.message));
  }, [orderId, orderTotal]);
  
  useEffect(() => {
    if (!requiresStripe && method === "paypal" && !paypalLoaded) {
      const s = document.createElement("script");
      s.src = `https://www.paypal.com/sdk/js?client-id=${process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || "test"}&currency=USD`;
      s.async = true;
      s.onload = () => setPaypalLoaded(true);
      document.body.appendChild(s);
    }
  }, [method, paypalLoaded]);
  
  useEffect(() => {
    if (!requiresStripe && method === "razorpay" && !razorpayLoaded) {
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.async = true;
      s.onload = () => setRazorpayLoaded(true);
      document.body.appendChild(s);
    }
  }, [method, razorpayLoaded]);
  
  const handlePayPal = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/payments/paypal/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: orderTotal, orderId, currency: "USD" }),
      });
      const data = await res.json();
      if (data.approvalUrl) window.location.href = data.approvalUrl;
      else onError("Failed to create PayPal order");
    } catch (e: any) {
      onError(e.message || "PayPal failed");
    } finally {
      setLoading(false);
    }
  };
  
  const handleRazorpay = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/payments/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: orderTotal, orderId, currency: "INR" }),
      });
      const data = await res.json();
      if (data.orderId) {
        const options = {
          key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "",
          amount: data.amount,
          currency: data.currency,
          name: "Lumina Market",
          description: `Order ${orderId}`,
          order_id: data.orderId,
          handler: async (r: any) => {
            const verify = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpayOrderId: r.razorpay_order_id,
                razorpayPaymentId: r.razorpay_payment_id,
                razorpaySignature: r.razorpay_signature,
                orderId
              }),
            });
            const vData = await verify.json();
            if (vData.verified) onSuccess("razorpay", r);
            else onError("Verification failed");
          },
          theme: { color: "#3399cc" }
        };
        new (window as any).Razorpay(options).open();
      } else onError("Failed to create Razorpay order");
    } catch (e: any) {
      onError(e.message || "Razorpay failed");
    } finally {
      setLoading(false);
    }
  };
  
  if (isDemoModeClient()) {
    return (
      <DemoPaymentGateway
        orderId={orderId}
        orderTotal={orderTotal}
        onSuccess={() => onSuccess("demo")}
        onError={onError}
      />
    );
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border mt-6">
      <h2 className="text-xl font-bold mb-4">Payment Method</h2>
      <div className="space-y-4 mb-6">
        <label className={`flex items-center p-4 border rounded-lg cursor-pointer ${method === "stripe" ? "border-blue-500 bg-blue-50" : "border-gray-200"}`}>
          <input type="radio" checked={method === "stripe"} onChange={() => setMethod("stripe")} className="h-4 w-4"/>
          <div className="ml-3 flex-1"><div className="font-semibold">Card / BNPL</div><div className="text-sm text-gray-600">Stripe Payment Element</div></div>
        </label>
        {!requiresStripe && (
          <>
            <label className={`flex items-center p-4 border rounded-lg cursor-pointer ${method === "paypal" ? "border-blue-500 bg-blue-50" : "border-gray-200"}`}>
              <input type="radio" checked={method === "paypal"} onChange={() => setMethod("paypal")} className="h-4 w-4"/>
              <div className="ml-3 flex-1"><div className="font-semibold">PayPal</div><div className="text-sm text-gray-600">PayPal account</div></div>
            </label>
            <label className={`flex items-center p-4 border rounded-lg cursor-pointer ${method === "razorpay" ? "border-blue-500 bg-blue-50" : "border-gray-200"}`}>
              <input type="radio" checked={method === "razorpay"} onChange={() => setMethod("razorpay")} className="h-4 w-4"/>
              <div className="ml-3 flex-1"><div className="font-semibold">Razorpay</div><div className="text-sm text-gray-600">UPI, cards, wallets</div></div>
            </label>
          </>
        )}
      </div>
      {requiresStripe && <p className="mb-4 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">Subscription checkout currently requires Stripe so recurring billing can be attached to the order.</p>}
      {method === "stripe" && clientSecret && stripePromise && <Elements stripe={stripePromise} options={{ clientSecret }}><StripePaymentForm orderId={orderId} onSuccess={() => onSuccess("stripe")} onError={onError}/></Elements>}
      {method === "stripe" && !clientSecret && <div className="text-sm text-gray-500">Loading secure payment form...</div>}
      {method === "paypal" && <button onClick={handlePayPal} disabled={loading} className="w-full py-3 px-4 rounded-md font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400">{loading ? "Processing..." : `Pay $${orderTotal.toFixed(2)}`}</button>}
      {method === "razorpay" && <button onClick={handleRazorpay} disabled={loading || !razorpayLoaded} className="w-full py-3 px-4 rounded-md font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400">{loading ? "Processing..." : !razorpayLoaded ? "Loading..." : `Pay ₹${(orderTotal * 80).toFixed(2)}`}</button>}
    </div>
  );
}
