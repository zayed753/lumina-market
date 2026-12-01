import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Health & safety — Lumina Market",
  description: "A short stand-in for store health policies. Lumina Market is a digital demo and has no physical locations.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Health & safety"
      lede="A short stand-in for store health policies. Lumina Market is a digital demo and has no physical locations."
      sections={[
        { heading: "What this would cover", body: "A live retailer would publish vaccination, masking, or fulfillment-safety updates here. This page is kept so older template links do not 404." }
      ]}
    />
  );
}
