import { getProductBySlug } from '@/services/productService';
import Image from 'next/image';
import Link from 'next/link';
import AddToCartButton from '@/components/shop/AddToCartButton';
import ProductPricingPanel from '@/components/shop/ProductPricingPanel';
import ProductQA from '@/components/product/ProductQA';
import RecentlyViewedSection from '@/components/product/RecentlyViewedSection';
import ReviewSection from '@/components/reviews/ReviewSection';
import ProductViewTracker from '@/components/product/ProductViewTracker';
import { notFound } from 'next/navigation';

export default async function ProductDetailPage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    let product: any;

    try {
        product = await getProductBySlug(slug);
    } catch (error) {
        return notFound();
    }

    if (!product) {
        return notFound();
    }

    // Sort images so primary is first.
    const images = [...(product.product_images || [])].sort((a, b) => {
        if (a.is_primary) return -1;
        if (b.is_primary) return 1;
        return (a.display_order ?? 0) - (b.display_order ?? 0);
    });

    const primaryImage = images[0]?.image_url || '/images/placeholder.png';

    return (
        <div className="bg-white">
            <ProductViewTracker productId={product.id} />
            <div className="max-w-2xl mx-auto py-16 px-4 sm:py-24 sm:px-6 lg:max-w-7xl lg:px-8 text-black">

                <nav aria-label="Breadcrumb" className="mb-8">
                    <ol role="list" className="max-w-2xl mx-auto flex items-center space-x-2 lg:max-w-7xl">
                        <li>
                            <div className="flex items-center">
                                <Link href="/" className="mr-2 text-sm font-medium text-gray-900">
                                    Home
                                </Link>
                                <svg width={16} height={20} viewBox="0 0 16 20" fill="currentColor" aria-hidden="true" className="h-5 w-4 text-gray-300">
                                    <path d="M5.697 4.34L8.98 16.532h1.327L7.025 4.341H5.697z" />
                                </svg>
                            </div>
                        </li>
                        <li>
                            <div className="flex items-center">
                                <Link href="/products" className="mr-2 text-sm font-medium text-gray-900">
                                    Products
                                </Link>
                                <svg width={16} height={20} viewBox="0 0 16 20" fill="currentColor" aria-hidden="true" className="h-5 w-4 text-gray-300">
                                    <path d="M5.697 4.34L8.98 16.532h1.327L7.025 4.341H5.697z" />
                                </svg>
                            </div>
                        </li>
                        <li className="text-sm">
                            <span className="font-medium text-gray-500 hover:text-gray-600">
                                {product.name}
                            </span>
                        </li>
                    </ol>
                </nav>

                <div className="lg:grid lg:grid-cols-2 lg:gap-x-8 lg:items-start">

                    {/* Image gallery */}
                    <div className="flex flex-col-reverse">
                        {/* Image selector */}
                        <div className="hidden mt-6 w-full max-w-2xl mx-auto sm:block lg:max-w-none">
                            <div className="grid grid-cols-4 gap-6" aria-orientation="horizontal" role="tablist">
                                {images.map((img, idx) => (
                                    <button
                                        key={img.id}
                                        className="relative h-24 bg-white rounded-md flex items-center justify-center text-sm font-medium uppercase text-gray-900 cursor-pointer hover:bg-gray-50 focus:outline-none focus:ring focus:ring-offset-4 focus:ring-opacity-50"
                                    >
                                        <span className="sr-only">Image {idx + 1}</span>
                                        <span className="absolute inset-0 rounded-md overflow-hidden">
                                            <Image
                                                src={img.image_url}
                                                alt={img.alt_text || product.name}
                                                fill
                                                className="object-center object-cover"
                                            />
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="w-full aspect-w-1 aspect-h-1 bg-gray-100 rounded-lg overflow-hidden aspect-square relative">
                            <Image
                                src={primaryImage}
                                alt={product.name}
                                fill
                                className="w-full h-full object-center object-cover"
                                sizes="(max-width: 1024px) 100vw, 50vw"
                                priority
                            />
                        </div>
                    </div>

                    {/* Product info */}
                    <div className="mt-10 px-4 sm:px-0 sm:mt-16 lg:mt-0">
                        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">{product.name}</h1>

                        <ProductPricingPanel
                            basePrice={product.base_price}
                            compareAtPrice={product.compare_at_price}
                            isSubscription={product.is_subscription}
                            subscriptionPlans={product.subscription_plans}
                        />

                        <div className="mt-6">
                            <h3 className="sr-only">Description</h3>
                            <div
                                className="text-base text-gray-700 space-y-6"
                                dangerouslySetInnerHTML={{ __html: product.description || product.short_description || 'No description available.' }}
                            />
                        </div>

                        <div className="mt-10">
                            <h2 className="text-sm font-medium text-gray-900">Variants & Options</h2>

                            <div className="mt-4 flex flex-col gap-4 text-sm text-gray-500">
                                {product.product_variants && product.product_variants.length > 0 ? (
                                    product.product_variants.map((variant: any) => (
                                        <div key={variant.id} className="border p-4 rounded-md">
                                            <div className="font-semibold text-gray-900 text-lg">SKU: {variant.sku}</div>
                                            <div className="flex gap-4">
                                                {variant.color && <span>Color: {variant.color}</span>}
                                                {variant.size && <span>Size: {variant.size}</span>}
                                                {variant.material && <span>Material: {variant.material}</span>}
                                            </div>
                                            {variant.price_adjustment ? (
                                                <div className="mt-1 text-green-600">
                                                    Price Adjustment: +${variant.price_adjustment}
                                                </div>
                                            ) : null}
                                        </div>
                                    ))
                                ) : (
                                    <p>Standard Edition</p>
                                )}
                            </div>
                        </div>

                        <AddToCartButton
                            productId={product.id}
                            hasVariants={product.product_variants && product.product_variants.length > 0}
                        />
                    </div>
                </div>
            </div>

            <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:max-w-7xl lg:px-8 pb-16 space-y-12">
                <ReviewSection
                    productId={product.id}
                    averageRating={product.average_rating ?? 4.5}
                    reviewCount={product.review_count ?? 0}
                />
                <ProductQA productId={product.id} />
                <RecentlyViewedSection excludeId={product.id} />
            </div>
        </div>
    );
}
