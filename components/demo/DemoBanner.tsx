'use client';

import { Sparkles } from 'lucide-react';
import { useDemo } from '@/components/demo/DemoProvider';
import { BRAND } from '@/lib/demo/config';

export default function DemoBanner() {
  const demo = useDemo();
  if (!demo.isDemo) return null;

  return (
    <div className="bg-gradient-to-r from-teal-600 to-teal-700 text-white text-center text-xs sm:text-sm py-2 px-4 flex items-center justify-center gap-2">
      <Sparkles className="w-4 h-4 flex-shrink-0 opacity-90" />
      <span>
        <strong>{BRAND.fullName}</strong> portfolio demo — no backend required. Data clears when you close the tab.
      </span>
    </div>
  );
}
