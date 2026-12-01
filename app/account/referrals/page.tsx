'use client';

import { useEffect, useState, useRef } from 'react';
import { Link2, Users, DollarSign, Copy, CheckCheck, Gift, ChevronRight } from 'lucide-react';

interface ReferralData {
  code: string;
  stats: { uses_count: number; earnings: number };
  referral_url: string;
  uses: { id: string; bonus_awarded: boolean; created_at: string }[];
}

export default function ReferralsPage() {
  const [data, setData] = useState<ReferralData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/api/referral')
      .then((r) => r.json())
      .then((d) => {
        if (!d || d.error || !d.referral_url) {
          setData(null);
        } else {
          setData({ ...d, uses: Array.isArray(d.uses) ? d.uses : [] });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const copyLink = async () => {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(data.referral_url);
    } catch {
      inputRef.current?.select();
      document.execCommand('copy');
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-4">
        {[...Array(3)].map((_, i) => <div key={i} className="animate-pulse bg-gray-100 h-28 rounded-xl" />)}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 text-center text-gray-400">
        <Users className="w-12 h-12 mx-auto mb-3 text-gray-200" />
        <p>Unable to load referrals. Please try again.</p>
      </div>
    );
  }

  const pendingBonus = data.uses.filter((u) => !u.bonus_awarded).length;
  const completedReferrals = data.uses.filter((u) => u.bonus_awarded).length;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">

      {/* Header */}
      <div className="flex items-center gap-2">
        <Users className="w-6 h-6 text-indigo-500" />
        <h1 className="text-2xl font-bold text-gray-900">Refer & Earn</h1>
      </div>

      {/* How it works */}
      <div className="bg-indigo-50 rounded-2xl p-5 ring-1 ring-indigo-100">
        <h2 className="font-semibold text-indigo-800 mb-3">How it works</h2>
        <div className="space-y-2">
          {[
            { step: '1', text: 'Share your unique referral link with friends' },
            { step: '2', text: 'They sign up using your link and get 100 welcome points' },
            { step: '3', text: 'When they place their first order, you earn 200 points ($2 value)' },
          ].map(({ step, text }) => (
            <div key={step} className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">{step}</span>
              <p className="text-sm text-indigo-700">{text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Referral link */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Link2 className="w-5 h-5 text-indigo-500" />
          <h2 className="text-lg font-semibold text-gray-900">Your Referral Link</h2>
        </div>

        <div className="flex gap-2">
          <input
            ref={inputRef}
            readOnly
            value={data.referral_url}
            className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm bg-gray-50 text-gray-600 focus:outline-none select-all"
            onClick={(e) => (e.target as HTMLInputElement).select()}
          />
          <button
            onClick={copyLink}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
          >
            {copied ? <CheckCheck className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>

        <p className="text-xs text-gray-400">
          Your referral code: <span className="font-mono font-semibold text-gray-600">{data.code}</span>
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: Users, label: 'Total Referrals', value: data.stats.uses_count },
          { icon: CheckCheck, label: 'Completed', value: completedReferrals },
          { icon: DollarSign, label: 'Pending', value: pendingBonus },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
            <Icon className="w-5 h-5 text-indigo-400 mx-auto mb-1" />
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Earn more ways */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-3">
          <Gift className="w-5 h-5 text-indigo-500" />
          <h2 className="text-lg font-semibold text-gray-900">More ways to earn</h2>
        </div>
        <div className="divide-y divide-gray-50">
          {[
            { label: 'Leave a product review', points: '+50 pts', href: '/products' },
            { label: 'Make a purchase', points: '+10 pts per $1', href: '/products' },
            { label: 'View your rewards balance', points: 'See all points', href: '/account/rewards' },
          ].map(({ label, points, href }) => (
            <a
              key={label}
              href={href}
              className="py-3 flex items-center justify-between hover:bg-gray-50 rounded-lg px-2 -mx-2 transition-colors group"
            >
              <span className="text-sm text-gray-700">{label}</span>
              <div className="flex items-center gap-1">
                <span className="text-sm font-medium text-indigo-600">{points}</span>
                <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-indigo-400 transition-colors" />
              </div>
            </a>
          ))}
        </div>
      </div>

      {/* Referral history */}
      {data.uses.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Referral History</h2>
          <div className="divide-y divide-gray-50">
            {data.uses.map((use) => (
              <div key={use.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-700">Friend signed up</p>
                  <p className="text-xs text-gray-400">
                    {new Date(use.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
                <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                  use.bonus_awarded
                    ? 'bg-green-100 text-green-700'
                    : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {use.bonus_awarded ? '200 pts earned' : 'Awaiting first order'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
