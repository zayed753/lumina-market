import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Returns & replacements — Lumina Market",
  description: "Most demo orders can be returned from your account. This is a simulated policy, not a real returns desk.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Returns & replacements"
      lede="Most demo orders can be returned from your account. This is a simulated policy, not a real returns desk."
      sections={[
        { heading: "Window", body: "In this story, unused items can be returned within 30 days. Start a return from Account → Returns or from an order in Your Orders." },
        { heading: "Services", body: "Booked appointments can be cancelled or rescheduled from Your Bookings when signed in as Demo Customer." }
      ]}
    />
  );
}
