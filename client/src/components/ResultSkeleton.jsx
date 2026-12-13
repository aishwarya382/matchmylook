import { Sparkles } from 'lucide-react';

export default function ResultSkeleton({ message = 'Analyzing silhouette, fabric & pairing accessories...' }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-sm text-stone-800">
        <Sparkles className="h-4 w-4 animate-pulse text-terracotta" />
        <span className="font-medium">{message}</span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white p-4">
            <div className="skeleton-shimmer aspect-[3/4] w-full rounded-2xl" />
            <div className="mt-4 space-y-2.5">
              <div className="skeleton-shimmer h-4 w-2/3 rounded" />
              <div className="skeleton-shimmer h-3 w-full rounded" />
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div className="skeleton-shimmer h-12 rounded-xl" />
                <div className="skeleton-shimmer h-12 rounded-xl" />
                <div className="skeleton-shimmer h-12 rounded-xl" />
                <div className="skeleton-shimmer h-12 rounded-xl" />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-8">
          <div className="skeleton-shimmer h-20 w-full rounded-2xl" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4"
              >
                <div className="flex justify-between">
                  <div className="skeleton-shimmer h-5 w-24 rounded-full" />
                  <div className="skeleton-shimmer h-5 w-20 rounded-full" />
                </div>
                <div className="skeleton-shimmer h-6 w-3/4 rounded" />
                <div className="skeleton-shimmer h-12 w-full rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
