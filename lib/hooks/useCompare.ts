'use client';

import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'lumina_compare_v1';
const MAX_COMPARE = 4;
export const COMPARE_EVENT = 'compare_changed';

export interface CompareProduct {
  id: string;
  name: string;
  slug: string;
  base_price: number;
  average_rating?: number;
  review_count?: number;
  image?: string;
  category?: string;
}

function readStorage(): CompareProduct[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

function writeStorage(items: CompareProduct[]) {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(COMPARE_EVENT));
}

export function useCompare() {
  const [items, setItems] = useState<CompareProduct[]>([]);

  const sync = useCallback(() => setItems(readStorage()), []);

  useEffect(() => {
    sync();
    window.addEventListener(COMPARE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(COMPARE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [sync]);

  const add = useCallback((product: CompareProduct) => {
    const current = readStorage();
    if (current.length >= MAX_COMPARE) return false;
    if (current.some((p) => p.id === product.id)) return false;
    writeStorage([...current, product]);
    return true;
  }, []);

  const remove = useCallback((id: string) => {
    writeStorage(readStorage().filter((p) => p.id !== id));
  }, []);

  const toggle = useCallback((product: CompareProduct) => {
    const current = readStorage();
    if (current.some((p) => p.id === product.id)) {
      writeStorage(current.filter((p) => p.id !== product.id));
      return false; // removed
    }
    if (current.length >= MAX_COMPARE) return null; // at limit
    writeStorage([...current, product]);
    return true; // added
  }, []);

  const clear = useCallback(() => writeStorage([]), []);

  const isInCompare = useCallback((id: string) => items.some((p) => p.id === id), [items]);

  return { items, add, remove, toggle, clear, isInCompare, count: items.length, maxReached: items.length >= MAX_COMPARE };
}
