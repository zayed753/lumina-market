import { ProductListSkeleton } from '@/components/ui/Skeletons';

export default function ShopLoading() {
  return (
    <div className="max-w-7xl mx-auto py-10 px-4">
      <div className="h-8 w-48 bg-slate-200 rounded animate-pulse mb-8" />
      <ProductListSkeleton count={8} />
    </div>
  );
}
