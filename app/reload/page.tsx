import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Reload your balance — Lumina Market",
  description: "Add store credit in the demo — no real payment is taken.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Reload your balance"
      lede="Add store credit in the demo — no real payment is taken."
      sections={[
        { heading: "Store credit", body: "Demo Customer already has sample store credit. Checkout can apply it in a production build; here you can review the balance under Account → Store Credit." }
      ]}
    />
  );
}
