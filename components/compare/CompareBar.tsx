'use client';

import { useCompare } from '@/lib/hooks/useCompare';
import Link from 'next/link';
import Image from 'next/image';
import { X, BarChart2, Package } from 'lucide-react';

export default function CompareBar() {
  const { items, remove, clear, count } = useCompare();

  if (count === 0) return null;

  return (
    <div id="compare-tray" className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-2xl">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-4">
        <div className="flex items-center gap-1 text-sm font-semibold text-gray-700 shrink-0">
          <BarChart2 className="w-4 h-4 text-indigo-500" />
          Compare ({count}/4)
        </div>

        <div className="flex items-center gap-3 flex-1 overflow-x-auto">
          {items.map((p) => (
            <div key={p.id} className="flex items-center gap-2 bg-gray-50 rounded-lg px-2 py-1.5 border border-gray-100 shrink-0">
              <div className="w-8 h-8 rounded bg-gray-100 overflow-hidden relative shrink-0">
                {p.image ? (
                  <Image src={p.image} alt={p.name} fill className="object-cover" unoptimized />
                ) : (
                  <Package className="w-4 h-4 text-gray-300 m-auto" />
                )}
              </div>
              <span className="text-xs text-gray-700 max-w-[100px] truncate">{p.name}</span>
              <button
                onClick={() => remove(p.id)}
                className="text-gray-300 hover:text-red-400 transition-colors"
                aria-label="Remove from compare"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          {/* Empty slots */}
          {Array.from({ length: 4 - count }).map((_, i) => (
            <div
              key={`empty-${i}`}
              className="w-24 h-10 rounded-lg border-2 border-dashed border-gray-200 flex items-center justify-center shrink-0"
            >
              <span className="text-xs text-gray-300">+ Add</span>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {count >= 2 && (
            <Link
              href="/compare"
              className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Compare Now
            </Link>
          )}
          <button
            onClick={clear}
            className="px-3 py-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
