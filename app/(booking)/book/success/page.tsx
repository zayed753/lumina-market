"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function BookingSuccessContent() {
    const searchParams = useSearchParams();
    const bookingId = searchParams.get("bookingId");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (bookingId) {
            setTimeout(() => {
                setLoading(false);
            }, 1000);
        } else {
            setLoading(false);
        }
    }, [bookingId]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-xl font-medium text-gray-600">Verifying your booking...</div>
            </div>
        );
    }

    if (!bookingId) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4 text-center text-black">
                <h1 className="text-3xl font-bold text-red-600 mb-4">Booking Not Found</h1>
                <p className="text-gray-600 mb-8">We couldn't find the booking associated with this request.</p>
                <Link href="/services" className="text-blue-600 hover:text-blue-700 font-medium">
                    Return to Services
                </Link>
            </div>
        );
    }

    return (
        <div className="bg-gray-50 min-h-screen py-16 px-4 text-black">
            <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="bg-blue-600 text-white text-center py-12 px-6">
                    <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-blue-500 mb-6">
                        <svg className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <h1 className="text-3xl font-bold mb-2">Booking Confirmed!</h1>
                    <p className="text-blue-100 text-lg">Thank you for your reservation.</p>
                    <div className="mt-4 font-mono select-all bg-blue-700 bg-opacity-30 inline-block px-4 py-2 rounded">
                        Booking #{bookingId.substring(0, 8).toUpperCase()}
                    </div>
                </div>

                <div className="p-8">
                    <h2 className="text-xl font-semibold mb-6">Booking Details</h2>
                    <div className="bg-gray-50 rounded-lg p-6 border border-gray-100 mb-8">
                        <h3 className="text-base font-semibold mb-4 text-gray-900">What happens next?</h3>
                        <p className="text-gray-600">You will receive an email confirmation shortly with all the details of your appointment. If you need to make any changes, you can do so through your dashboard or by giving us a call.</p>
                    </div>
                    <div className="mt-10 flex justify-center space-x-4">
                        <Link href="/services" className="bg-white text-gray-600 hover:text-gray-900 border border-gray-300 font-medium py-3 px-6 rounded-lg transition-colors">
                            Book Another
                        </Link>
                        <Link href="/account" className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg transition-colors">
                            View My Bookings
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function BookingSuccessPage() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-gray-50">Verifying your booking...</div>}>
            <BookingSuccessContent />
        </Suspense>
    );
}