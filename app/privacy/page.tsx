import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Privacy Policy — Lumina Market',
    description: 'How we collect, use, and protect your personal data.',
};

export default function PrivacyPage() {
    const updated = 'April 10, 2026';

    return (
        <div className="max-w-3xl mx-auto px-4 py-16 prose prose-gray">
            <h1>Privacy Policy</h1>
            <p className="rounded-lg bg-teal-50 border border-teal-100 px-4 py-3 text-sm text-teal-900">Lumina Market is a portfolio demo. In demo mode, data stays in your browser session and is not sent to a production database or payment processor.</p>
            <p className="text-gray-500 text-sm">Last updated: {updated}</p>

            <h2>1. Who We Are</h2>
            <p>
                We operate an ecommerce and booking platform ("Platform"). When you use the Platform,
                we act as the data controller for your personal information.
            </p>

            <h2>2. Data We Collect</h2>
            <ul>
                <li><strong>Account data:</strong> name, email address, phone number, profile photo.</li>
                <li><strong>Order & booking data:</strong> purchase history, shipping addresses, payment method tokens (we never store full card numbers).</li>
                <li><strong>Usage data:</strong> pages visited, search queries, device/browser type (via analytics cookies, with your consent).</li>
                <li><strong>Communications:</strong> messages to our support team.</li>
            </ul>

            <h2>3. How We Use Your Data</h2>
            <ul>
                <li>To fulfil orders and bookings (legal basis: contract performance).</li>
                <li>To send transactional emails (order confirmations, shipping updates).</li>
                <li>To send marketing communications (only with your explicit consent, which you can withdraw at any time).</li>
                <li>To improve the Platform through anonymised analytics.</li>
                <li>To comply with legal obligations (fraud prevention, tax records).</li>
            </ul>

            <h2>4. Cookies</h2>
            <p>
                We use essential cookies (required for login and cart functionality), analytics cookies (with your consent),
                and marketing cookies (with your consent). You can manage your cookie preferences using our cookie consent
                panel, which appears when you first visit the site.
            </p>

            <h2>5. Sharing Your Data</h2>
            <p>We share your data only with:</p>
            <ul>
                <li>Sellers on our marketplace (name, delivery address — to fulfil your order).</li>
                <li>Payment processors (Stripe, PayPal, Razorpay) — subject to their own privacy policies.</li>
                <li>Shipping carriers — to deliver your orders.</li>
                <li>Supabase (our infrastructure provider) — as a data processor under a DPA.</li>
            </ul>
            <p>We do not sell your personal data.</p>

            <h2>6. Data Retention</h2>
            <p>
                We retain your account data for as long as your account is active. Order records are retained
                for 7 years for tax and legal compliance. You may request deletion of your account at any time
                via <a href="/account/profile">Account Settings</a>.
            </p>

            <h2>7. Your Rights (GDPR)</h2>
            <p>If you are in the EEA or UK, you have the right to:</p>
            <ul>
                <li><strong>Access</strong> your data — download it as JSON from <a href="/account/profile">Account Settings</a>.</li>
                <li><strong>Rectification</strong> — update your profile at any time.</li>
                <li><strong>Erasure</strong> — request account deletion, which anonymises your PII.</li>
                <li><strong>Portability</strong> — export your data in a machine-readable format.</li>
                <li><strong>Objection</strong> — opt out of marketing at any time via <a href="/preferences">Email Preferences</a>.</li>
            </ul>

            <h2>8. Security</h2>
            <p>
                We use industry-standard encryption (TLS in transit, AES-256 at rest), rate limiting, and
                two-factor authentication to protect your account. Passwords are never stored in plaintext.
            </p>

            <h2>9. Changes to This Policy</h2>
            <p>
                We will notify you by email if we make material changes to this policy.
                The "last updated" date at the top of this page indicates the most recent revision.
            </p>

            <h2>10. Contact</h2>
            <p>
                For privacy enquiries or to exercise your rights, please open a support ticket via{' '}
                <a href="/account/support">My Account → Support</a>.
            </p>
        </div>
    );
}
