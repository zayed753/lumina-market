import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Shipping rates & policies — Lumina Market",
  description: "Demo shipping options are always available once you enter an address at checkout.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Shipping rates & policies"
      lede="Demo shipping options are always available once you enter an address at checkout."
      sections={[
        { heading: "Options", body: "Standard Shipping is free over $50 (otherwise $5.99, 5–7 business days). Express is $12.99 (2–3 business days). Overnight is $24.99 (1 business day)." },
        { heading: "Where we ship", body: "The demo accepts any country in the checkout form and always returns the three methods above. A production store would restrict zones and carriers by destination." },
        { heading: "Tracking", body: "After a demo order is placed, open Track order to see a sample Lumina Express timeline." }
      ]}
    />
  );
}
