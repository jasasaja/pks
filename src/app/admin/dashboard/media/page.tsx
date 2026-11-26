import { listMedia, getMediaUsage } from '@/src/app/actions/cms/media';
import { MediaClient } from './MediaClient';
import EmptyState from '@/src/components/EmptyState';

export const dynamic = 'force-dynamic';

export default async function AdminMediaPage({
  searchParams,
}: {
  searchParams: Promise<{ offset?: string }>;
}) {
  const { offset: offsetStr } = await searchParams;
  const offset = parseInt(offsetStr || '0', 10);
  const limit = 30;

  const [data, usage] = await Promise.all([
    listMedia(offset, limit),
    getMediaUsage().catch(() => null),
  ]);

  const totalSize = usage ? usage.totalBytes : 0;
  const totalFiles = usage ? usage.filesUploaded : 0;
  const limitBytes = usage ? usage.limitBytes : 0;
  const usagePercent = limitBytes > 0 ? Math.round((totalSize / limitBytes) * 100) : 0;

  function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-[1.5em] font-extrabold text-gray-900">Media</h1>
          <p className="text-sm text-gray-600 mt-1">
            {totalFiles} file ({formatBytes(totalSize)})
            {usage && ` dari ${formatBytes(limitBytes)} (${usagePercent}%)`}
          </p>
        </div>
      </div>

      {usage && (
        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
            <span className="font-medium">Penyimpanan</span>
            <span>{formatBytes(totalSize)} / {formatBytes(limitBytes)} ({usagePercent}%)</span>
          </div>
          <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                usagePercent > 90 ? 'bg-red-500' : usagePercent > 70 ? 'bg-amber-500' : 'bg-blue-500'
              }`}
              style={{ width: `${Math.min(usagePercent, 100)}%` }}
            />
          </div>
        </div>
      )}

      {data.files.length === 0 ? (
        <EmptyState variant="admin" message="Belum ada file media." />
      ) : (
        <MediaClient files={data.files} offset={offset} limit={limit} hasMore={data.hasMore} />
      )}
    </div>
  );
}
