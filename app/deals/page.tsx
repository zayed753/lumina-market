import { HERO_IMAGES } from '@/lib/demo/images';
import DemoMarketingPage from '@/components/demo/DemoMarketingPage';
import { getSeedProducts } from '@/lib/demo/seed/catalog';

export default function DealsPage() {
  const deals = getSeedProducts()
    .filter((p) => p.compare_at_price != null)
    .slice(0, 9)
    .map((p) => ({
      title: p.name,
      subtitle: `Save ${Math.round((1 - p.base_price / (p.compare_at_price ?? p.base_price)) * 100)}% today`,
      price: `$${p.base_price.toFixed(2)}`,
      badge: 'Deal',
      image: p.product_images[0]?.image_url ?? HERO_IMAGES[0],
      href: `/products/${p.slug}`,
    }));

  return (
    <DemoMarketingPage
      title={"Today's Deals"}
      description="Limited-time offers across electronics, fashion, home, and more — refreshed for our portfolio demo."
      items={deals}
      cta={{ label: 'Shop all products', href: '/products' }}
    />
  );
}
