import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Host a service hub — Lumina Market",
  description: "Service professionals can list bookable appointments on Lumina Market.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Host a service hub"
      lede="Service professionals can list bookable appointments on Lumina Market."
      sections={[
        { heading: "Get started", body: "Use Demo Seller to open the seller dashboard, or start from Sell on Lumina Market to see the onboarding flow. Bookings appear in both the seller and admin calendars." }
      ]}
    />
  );
}
