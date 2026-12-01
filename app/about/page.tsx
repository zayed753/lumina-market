import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "About Lumina Market — Lumina Market",
  description: "A portfolio demo of a modern marketplace: shop products, book services, and run seller or admin operations — all without a backend.",
};

export default function Page() {
  return (
    <CompanyPage
      title="About Lumina Market"
      lede="A portfolio demo of a modern marketplace: shop products, book services, and run seller or admin operations — all without a backend."
      sections={[
        { heading: "What this project is", body: "Lumina Market is a full-stack ecommerce and booking demo. Guests can browse a 108-item catalog, complete checkout with demo shipping and payment, and book service appointments. Switch into Demo Customer, Demo Seller, or Demo Admin to explore the matching dashboards." },
        { heading: "Built to show craft", body: "The app is designed as a client-ready walkthrough: product search and filters, cart and coupons, order tracking, gift cards, returns, loyalty, and a back office for products, orders, bookings, and promotions. Demo mode runs with zero environment variables." },
        { heading: "A note on branding", body: "Lumina Market is a fictional storefront created for portfolio use. It is not a live retailer and does not process real payments." }
      ]}
    />
  );
}
