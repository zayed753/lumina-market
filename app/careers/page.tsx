import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Careers — Lumina Market",
  description: "We are not hiring — this is a portfolio storefront. The page exists so every footer link in the demo leads somewhere complete.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Careers"
      lede="We are not hiring — this is a portfolio storefront. The page exists so every footer link in the demo leads somewhere complete."
      sections={[
        { heading: "Open roles", body: "There are no open roles at Lumina Market because this is a demonstration site. In a production store this page would list engineering, design, and operations positions." },
        { heading: "How hiring would work", body: "A live version would include role descriptions, location or remote options, and a form that posts to an applicant-tracking system." }
      ]}
    />
  );
}
