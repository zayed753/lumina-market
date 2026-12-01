'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarDays } from 'lucide-react';

export default function AccountBookingsPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/bookings')
      .then((response) => response.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
          return;
        }
        setBookings(data.bookings ?? data ?? []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="max-w-5xl mx-auto px-4 py-10 text-gray-500">Loading your bookings...</div>;
  }

  const list = Array.isArray(bookings) ? bookings : [];

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <div className="flex items-center gap-3 mb-8">
        <CalendarDays className="w-6 h-6 text-teal-600" />
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Your Bookings</h1>
          <p className="text-sm text-gray-500">Upcoming and past service appointments.</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {list.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center text-gray-500">
          <p className="mb-4">No bookings yet.</p>
          <Link href="/services" className="text-teal-700 font-medium hover:underline">
            Browse bookable services
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((booking: any) => (
            <div key={booking.id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="font-semibold text-gray-900">
                    {booking.product?.name ?? booking.service_name ?? 'Service booking'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {booking.booking_slot?.start_time
                      ? new Date(booking.booking_slot.start_time).toLocaleString()
                      : booking.start_time
                        ? new Date(booking.start_time).toLocaleString()
                        : ''}
                  </p>
                </div>
                <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 w-fit">
                  {booking.status ?? 'confirmed'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
