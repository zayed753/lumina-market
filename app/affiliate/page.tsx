import CompanyPage from '@/components/content/CompanyPage';

export const metadata = {
  title: "Affiliate program — Lumina Market",
  description: "Share Lumina Market and earn demo referral credit. No real commissions are paid.",
};

export default function Page() {
  return (
    <CompanyPage
      title="Affiliate program"
      lede="Share Lumina Market and earn demo referral credit. No real commissions are paid."
      sections={[
        { heading: "How it works", body: "Sign in as Demo Customer and open Referrals in your account. You will see a sample referral code, link, and earnings history." },
        { heading: "Rules", body: "In production this program would include cookie windows, payout thresholds, and prohibited-promotion rules. Here it is illustrative only." }
      ]}
    />
  );
}
