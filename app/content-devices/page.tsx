import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Manage content & devices — Lumina Market",
  description: "A placeholder account page for digital purchases and registered devices.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Manage content & devices"
      lede="A placeholder account page for digital purchases and registered devices."
      sections={[
        { heading: "Not used in this demo", body: "Lumina Market does not sell digital entitlements in the current catalog. Use Your Account for orders and profile settings." }
      ]}
    />
  );
}
