import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Our approach — Lumina Market",
  description: "How this demo thinks about quality, safety, and trustworthy product data.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Our approach"
      lede="How this demo thinks about quality, safety, and trustworthy product data."
      sections={[
        { heading: "Catalog quality", body: "Every product is seeded with ratings, Q&A, and unique customer reviews. Images are category-matched photography, not random placeholders." },
        { heading: "Safety", body: "A production store would add compliance copy, ingredient or material data, and recall notices here." }
      ]}
    />
  );
}
