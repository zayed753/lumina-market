import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Advertise with us — Lumina Market",
  description: "A placeholder for sponsored placements on Lumina Market.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Advertise with us"
      lede="A placeholder for sponsored placements on Lumina Market."
      sections={[
        { heading: "Ad products", body: "A live marketplace would offer homepage takeovers, category sponsorships, and sponsored search. This demo does not sell advertising." }
      ]}
    />
  );
}
