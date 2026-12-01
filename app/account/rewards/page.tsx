'use client';

import { useEffect, useState } from 'react';
import { Star, Gift, TrendingUp, Clock, ChevronRight, Sparkles } from 'lucide-react';

type Tier = 'bronze' | 'silver' | 'gold' | 'platinum';

interface LoyaltyBalance {
  points_balance: number;
  lifetime_earned: number;
  tier: Tier;
  updated_at: string | null;
}

interface Transaction {
  id: string;
  event_type: string;
  points_delta: number;
  description: string | null;
  order_id: string | null;
  created_at: string;
}

interface TierInfo {
  min: number;
  max: number | null;
  perks: string[];
}

interface LoyaltyData {
  balance: LoyaltyBalance;
  transactions: Transaction[];
  rates: { points_per_dollar: number; points_per_review: number; redeem_rate: number };
  tiers: Record<Tier, TierInfo>;
}

const TIER_COLORS: Record<Tier, { bg: string; text: string; badge: string; ring: string }> = {
  bronze:   { bg: 'bg-amber-50',   text: 'text-amber-700',  badge: 'bg-amber-100 text-amber-800',  ring: 'ring-amber-300' },
  silver:   { bg: 'bg-slate-50',   text: 'text-slate-700',  badge: 'bg-slate-100 text-slate-800',  ring: 'ring-slate-400' },
  gold:     { bg: 'bg-yellow-50',  text: 'text-yellow-700', badge: 'bg-yellow-100 text-yellow-800',ring: 'ring-yellow-400' },
  platinum: { bg: 'bg-indigo-50',  text: 'text-indigo-700', badge: 'bg-indigo-100 text-indigo-800',ring: 'ring-indigo-400' },
};

const TIER_ICONS: Record<Tier, string> = {
  bronze: '🥉', silver: '🥈', gold: '🥇', platinum: '💎',
};

const EVENT_LABELS: Record<string, string> = {
  purchase: 'Purchase reward',
  review:   'Review bonus',
  referral: 'Referral bonus',
  signup:   'Welcome bonus',
  redeem:   'Points redeemed',
  admin:    'Manual adjustment',
  expiry:   'Points expired',
};

function TierProgressBar({ balance, tiers }: { balance: LoyaltyBalance; tiers: Record<Tier, TierInfo> }) {
  const tier = balance.tier as Tier;
  const current = tiers[tier];
  const nextTierMap: Record<Tier, Tier | null> = { bronze: 'silver', silver: 'gold', gold: 'platinum', platinum: null };
  const nextTier = nextTierMap[tier];

  if (!nextTier) {
    return (
      <div className="text-center">
        <span className="text-sm text-indigo-600 font-medium">You've reached the highest tier! 🎉</span>
      </div>
    );
  }

  const nextInfo = tiers[nextTier];
  const progress = Math.min(100, ((balance.lifetime_earned - current.min) / (nextInfo.min - current.min)) * 100);
  const remaining = nextInfo.min - balance.lifetime_earned;

  return (
    <div className="space-y-2">
      <div className="flex justify-between text-xs text-gray-500">
        <span>{TIER_ICONS[tier]} {tier.charAt(0).toUpperCase() + tier.slice(1)}</span>
        <span>{remaining.toLocaleString()} pts to {TIER_ICONS[nextTier]} {nextTier.charAt(0).toUpperCase() + nextTier.slice(1)}</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-indigo-400 to-indigo-600 rounded-full transition-all duration-700"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="text-xs text-gray-400 text-right">{balance.lifetime_earned.toLocaleString()} / {nextInfo.min.toLocaleString()} lifetime pts</p>
    </div>
  );
}

