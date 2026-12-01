import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Lumina Rewards — Lumina Market",
  description: "Earn points on demo orders and redeem them for store credit.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Lumina Rewards"
      lede="Earn points on demo orders and redeem them for store credit."
      sections={[
        { heading: "How points work", body: "The Demo Customer account starts with Gold-tier points and a redemption history. Place a demo order to see new points added in the session." },
        { heading: "Open your rewards", body: "Go to Account → Rewards after signing in as Demo Customer." }
      ]}
    />
  );
}
