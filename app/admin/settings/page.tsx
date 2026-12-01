export const metadata = { title: 'Admin settings — Lumina Market' };

export default function AdminSettingsPage() {
  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Settings</h1>
      <p className="text-slate-600 mb-6">
        Store settings are simulated in this portfolio demo. Seeded catalog, orders, and bookings
        reset when you close the tab.
      </p>
      <div className="space-y-4">
        {[
          ['Store name', 'Lumina Market'],
          ['Default currency', 'USD'],
          ['Demo mode', 'On — no live payments or Supabase required'],
          ['Order notifications', 'Enabled (session only)'],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
            <p className="font-medium text-slate-900">{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
