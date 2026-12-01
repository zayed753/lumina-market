import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Help Center — Lumina Market",
  description: "Find answers about orders, bookings, selling, and this demo itself.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Help Center"
      lede="Find answers about orders, bookings, selling, and this demo itself."
      sections={[
        { heading: "Popular topics", body: "Track an order, start a return, or book a service from the Customer Service page. Sellers can open the seller dashboard with Demo Seller. Admins can use Demo Admin." },
        { heading: "Need a person?", body: "Open a support ticket from Account → Support after signing in as Demo Customer. Replies in this demo are simulated." }
      ]}
    />
  );
}
