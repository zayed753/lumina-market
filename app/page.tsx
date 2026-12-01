import Image from 'next/image';
import Link from 'next/link';
import { getBestSellersByCategory } from '@/services/productService';
import { getCategories } from '@/services/categoryService';
import ProductCarouselSection from '@/components/shop/ProductCarouselSection';
import HeroCarousel from '@/components/shop/HeroCarousel';
import { getDemoHeroSlides } from '@/lib/demo/data';
import { isDemoMode } from '@/lib/demo/isDemoMode';
import { createClient } from '@/lib/supabase/server';

async function getHeroSlides() {
  if (isDemoMode()) return getDemoHeroSlides();

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('hero_slides')
      .select('id, title, subtitle, cta_label, cta_url, bg_color, image_url, display_order')
      .eq('is_active', true)
      .order('display_order', { ascending: true });
    return data ?? [];
  } catch {
    return [];
  }
}

export default async function HomePage() {
  let categories: any[] = [];
  let carouselData: any[] = [];
  let heroSlides: any[] = [];

  try {
    [heroSlides, categories] = await Promise.all([getHeroSlides(), getCategories()]);
    const topCategories = categories.slice(0, 6);
    const productPromises = topCategories.map((category: any) =>
      getBestSellersByCategory(category.slug, 15)
        .then(products => ({ category, products }))
    );
    carouselData = await Promise.all(productPromises);
  } catch (error) {
    console.error('Error loading homepage data:', error);
  }

  const validCarousels = carouselData.filter(data => data.products && data.products.length > 0);
  const gridCategories = categories.slice(0, 8);

  return (
    <main className="min-h-screen bg-[#eaeded]">
      {/* Hero Carousel — DB-backed, admin-editable */}
      <HeroCarousel slides={heroSlides} />

      {/* Featured Category Cards — from DB */}
      <div className="container mx-auto px-4 -mt-32 relative z-10">
        {gridCategories.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {gridCategories.map((cat: any) => (
              <div key={cat.id} className="bg-white p-6 shadow-sm">
                <h3 className="text-xl font-bold mb-4">{cat.name}</h3>
                <div className="mb-4">
                  {cat.image_url ? (
                    <Image
                      src={cat.image_url}
                      alt={cat.name}
                      width={300}
                      height={300}
                      className="w-full object-cover aspect-square"
                    />
                  ) : (
                    <div className="w-full aspect-square bg-gray-100 flex items-center justify-center rounded">
                      <span className="text-gray-400 text-sm">No image</span>
                    </div>
                  )}
                  {cat.description && (
                    <p className="text-xs mt-1 text-gray-500 line-clamp-2">{cat.description}</p>
                  )}
                </div>
                <Link
                  href={`/products?category=${cat.slug}`}
                  className="text-sm text-[#007185] hover:text-[#c7511f] hover:underline"
                >
                  Shop {cat.name}
                </Link>
              </div>
            ))}
          </div>
        ) : (
          /* Fallback placeholder cards when no categories in DB yet */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {['Electronics', 'Home & Kitchen', 'Clothing', 'Books'].map((name) => (
              <div key={name} className="bg-white p-6 shadow-sm">
                <h3 className="text-xl font-bold mb-4">{name}</h3>
                <div className="w-full aspect-square bg-gray-100 flex items-center justify-center rounded mb-4">
                  <span className="text-gray-400 text-sm">Add products</span>
                </div>
                <Link href="/products" className="text-sm text-[#007185] hover:text-[#c7511f] hover:underline">
                  Shop {name}
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Product Carousels */}
      <div className="bg-white">
        {validCarousels.map((data, index) => (
          <ProductCarouselSection
            key={data.category.id}
            title={`Best Sellers in ${data.category.name}`}
            products={data.products}
            viewAllLink={`/products?category=${data.category.slug}`}
            className={index % 2 === 0 ? 'bg-white' : 'bg-[#f7f8f8]'}
          />
        ))}
      </div>
    </main>
  );
}
