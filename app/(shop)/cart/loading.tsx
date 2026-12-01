import { CartSkeleton } from '@/components/ui/Skeletons';

export default function CartLoading() {
  return (
    <div className="max-w-4xl mx-auto py-10 px-4">
      <div className="h-8 w-32 bg-slate-200 rounded animate-pulse mb-8" />
      <CartSkeleton count={3} />
    </div>
  );
}
