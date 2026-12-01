import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Terms of Service — Lumina Market',
    description: 'Terms and conditions for using our platform.',
};

export default function TermsPage() {
    const updated = 'April 10, 2026';

    return (
        <div className="max-w-3xl mx-auto px-4 py-16 prose prose-gray">
            <h1>Terms of Service</h1>
            <p className="rounded-lg bg-teal-50 border border-teal-100 px-4 py-3 text-sm text-teal-900">Lumina Market is a portfolio demo. In demo mode, data stays in your browser session and is not sent to a production database or payment processor.</p>
            <p className="text-gray-500 text-sm">Last updated: {updated}</p>

            <h2>1. Acceptance of Terms</h2>
            <p>
                By creating an account or using this Platform, you agree to these Terms of Service.
                If you do not agree, please do not use the Platform.
            </p>

            <h2>2. Eligibility</h2>
            <p>
                You must be at least 18 years old (or the age of majority in your jurisdiction) to create an account
                and make purchases.
            </p>

            <h2>3. User Accounts</h2>
            <ul>
                <li>You are responsible for maintaining the confidentiality of your login credentials.</li>
                <li>You must notify us immediately of any unauthorised use of your account.</li>
                <li>One account per person. Creating multiple accounts to abuse promotions is prohibited.</li>
            </ul>

            <h2>4. Purchases & Payments</h2>
            <ul>
                <li>All prices are in the displayed currency. Currency conversion is approximate.</li>
                <li>Payment is processed securely via Stripe, PayPal, or Razorpay.</li>
                <li>You agree not to initiate fraudulent chargebacks. Fraudulent chargebacks may result in account suspension.</li>
            </ul>

            <h2>5. Returns & Refunds</h2>
            <p>
                Our return policy allows returns within 30 days of delivery for most items. See the{' '}
                <a href="/account/returns">Returns Centre</a> for details. Refunds are processed to the original
                payment method within 5–10 business days.
            </p>

            <h2>6. Seller Obligations</h2>
            <p>
                Sellers on our marketplace agree to: maintain accurate product listings, fulfil orders promptly,
                comply with all applicable laws, and not sell prohibited items. We reserve the right to suspend
                seller accounts for policy violations.
            </p>

            <h2>7. Prohibited Conduct</h2>
            <ul>
                <li>Using the Platform for unlawful purposes.</li>
                <li>Submitting false reviews or engaging in review manipulation.</li>
                <li>Attempting to access other users' accounts or data.</li>
                <li>Scraping, automated access, or denial-of-service attacks.</li>
            </ul>

            <h2>8. Intellectual Property</h2>
            <p>
                Platform content (logos, UI, copy) is owned by us. Product images and descriptions belong to
                the respective sellers. You may not reproduce or redistribute Platform content without permission.
            </p>

            <h2>9. Limitation of Liability</h2>
            <p>
                To the maximum extent permitted by law, we are not liable for indirect, incidental, or
                consequential damages arising from your use of the Platform.
            </p>

            <h2>10. Governing Law</h2>
            <p>
                These Terms are governed by the laws of the jurisdiction in which we are incorporated.
                Disputes shall be resolved by binding arbitration, except where prohibited by law.
            </p>

            <h2>11. Changes to Terms</h2>
            <p>
                We may update these Terms. We will notify registered users by email for material changes.
                Continued use of the Platform after changes constitutes acceptance.
            </p>

            <h2>12. Contact</h2>
            <p>
                For questions about these Terms, please open a support ticket via{' '}
                <a href="/account/support">My Account → Support</a>.
            </p>
        </div>
    );
}
