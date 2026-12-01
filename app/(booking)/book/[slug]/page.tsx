import { getProductBySlug } from '@/services/productService';
import { notFound } from 'next/navigation';
import Calendar from '@/components/booking/Calendar';

export const dynamic = 'force-dynamic';

export default async function BookingServicePage({
    params
}: {
    params: Promise<{ slug: string }>
}) {
    const { slug } = await params;
    const service = await getProductBySlug(slug) as any;

    if (!service) {
        notFound();
    }

    // Find primary image or use first one
    const primaryImage = service.product_images?.find((img: any) => img.is_primary)?.image_url
        || service.product_images?.[0]?.image_url
        || '/images/placeholder.png'; // Fallback if no image

    return (
        <div className="bg-gray-50 min-h-screen py-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

                <div className="bg-white rounded-lg shadow overflow-hidden flex flex-col lg:flex-row">
                    <div className="lg:w-1/3 bg-gray-100 p-8 border-b lg:border-b-0 lg:border-r border-gray-200">
                        <div className="relative aspect-square w-full rounded-md overflow-hidden bg-gray-200 mb-6">
                            <img
                                src={primaryImage}
                                alt={service.name}
                                className="object-cover object-center w-full h-full"
                            />
                        </div>
                        <h1 className="text-2xl font-bold text-gray-900 mb-2">{service.name}</h1>
                        <p className="text-xl text-blue-600 font-semibold mb-4">${service.base_price.toFixed(2)}</p>
                        <div className="mt-4 prose prose-sm text-gray-600">
                            <p>{service.description || "No description provided."}</p>
                        </div>
                    </div>

                    <div className="lg:w-2/3 p-8">
                        <h2 className="text-xl font-bold text-gray-900 mb-6">Select a Date & Time</h2>

                        {/* Booking Calendar Widget */}
                        <Calendar serviceId={service.id} basePrice={service.base_price} serviceName={service.name} />

                    </div>
                </div>
            </div>
        </div>
    );
}