export default function RewardsPage() {
  const [data, setData] = useState<LoyaltyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [redeemInput, setRedeemInput] = useState('');
  const [redeemLoading, setRedeemLoading] = useState(false);
  const [redeemMsg, setRedeemMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function fetchData() {
    const res = await fetch('/api/loyalty');
    if (res.ok) {
      setData(await res.json());
    }
    setLoading(false);
  }

  useEffect(() => { fetchData(); }, []);

  const handleRedeem = async () => {
    const pts = parseInt(redeemInput, 10);
    if (!pts || pts < 100 || pts % 100 !== 0) {
      setRedeemMsg({ type: 'error', text: 'Enter a multiple of 100 (minimum 100 pts = $1)' });
      return;
    }

    setRedeemLoading(true);
    setRedeemMsg(null);

    const res = await fetch('/api/loyalty/redeem', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ points: pts }),
    });

    const result = await res.json();
    setRedeemLoading(false);

    if (res.ok) {
      setRedeemMsg({ type: 'success', text: `Redeemed ${pts} pts for $${result.discount_usd.toFixed(2)} store credit!` });
      setRedeemInput('');
      fetchData();
    } else {
      setRedeemMsg({ type: 'error', text: result.error ?? 'Redemption failed' });
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-4">
        {[...Array(4)].map((_, i) => <div key={i} className="animate-pulse bg-gray-100 h-32 rounded-xl" />)}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 text-center text-gray-400">
        <Gift className="w-12 h-12 mx-auto mb-3 text-gray-200" />
        <p>Unable to load rewards. Please try again.</p>
      </div>
    );
  }

  const { balance, transactions, rates, tiers } = data;
  const tier = balance.tier as Tier;
  const colors = TIER_COLORS[tier];
  const discountValue = Math.floor(balance.points_balance / 100);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">

      {/* Header */}
      <div className="flex items-center gap-2 mb-2">
        <Sparkles className="w-6 h-6 text-indigo-500" />
        <h1 className="text-2xl font-bold text-gray-900">Rewards & Loyalty</h1>
      </div>

      {/* Balance card */}
      <div className={`${colors.bg} rounded-2xl p-6 ring-1 ${colors.ring} space-y-4`}>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500">Available Points</p>
            <p className={`text-5xl font-bold mt-1 ${colors.text}`}>
              {balance.points_balance.toLocaleString()}
            </p>
            <p className="text-sm text-gray-400 mt-1">≈ ${discountValue} in store credit</p>
          </div>
          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${colors.badge}`}>
            {TIER_ICONS[tier]} {tier.charAt(0).toUpperCase() + tier.slice(1)}
          </span>
        </div>
        <TierProgressBar balance={balance} tiers={tiers} />
      </div>

      {/* Redeem panel */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Gift className="w-5 h-5 text-indigo-500" />
          <h2 className="text-lg font-semibold text-gray-900">Redeem Points</h2>
        </div>
        <p className="text-sm text-gray-500">100 points = $1 store credit. Minimum redemption: 100 pts.</p>

        <div className="flex gap-3">
          <input
            type="number"
            min={100}
            step={100}
            value={redeemInput}
            onChange={(e) => setRedeemInput(e.target.value)}
            placeholder="Enter points (e.g. 500)"
            className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
          />
          <button
            onClick={handleRedeem}
            disabled={redeemLoading || balance.points_balance < 100}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {redeemLoading ? 'Redeeming…' : 'Redeem'}
          </button>
        </div>

        {redeemMsg && (
          <p className={`text-sm font-medium ${redeemMsg.type === 'success' ? 'text-green-600' : 'text-red-500'}`}>
            {redeemMsg.text}
          </p>
        )}
      </div>

      {/* How to earn */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-indigo-500" />
          <h2 className="text-lg font-semibold text-gray-900">How to Earn</h2>
        </div>
        <div className="divide-y divide-gray-50">
          {[
            { label: 'Make a purchase', detail: `${rates.points_per_dollar} pts per $1 spent` },
            { label: 'Leave a review', detail: `${rates.points_per_review} pts per approved review` },
            { label: 'Refer a friend', detail: '200 pts when they complete their first order' },
            { label: 'Sign up', detail: '100 pts welcome bonus (one-time)' },
          ].map(({ label, detail }) => (
            <div key={label} className="py-3 flex justify-between items-center">
              <span className="text-sm text-gray-700">{label}</span>
              <span className="text-sm font-medium text-indigo-600">{detail}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tier perks */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <Star className="w-5 h-5 text-indigo-500" />
          <h2 className="text-lg font-semibold text-gray-900">Tier Benefits</h2>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {(Object.entries(tiers) as [Tier, TierInfo][]).map(([name, info]) => {
            const c = TIER_COLORS[name];
            const isCurrentTier = name === tier;
            return (
              <div
                key={name}
                className={`rounded-xl p-4 border-2 ${isCurrentTier ? `${c.bg} border-current ${c.text}` : 'border-gray-100 bg-gray-50'}`}
              >
                <div className="flex items-center gap-1.5 mb-2">
                  <span className="text-lg">{TIER_ICONS[name]}</span>
                  <span className={`font-semibold text-sm capitalize ${isCurrentTier ? c.text : 'text-gray-600'}`}>
                    {name}
                    {isCurrentTier && <span className="ml-1 text-xs font-normal">(you)</span>}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mb-2">
                  {info.max ? `${info.min.toLocaleString()} – ${info.max.toLocaleString()} pts` : `${info.min.toLocaleString()}+ pts`}
                </p>
                <ul className="space-y-1">
                  {info.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-1 text-xs text-gray-500">
                      <ChevronRight className="w-3 h-3 mt-0.5 shrink-0 text-indigo-400" />
                      {perk}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      {/* Transaction history */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5 text-indigo-500" />
          <h2 className="text-lg font-semibold text-gray-900">Points History</h2>
        </div>

        {transactions.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No transactions yet. Start earning points!</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {transactions.map((tx) => (
              <div key={tx.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-800">{EVENT_LABELS[tx.event_type] ?? tx.event_type}</p>
                  {tx.description && <p className="text-xs text-gray-400">{tx.description}</p>}
                  <p className="text-xs text-gray-300 mt-0.5">
                    {new Date(tx.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
                <span className={`text-sm font-bold ${tx.points_delta >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                  {tx.points_delta >= 0 ? '+' : ''}{tx.points_delta.toLocaleString()} pts
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
