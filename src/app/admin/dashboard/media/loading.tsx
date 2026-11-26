import { SkeletonCard, SkeletonLine } from '@/src/components/Skeleton';

export default function MediaLoading() {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <SkeletonLine className="h-7 w-40 mb-2" />
          <SkeletonLine className="h-4 w-56" />
        </div>
      </div>

      <SkeletonCard className="p-6 mb-8">
        <SkeletonLine className="h-5 w-32 mb-4" />
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-24 rounded-lg bg-gray-200 animate-pulse" />
          ))}
        </div>
      </SkeletonCard>
    </div>
  );
}
