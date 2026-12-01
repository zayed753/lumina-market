import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Lumina devices — Lumina Market",
  description: "A placeholder merchandising page for branded hardware. The live catalog lives under Electronics.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Lumina devices"
      lede="A placeholder merchandising page for branded hardware. The live catalog lives under Electronics."
      sections={[
        { heading: "Shop electronics", body: "Browse earbuds, wearables, and accessories in the Electronics category. This page would normally feature exclusive device bundles." }
      ]}
    />
  );
}
