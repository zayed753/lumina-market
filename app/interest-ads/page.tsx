import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Interest-based ads — Lumina Market",
  description: "How a live Lumina Market would use cookies for advertising — and what this demo actually does.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Interest-based ads"
      lede="How a live Lumina Market would use cookies for advertising — and what this demo actually does."
      sections={[
        { heading: "Demo behavior", body: "The cookie banner stores your choice in localStorage only. We do not run advertising networks or share data with advertisers." },
        { heading: "Your choices", body: "Use the banner to accept or reject analytics and marketing cookies. See the Privacy Notice for the full demo disclosure." }
      ]}
    />
  );
}
