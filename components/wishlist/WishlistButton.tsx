'use client';

import { useState, useEffect } from 'react';
import { Heart } from 'lucide-react';
import { useDemo } from '@/components/demo/DemoProvider';
import { useToast } from '@/components/ui/ToastProvider';

interface WishlistButtonProps {
  productId: string;
  userId?: string | null;
  className?: string;
  size?: 'sm' | 'md';
}

export default function WishlistButton({ productId, userId: serverUserId, className = '', size = 'md' }: WishlistButtonProps) {
  const demo = useDemo();
  const toast = useToast();
  const userId = demo.isDemo ? demo.user?.id : serverUserId;
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!userId) return;
    // Check if already wishlisted
    fetch(`/api/wishlist`)
      .then((r) => r.json())
      .then((data) => {
        const items: any[] = data.items ?? [];
        setIsWishlisted(items.some((i) => i.product_id === productId || i.id === productId));
        setChecked(true);
      })
      .catch(() => setChecked(true));
  }, [productId, userId]);

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!userId) {
      if (demo.isDemo) {
        demo.requireAuth('Sign in to save items to your wishlist');
      }
      return;
    }

    setLoading(true);
    try {
      if (isWishlisted) {
        await fetch(`/api/wishlist?product_id=${productId}`, { method: 'DELETE' });
        setIsWishlisted(false);
        toast.info('Removed from wishlist');
      } else {
        const res = await fetch('/api/wishlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ product_id: productId }),
        });
        if (res.ok || res.status === 409) {
          setIsWishlisted(true);
          toast.success('Saved to wishlist');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  const btnSize = size === 'sm' ? 'p-1.5' : 'p-2';

  if (!checked && userId) return null; // don't flash on first load

  return (
    <button
      onClick={toggle}
      disabled={loading}
      title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
      className={`${btnSize} rounded-full transition-colors ${
        isWishlisted
          ? 'bg-red-50 text-red-500 hover:bg-red-100'
          : 'bg-gray-100 text-gray-400 hover:bg-gray-200 hover:text-red-400'
      } disabled:opacity-50 ${className}`}
    >
      <Heart className={`${iconSize} ${isWishlisted ? 'fill-current' : ''}`} />
    </button>
  );
}
