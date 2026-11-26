import { SkeletonCard, SkeletonLine, SkeletonTable } from '@/src/components/Skeleton';

export default function AdminUsersLoading() {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <SkeletonLine className="h-7 w-48 mb-2" />
          <SkeletonLine className="h-4 w-64" />
        </div>
      </div>

      <SkeletonCard className="p-6 mb-8">
        <SkeletonLine className="h-5 w-40 mb-4" />
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonLine key={i} className="h-10 w-full" />
          ))}
        </div>
      </SkeletonCard>

      <SkeletonTable
        rows={5}
        cols={[
          { width: 'w-40' },
          { width: 'w-48' },
          { width: 'w-24' },
          { width: 'w-20' },
          { width: 'w-24' },
        ]}
      />
    </div>
  );
}
