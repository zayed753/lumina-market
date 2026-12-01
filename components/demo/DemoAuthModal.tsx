'use client';

import { User, Store, Shield } from 'lucide-react';
import { BRAND } from '@/lib/demo/config';
import type { DemoRole } from '@/lib/demo/config';

interface DemoAuthModalProps {
  open: boolean;
  onClose: () => void;
  onSelectRole: (role: DemoRole) => void;
  message?: string;
}

const ROLES: Array<{
  role: DemoRole;
  label: string;
  description: string;
  icon: typeof User;
  color: string;
}> = [
  {
    role: 'customer',
    label: 'Demo Customer',
    description: 'Shop, book services, manage orders & rewards',
    icon: User,
    color: 'bg-teal-600 hover:bg-teal-700',
  },
  {
    role: 'seller',
    label: 'Demo Seller',
    description: 'Manage products, orders, earnings & analytics',
    icon: Store,
    color: 'bg-indigo-600 hover:bg-indigo-700',
  },
  {
    role: 'admin',
    label: 'Demo Admin',
    description: 'Platform overview, sellers, inventory & promotions',
    icon: Shield,
    color: 'bg-slate-700 hover:bg-slate-800',
  },
];

export default function DemoAuthModal({ open, onClose, onSelectRole, message }: DemoAuthModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-auth-title"
        className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in fade-in zoom-in-95"
      >
        <h2 id="demo-auth-title" className="text-xl font-bold text-slate-900 mb-1">
          Sign in to continue
        </h2>
        <p className="text-sm text-slate-600 mb-6">
          {message ?? `Choose a demo role to explore ${BRAND.fullName}. No password needed — this is a portfolio preview.`}
        </p>

        <div className="space-y-3">
          {ROLES.map(({ role, label, description, icon: Icon, color }) => (
            <button
              key={role}
              type="button"
              onClick={() => onSelectRole(role)}
              className={`w-full flex items-center gap-4 p-4 rounded-xl text-white text-left transition-colors ${color}`}
            >
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold">{label}</div>
                <div className="text-xs text-white/80">{description}</div>
              </div>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full text-sm text-slate-500 hover:text-slate-700 py-2"
        >
          Continue browsing as guest
        </button>
      </div>
    </div>
  );
}
