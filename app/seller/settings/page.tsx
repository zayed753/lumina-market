'use client';

import { useEffect, useState } from 'react';
import { Settings, CreditCard, Bell, Save } from 'lucide-react';
import { FormSkeleton } from '@/components/ui/Skeletons';

export default function SellerSettingsPage() {
  const [profile, setProfile] = useState<any>(null);
  const [form, setForm] = useState({
    bank_account_name: '',
    bank_account_number: '',
    bank_routing_number: '',
    payout_schedule: 'weekly',
    tax_id: '',
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const res = await fetch('/api/seller/profile');
      if (res.ok) {
        const data = await res.json();
        const p = data.profile;
        setProfile(p);
        setForm({
          bank_account_name: p?.bank_account_name ?? '',
          bank_account_number: p?.bank_account_number ?? '',
          bank_routing_number: p?.bank_routing_number ?? '',
          payout_schedule: p?.payout_schedule ?? 'weekly',
          tax_id: p?.tax_id ?? '',
        });
      }
      setLoading(false);
    }
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/seller/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 max-w-2xl"><FormSkeleton /></div>;

  return (
    <div className="p-8 max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Settings className="w-6 h-6" /> Seller Settings
        </h1>
        <p className="text-gray-500 text-sm mt-1">Manage your payout and account settings</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Payout Settings */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-4">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <CreditCard className="w-4 h-4" /> Payout Settings
          </h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payout Schedule</label>
            <select
              value={form.payout_schedule}
              onChange={(e) => setForm({ ...form, payout_schedule: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="manual">Manual (Request only)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bank Account Name</label>
            <input
              type="text"
              value={form.bank_account_name}
              onChange={(e) => setForm({ ...form, bank_account_name: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Account Number</label>
            <input
              type="text"
              value={form.bank_account_number}
              onChange={(e) => setForm({ ...form, bank_account_number: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Routing Number</label>
            <input
              type="text"
              value={form.bank_routing_number}
              onChange={(e) => setForm({ ...form, bank_routing_number: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Tax Info */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-4">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <Bell className="w-4 h-4" /> Tax Information
          </h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tax ID / EIN / VAT Number</label>
            <input
              type="text"
              value={form.tax_id}
              onChange={(e) => setForm({ ...form, tax_id: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="e.g. 12-3456789"
            />
          </div>
        </div>

        {/* Platform commission info */}
        <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-sm text-gray-600">
          <p><strong>Platform Commission Rate:</strong> {profile?.commission_rate ?? 10}%</p>
          <p className="mt-1 text-gray-500">This rate is set by the platform admin and may vary per seller tier.</p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 bg-indigo-600 text-white px-6 py-2.5 rounded-lg hover:bg-indigo-700 transition-colors font-medium text-sm disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saved ? 'Saved!' : saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}
