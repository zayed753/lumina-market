import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Terms of Use — Lumina Market",
  description: "Lumina Market is a portfolio demonstration. These terms describe the demo, not a commercial service.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Terms of Use"
      lede="Lumina Market is a portfolio demonstration. These terms describe the demo, not a commercial service."
      sections={[
        { heading: "Use of the site", body: "You may explore the catalog, complete simulated checkout, and use demo dashboards. Do not enter real payment card data or sensitive personal information." },
        { heading: "No real transactions", body: "Orders, bookings, gift cards, and payouts are stored in your browser session and disappear when the tab closes. Nothing is billed." },
        { heading: "Full terms", body: "The canonical Terms of Use page is also available at /terms." }
      ]}
    />
  );
}
