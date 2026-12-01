'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Store, CheckCircle, AlertCircle } from 'lucide-react';

const STEPS = ['Business Info', 'Payout Setup', 'Review & Submit'];

export default function SellerOnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const [form, setForm] = useState({
    business_name: '',
    bio: '',
    website_url: '',
    tax_id: '',
    bank_account_name: '',
    bank_account_number: '',
    bank_routing_number: '',
    payout_schedule: 'weekly',
  });

  const update = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/seller/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Registration failed. Please try again.');
        return;
      }
      setSubmitted(true);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl p-8 shadow-sm border border-gray-100 text-center">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Application Submitted!</h1>
          <p className="text-gray-500 mb-6">
            Your seller application is under review. We&apos;ll notify you by email once approved (usually within 1–2 business days).
          </p>
          <p className="text-sm text-gray-400 mb-6">
            You can set up your storefront and add products while you wait.
          </p>
          <button
            onClick={() => router.push('/seller/dashboard')}
            className="w-full bg-indigo-600 text-white py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition-colors"
          >
            Go to Seller Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="max-w-lg w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-indigo-100 rounded-2xl mb-4">
            <Store className="w-7 h-7 text-indigo-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Become a Seller</h1>
          <p className="text-gray-500 mt-1">Set up your store in a few steps</p>
        </div>

        {/* Progress steps */}
        <div className="flex items-center gap-2 mb-8">
          {STEPS.map((label, idx) => (
            <div key={label} className="flex items-center flex-1">
              <div className={`flex items-center gap-2 flex-1 ${idx < STEPS.length - 1 ? 'after:flex-1 after:h-px after:bg-gray-200 after:ml-2' : ''}`}>
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    idx < step
                      ? 'bg-green-500 text-white'
                      : idx === step
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-200 text-gray-400'
                  }`}
                >
                  {idx < step ? '✓' : idx + 1}
                </div>
                <span className={`text-xs font-medium hidden sm:block ${idx === step ? 'text-indigo-600' : 'text-gray-400'}`}>
                  {label}
                </span>
              </div>
              {idx < STEPS.length - 1 && <div className="flex-1 h-px bg-gray-200 mx-2" />}
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3 mb-4">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          {/* Step 0: Business Info */}
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="font-semibold text-gray-900 text-lg">Business Information</h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Business / Store Name *</label>
                <input
                  type="text"
                  value={form.business_name}
                  onChange={(e) => update('business_name', e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="My Awesome Store"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Store Description</label>
                <textarea
                  value={form.bio}
                  onChange={(e) => update('bio', e.target.value)}
                  rows={3}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  placeholder="Tell customers what you sell..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Website (optional)</label>
                <input
                  type="url"
                  value={form.website_url}
                  onChange={(e) => update('website_url', e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="https://yourwebsite.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tax ID / EIN / VAT Number (optional)</label>
                <input
                  type="text"
                  value={form.tax_id}
                  onChange={(e) => update('tax_id', e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="12-3456789"
                />
              </div>

              <button
                onClick={() => {
                  if (!form.business_name.trim()) {
                    setError('Business name is required.');
                    return;
                  }
                  setError('');
                  setStep(1);
                }}
                className="w-full bg-indigo-600 text-white py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition-colors mt-2"
              >
                Continue
              </button>
            </div>
          )}

          {/* Step 1: Payout Setup */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="font-semibold text-gray-900 text-lg">Payout Setup</h2>
              <p className="text-sm text-gray-500">You can update these details later in settings.</p>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payout Schedule</label>
                <select
                  value={form.payout_schedule}
                  onChange={(e) => update('payout_schedule', e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="manual">Manual</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Bank Account Name</label>
                <input
                  type="text"
                  value={form.bank_account_name}
                  onChange={(e) => update('bank_account_name', e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Account Number</label>
                <input
                  type="text"
                  value={form.bank_account_number}
                  onChange={(e) => update('bank_account_number', e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Routing Number</label>
                <input
                  type="text"
                  value={form.bank_routing_number}
                  onChange={(e) => update('bank_routing_number', e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex gap-3 mt-2">
                <button
                  onClick={() => setStep(0)}
                  className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={() => { setError(''); setStep(2); }}
                  className="flex-1 bg-indigo-600 text-white py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition-colors"
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Review */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="font-semibold text-gray-900 text-lg">Review & Submit</h2>

              <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Business Name</span>
                  <span className="font-medium text-gray-900">{form.business_name}</span>
                </div>
                {form.bio && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Description</span>
                    <span className="font-medium text-gray-900 max-w-xs text-right">{form.bio.slice(0, 60)}{form.bio.length > 60 ? '...' : ''}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-500">Payout Schedule</span>
                  <span className="font-medium text-gray-900 capitalize">{form.payout_schedule}</span>
                </div>
              </div>

              <p className="text-xs text-gray-400">
                By submitting, you agree to our Seller Terms of Service and acknowledge that your application will be reviewed within 1–2 business days.
              </p>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="flex-1 bg-indigo-600 text-white py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition-colors disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
