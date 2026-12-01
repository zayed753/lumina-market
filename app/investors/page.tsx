import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Investor relations — Lumina Market",
  description: "Lumina Market is a portfolio project, not a fundraising company. This page stands in for an investor relations hub.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Investor relations"
      lede="Lumina Market is a portfolio project, not a fundraising company. This page stands in for an investor relations hub."
      sections={[
        { heading: "Company status", body: "There is no offering, stock, or financial disclosure attached to this demo. Figures you see in admin dashboards are seeded sample data." },
        { heading: "Press", body: "For questions about the project itself, treat this as a public code sample — not a live business." }
      ]}
    />
  );
}
