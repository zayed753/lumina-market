import { HERO_IMAGES, categoryImage } from '@/lib/demo/images';
import DemoMarketingPage from '@/components/demo/DemoMarketingPage';

const REGISTRY_ITEMS = [
  { title: 'Wedding Registry', subtitle: 'Curated home & kitchen essentials', image: categoryImage('home-living'), href: '/products?category=home-living' },
  { title: 'Baby Registry', subtitle: 'Everything for the new arrival', image: categoryImage('toys-games'), href: '/products?category=toys-games' },
  { title: 'Housewarming', subtitle: 'Make their new place feel like home', image: HERO_IMAGES[0], href: '/products?category=home-living' },
];

export default function RegistryPage() {
  return (
    <DemoMarketingPage
      title="Gift Registry"
      description={"Create and share wish lists for life's milestones. Fully simulated in this portfolio demo."}
      items={REGISTRY_ITEMS}
      cta={{ label: 'Start shopping', href: '/products' }}
    />
  );
}
