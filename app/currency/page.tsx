import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Currency converter — Lumina Market",
  description: "Browse prices in USD, EUR, GBP, CAD, AUD, INR, or BDT.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Currency converter"
      lede="Browse prices in USD, EUR, GBP, CAD, AUD, INR, or BDT."
      sections={[
        { heading: "How to switch", body: "Use the currency control in the header (visible on tablet and desktop). Amounts convert from a USD base using built-in fallback rates so the demo works offline." }
      ]}
    />
  );
}
