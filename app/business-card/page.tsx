import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Lumina Business — Lumina Market",
  description: "A placeholder for a business charge card or net-terms product.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Lumina Business"
      lede="A placeholder for a business charge card or net-terms product."
      sections={[
        { heading: "Demo only", body: "No financial product is offered. Store credit and gift cards in this demo are simulated." }
      ]}
    />
  );
}
