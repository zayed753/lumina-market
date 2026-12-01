import Link from 'next/link';
import ProductCarousel from './ProductCarousel';

interface Product {
  id: string;
  name: string;
  slug: string;
  base_price: number;
  compare_at_price?: number;
  product_categories?: { name: string; slug: string } | null;
  product_images?: Array<{ image_url: string; is_primary: boolean }> | null;
}

interface ProductCarouselSectionProps {
  title: string;
  products: Product[];
  viewAllLink?: string;
  className?: string;
}

export default function ProductCarouselSection({
  title,
  products,
  viewAllLink,
  className = '',
}: ProductCarouselSectionProps) {
  return (
    <section className={`py-8 ${className}`}>
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
          {viewAllLink && (
            <Link
              href={viewAllLink}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors"
            >
              See all →
            </Link>
          )}
        </div>

        {/* Carousel */}
        <ProductCarousel products={products} />
      </div>
    </section>
  );
}
