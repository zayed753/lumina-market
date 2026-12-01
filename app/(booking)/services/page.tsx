import { getProducts } from '@/services/productService';
import ProductCard from '@/components/shop/ProductCard';

export const dynamic = 'force-dynamic';

export default async function ServicesPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const resolvedSearchParams = await searchParams;
    const page = typeof resolvedSearchParams.page === 'string' ? parseInt(resolvedSearchParams.page, 10) : 1;
    const limit = 20;

    // We fetch products with type 'service' or 'booking'
    // Since we don't have OR natively on getProducts unless we edit it again, we'll try 'booking' and if empty we could try 'service'. 
    // We'll just fetch 'booking' first.
    let result = await getProducts({ product_type: 'booking' }, page, limit);
    let services = result.products as any[];

    if (services.length === 0) {
        result = await getProducts({ product_type: 'service' }, page, limit);
        services = result.products as any[];
    }

    return (
        <div className="bg-slate-50 min-h-screen py-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center max-w-3xl mx-auto mb-12">
                    <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Book Professional Services</h1>
                    <p className="mt-4 text-lg text-slate-600">
                        Cleaning, wellness, design, and more — pick a time slot and confirm instantly.
                    </p>
                </div>

                {services.length === 0 ? (
                    <div className="text-center py-20 bg-gray-50 rounded-lg border border-gray-200">
                        <h2 className="text-xl font-medium text-gray-700">No services currently available.</h2>
                        <p className="mt-2 text-gray-500">Please check back later.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-10 gap-x-6 xl:gap-x-8">
                        {services.map((service) => (
                            <ProductCard
                                key={service.id}
                                product={service}
                                // Override the URL to take us to the booking detail flow
                                hrefOverride={`/book/${service.slug}`}
                                buttonText="Book Now"
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
