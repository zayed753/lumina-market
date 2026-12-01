"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getDemoBookingSlots } from "@/lib/demo/fallbacks";

// Define simpler props for testing / integration
interface CalendarProps {
    serviceId: string;
    basePrice: number;
    serviceName: string;
}

export default function Calendar({ serviceId, basePrice, serviceName }: CalendarProps) {
    const router = useRouter();

    const [slots, setSlots] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedDate, setSelectedDate] = useState<string>("");
    const [selectedSlot, setSelectedSlot] = useState<any | null>(null);

    // Fake booking form states
    const [bookingLoading, setBookingLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [customerName, setCustomerName] = useState("");
    const [customerEmail, setCustomerEmail] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [notes, setNotes] = useState("");

    useEffect(() => {
        // Generate next 7 days for the date picker
        const today = new Date();
        const dates = Array.from({ length: 14 }).map((_, i) => {
            const d = new Date(today);
            d.setDate(d.getDate() + i);
            return d.toISOString().split("T")[0]; // YYYY-MM-DD
        });

        // Load slots from the API
        const fetchSlots = async () => {
            try {
                setLoading(true);
                // Start date is roughly today, end date +14 days
                const start = dates[0];
                const dEnd = new Date(today);
                dEnd.setDate(dEnd.getDate() + 14);
                const end = dEnd.toISOString().split("T")[0];

                const res = await fetch(`/api/booking-slots/availability?productId=${serviceId}&startDate=${start}&endDate=${end}`);
                const data = await res.json();

                if (data.slots && Array.isArray(data.slots) && data.slots.length > 0) {
                    setSlots(data.slots);
                } else {
                    setSlots(getDemoBookingSlots(serviceId));
                }
            } catch (err: any) {
                console.error("Failed to load slots", err);
                setSlots(getDemoBookingSlots(serviceId));
            } finally {
                setLoading(false);
            }
        };

        fetchSlots();
        // Default select first date
        setSelectedDate(dates[0]);

    }, [serviceId]);

    // Group slots by YYYY-MM-DD
    const slotsByDate = slots.reduce((acc, slot) => {
        const datePart = slot.start_time.split("T")[0];
        if (!acc[datePart]) acc[datePart] = [];
        acc[datePart].push(slot);
        return acc;
    }, {} as Record<string, any[]>);

    const availableDates = Object.keys(slotsByDate).sort();

    const handleBook = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedSlot) return;

        setBookingLoading(true);
        setError(null);

        try {
            const res = await fetch(`/api/bookings`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    booking_slot_id: selectedSlot.id,
                    product_id: serviceId,
                    start_time: selectedSlot.start_time,
                    end_time: selectedSlot.end_time,
                    customer_name: customerName,
                    customer_email: customerEmail,
                    customer_phone: customerPhone,
                    notes: notes
                })
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Failed to create booking");
            }

            // Booking successful
            router.push(`/book/success?bookingId=${data.booking.id}`);

        } catch (err: any) {
            setError(err.message);
            setBookingLoading(false);
        }
    };

    return (
        <div className="w-full flex justify-between space-x-2 flex-col space-y-6">

            {/* Date Picker Row */}
            <div className="flex space-x-3 overflow-x-auto pb-2 scrollbar-hide">
                {/* We just show slots that actually have availability, or some empty ones. 
            For best UX, we show unique dates from the available dates. */}
                {loading ? (
                    <div className="w-full h-20 flex justify-center items-center">
                        <span className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></span>
                    </div>
                ) : availableDates.length === 0 ? (
                    <div className="p-4 bg-yellow-50 text-yellow-800 rounded-md border border-yellow-200">
                        No dates with availability found.
                    </div>
                ) : (
                    availableDates.map(dateStr => {
                        const d = new Date(dateStr);
                        const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
                        const dayNum = d.toLocaleDateString('en-US', { day: 'numeric' });
                        const monthName = d.toLocaleDateString('en-US', { month: 'short' });

                        const isSelected = selectedDate === dateStr;

                        return (
                            <button
                                key={dateStr}
                                type="button"
                                onClick={() => { setSelectedDate(dateStr); setSelectedSlot(null); }}
                                className={`flex flex-col items-center justify-center min-w-[80px] h-[80px] rounded-lg border transition-colors ${isSelected
                                        ? 'bg-blue-600 text-white border-blue-600'
                                        : 'bg-white text-gray-700 border-gray-200 hover:border-blue-300 hover:bg-blue-50'
                                    }`}
                            >
                                <span className="text-xs uppercase font-medium">{dayName}</span>
                                <span className="text-2xl font-bold">{dayNum}</span>
                                <span className="text-xs">{monthName}</span>
                            </button>
                        );
                    })
                )}
            </div>

            {/* Time Slots for Selected Date */}
            {selectedDate && slotsByDate[selectedDate] && (
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <h3 className="font-medium text-gray-900 mb-4 flex items-center">
                        <svg className="w-5 h-5 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        Available Times on {new Date(selectedDate).toLocaleDateString()}
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {slotsByDate[selectedDate].map((slot: any) => {
                            const time = new Date(slot.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                            const isSelected = selectedSlot?.id === slot.id;
                            const price = slot.price_override || basePrice;

                            return (
                                <button
                                    key={slot.id}
                                    type="button"
                                    onClick={() => setSelectedSlot(slot)}
                                    className={`px-4 py-3 rounded text-sm font-medium border transition-colors ${isSelected
                                            ? 'bg-blue-100 border-blue-500 text-blue-800 shadow-sm ring-1 ring-blue-500'
                                            : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                                        }`}
                                >
                                    <span className="block">{time}</span>
                                    <span className={`block text-xs mt-1 ${isSelected ? 'text-blue-600' : 'text-gray-500'}`}>
                                        ${price.toFixed(2)}
                                    </span>
                                </button>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* Booking Form */}
            {selectedSlot && (
                <div className="bg-white p-6 mt-6 rounded-lg shadow-md border border-gray-200">
                    <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2">Complete your booking</h3>

                    <form onSubmit={handleBook} className="space-y-4">
                        {error && (
                            <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded text-sm mb-4">
                                {error}
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="name">Full Name *</label>
                                <input
                                    type="text"
                                    required
                                    id="name"
                                    value={customerName}
                                    onChange={(e) => setCustomerName(e.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="John Doe"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="email">Email Address *</label>
                                <input
                                    type="email"
                                    required
                                    id="email"
                                    value={customerEmail}
                                    onChange={(e) => setCustomerEmail(e.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="john@example.com"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="phone">Phone Number</label>
                            <input
                                type="tel"
                                id="phone"
                                value={customerPhone}
                                onChange={(e) => setCustomerPhone(e.target.value)}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                placeholder="+1 (555) 123-4567"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="notes">Special Notes / Requirements</label>
                            <textarea
                                id="notes"
                                rows={3}
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                placeholder="Any requests for the appointment..."
                            ></textarea>
                        </div>

                        <div className="pt-4 border-t border-gray-200 flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-500">Total charge</p>
                                <p className="text-xl font-bold text-gray-900">${(selectedSlot.price_override || basePrice).toFixed(2)}</p>
                            </div>
                            <button
                                type="submit"
                                disabled={bookingLoading}
                                className={`inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-blue-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 hover:bg-blue-700 ${bookingLoading ? 'opacity-50 cursor-not-allowed' : ''
                                    }`}
                            >
                                {bookingLoading ? 'Processing...' : 'Confirm Booking'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

        </div>
    );
}