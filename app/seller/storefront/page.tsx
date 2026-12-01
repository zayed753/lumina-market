'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Store, Save, ExternalLink } from 'lucide-react';
import { FormSkeleton } from '@/components/ui/Skeletons';

export default function SellerStorefrontPage() {
  const [profile, setProfile] = useState<any>(null);
  const [form, setForm] = useState({
    business_name: '',
    bio: '',
    website_url: '',
    logo_url: '',
    banner_url: '',
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const res = await fetch('/api/seller/profile');
      if (res.ok) {
        const data = await res.json();
        setProfile(data.profile);
        setForm({
          business_name: data.profile?.business_name ?? '',
          bio: data.profile?.bio ?? '',
          website_url: data.profile?.website_url ?? '',
          logo_url: data.profile?.logo_url ?? '',
          banner_url: data.profile?.banner_url ?? '',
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
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Storefront</h1>
          <p className="text-gray-500 text-sm mt-1">Customize your public seller profile</p>
        </div>
        {profile?.slug && (
          <a
            href={`/sellers/${profile.slug}`}
            target="_blank"
            className="flex items-center gap-1 text-sm text-indigo-600 hover:underline"
          >
            View public page <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>

      {/* Status banner */}
      {profile?.status !== 'approved' && (
        <div className={`mb-6 p-4 rounded-xl text-sm font-medium border ${
          profile?.status === 'pending'
            ? 'bg-yellow-50 border-yellow-200 text-yellow-800'
            : profile?.status === 'rejected'
            ? 'bg-red-50 border-red-200 text-red-800'
            : 'bg-gray-50 border-gray-200 text-gray-800'
        }`}>
          {profile?.status === 'pending' && 'Your seller application is pending review. You can still set up your storefront while you wait.'}
          {profile?.status === 'rejected' && `Your application was rejected. Reason: ${profile?.rejection_reason ?? 'Contact support for details.'}`}
          {profile?.status === 'suspended' && 'Your seller account is currently suspended. Contact support.'}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-4">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <Store className="w-4 h-4" /> Store Information
          </h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Business Name</label>
            <input
              type="text"
              value={form.business_name}
              onChange={(e) => setForm({ ...form, business_name: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Store Bio / Description</label>
            <textarea
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              rows={4}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              placeholder="Tell customers about your store..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Website URL</label>
            <input
              type="url"
              value={form.website_url}
              onChange={(e) => setForm({ ...form, website_url: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="https://yourwebsite.com"
            />
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 space-y-4">
          <h2 className="font-semibold text-gray-900">Store Media</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Logo URL</label>
            <input
              type="url"
              value={form.logo_url}
              onChange={(e) => setForm({ ...form, logo_url: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="https://..."
            />
            {form.logo_url && (
              <div className="mt-2 w-16 h-16 rounded-full overflow-hidden border border-gray-200 bg-gray-50">
                <Image src={form.logo_url} alt="logo" width={64} height={64} className="object-cover w-full h-full" unoptimized />
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Banner URL</label>
            <input
              type="url"
              value={form.banner_url}
              onChange={(e) => setForm({ ...form, banner_url: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="https://..."
            />
            {form.banner_url && (
              <div className="mt-2 w-full h-24 rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
                <Image src={form.banner_url} alt="banner" width={600} height={96} className="object-cover w-full h-full" unoptimized />
              </div>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 bg-indigo-600 text-white px-6 py-2.5 rounded-lg hover:bg-indigo-700 transition-colors font-medium text-sm disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saved ? 'Saved!' : saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
