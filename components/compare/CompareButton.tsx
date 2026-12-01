'use client';

import { useCompare, CompareProduct } from '@/lib/hooks/useCompare';
import { BarChart2 } from 'lucide-react';

interface Props {
  product: CompareProduct;
}

export default function CompareButton({ product }: Props) {
  const { toggle, isInCompare, maxReached } = useCompare();
  const active = isInCompare(product.id);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!active && maxReached) {
      document.getElementById('compare-tray')?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      return;
    }
    toggle(product);
  };

  return (
    <button
      onClick={handleClick}
      title={
        active ? 'Remove from compare'
        : maxReached ? 'Compare list is full (max 4). Remove an item from the tray to add another.'
        : 'Add to compare'
      }
      className={`flex items-center gap-1 text-xs px-2 py-1 rounded border transition-colors ${
        active
          ? 'bg-indigo-100 border-indigo-300 text-indigo-700'
          : maxReached
          ? 'bg-gray-50 border-gray-200 text-gray-300 cursor-not-allowed'
          : 'bg-white border-gray-200 text-gray-500 hover:border-indigo-300 hover:text-indigo-600'
      }`}
      disabled={false}
    >
      <BarChart2 className="w-3 h-3" />
      {active ? 'Added' : 'Compare'}
    </button>
  );
}
