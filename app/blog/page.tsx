import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Lumina Journal — Lumina Market",
  description: "Stories and product notes from a fictional marketplace. Sample posts below show the layout a content team would use.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Lumina Journal"
      lede="Stories and product notes from a fictional marketplace. Sample posts below show the layout a content team would use."
      sections={[
        { heading: "New: How we built the booking calendar", body: "Service bookings in this demo generate two weeks of realistic time slots, skip Sundays, and confirm instantly in session storage. It is a stand-in for a real availability API." },
        { heading: "Guide: Checkout without a live payment provider", body: "When Stripe keys are absent, Lumina Market falls back to a demo card form so the purchase path never crashes. Use coupon LUMINA10 for 10% off in the demo." }
      ]}
    />
  );
}
