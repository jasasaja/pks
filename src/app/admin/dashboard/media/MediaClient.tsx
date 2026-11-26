'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import SafeImage from '@/src/components/SafeImage';
import ConfirmModal from '@/src/components/ConfirmModal';
import { deleteMediaFiles, type MediaFile } from '@/src/app/actions/cms/media';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function MediaClient({
  files,
  offset,
  limit,
  hasMore,
}: {
  files: MediaFile[];
  offset: number;
  limit: number;
  hasMore: boolean;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<Set<string>>(new Set());
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function handleDelete(key: string) {
    setDeleting(prev => new Set(prev).add(key));
    setMessage(null);

    try {
      const result = await deleteMediaFiles([key]);
      if (result.success) {
        setMessage({ type: 'success', text: 'File berhasil dihapus.' });
        router.refresh();
      } else {
        setMessage({ type: 'error', text: 'Gagal menghapus file.' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Gagal menghapus file.' });
    }

    setDeleting(prev => {
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
    setConfirmKey(null);
  }

  function copyUrl(url: string) {
    navigator.clipboard.writeText(url);
  }

  return (
    <div>
      {message && (
        <div className={`mb-4 p-3 rounded-lg text-sm ${message.type === 'error' ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        {files.map((file) => {
          const isImage = file.name.match(/\.(jpg|jpeg|png|gif|webp|svg|avif|bmp)$/i);

          return (
            <div key={file.key} className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden group relative">
              <div className="relative aspect-square bg-gray-100">
                {isImage ? (
                  <SafeImage src={file.url} alt={file.name} fill className="object-cover" sizes="(max-width: 640px) 50vw, 20vw" />
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-400 text-sm p-4 text-center break-all">
                    {file.name}
                  </div>
                )}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => copyUrl(file.url)}
                    className="min-h-[36px] min-w-[36px] px-3 py-1.5 rounded-lg bg-white text-gray-700 text-xs font-medium hover:bg-gray-100 transition-colors"
                  >
                    Salin URL
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmKey(file.key)}
                    className="min-h-[36px] min-w-[36px] px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-700 transition-colors"
                  >
                    Hapus
                  </button>
                </div>
              </div>
              <div className="p-2">
                <p className="text-xs font-medium truncate" title={file.name}>{file.name}</p>
                <p className="text-[10px] text-gray-500">{formatBytes(file.size)}</p>
                <p className="text-[10px] text-gray-400">{formatDate(file.uploadedAt)}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between mt-6">
        <div className="text-sm text-gray-500">
          {offset > 0 ? (
            <a
              href={`/admin/dashboard/media?offset=${Math.max(offset - limit, 0)}`}
              className="inline-flex items-center px-4 py-2 rounded-lg bg-gray-100 text-gray-700 font-medium hover:bg-gray-200 transition-colors focus:outline-none focus:ring-4 focus:ring-gray-200"
            >
              &larr; Sebelumnya
            </a>
          ) : (
            <span className="inline-flex items-center px-4 py-2 rounded-lg bg-gray-50 text-gray-400 cursor-not-allowed">
              &larr; Sebelumnya
            </span>
          )}
        </div>
        <div className="text-sm text-gray-500">
          {hasMore ? (
            <a
              href={`/admin/dashboard/media?offset=${offset + limit}`}
              className="inline-flex items-center px-4 py-2 rounded-lg bg-gray-100 text-gray-700 font-medium hover:bg-gray-200 transition-colors focus:outline-none focus:ring-4 focus:ring-gray-200"
            >
              Selanjutnya &rarr;
            </a>
          ) : (
            <span className="inline-flex items-center px-4 py-2 rounded-lg bg-gray-50 text-gray-400 cursor-not-allowed">
              Selanjutnya &rarr;
            </span>
          )}
        </div>
      </div>

      <ConfirmModal
        open={confirmKey !== null}
        title="Hapus Media"
        message="Apakah Anda yakin ingin menghapus file ini? Tindakan ini tidak dapat dibatalkan dan akan menghapus file dari penyimpanan."
        confirmLabel="Hapus"
        variant="danger"
        loading={confirmKey !== null && deleting.has(confirmKey)}
        onConfirm={() => confirmKey && handleDelete(confirmKey)}
        onCancel={() => setConfirmKey(null)}
      />
    </div>
  );
}
