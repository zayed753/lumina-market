import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Publish with Lumina — Lumina Market",
  description: "A stand-in page for a self-publishing or brand-content program.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Publish with Lumina"
      lede="A stand-in page for a self-publishing or brand-content program."
      sections={[
        { heading: "Not a live service", body: "This route exists so footer navigation stays complete. Digital publishing is not enabled in the demo." }
      ]}
    />
  );
}
