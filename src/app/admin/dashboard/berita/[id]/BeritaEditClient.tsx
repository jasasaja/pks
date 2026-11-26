'use client';

import { useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { UploadButton } from '@uploadthing/react';
import { updateBeritaSchema, type UpdateBeritaInput } from '@/src/validations/cms/berita';
import { updateBerita } from '@/src/app/actions/cms/berita';
import type { OurFileRouter } from '@/src/lib/uploadthing';
import LoadingOverlay from '@/src/components/LoadingOverlay';
import TiptapEditor from '@/src/components/richtext/TiptapEditor';

interface BeritaEditData {
  id: string;
  title: string;
  content: string;
  excerpt: string | null;
  image_url: string | null;
  author: string;
  tags: string[];
  is_featured: boolean;
}

function tagsToString(tags: string[]): string {
  return tags.join(', ');
}

export function BeritaEditClient({ item }: { item: BeritaEditData }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<UpdateBeritaInput>({
    resolver: zodResolver(updateBeritaSchema),
    defaultValues: {
      id: item.id,
      title: item.title,
      content: item.content,
      excerpt: item.excerpt || '',
      image_url: item.image_url || '',
      author: item.author,
      tags: tagsToString(item.tags),
      is_featured: item.is_featured,
    },
  });

  const contentValue = watch('content');

  const handleContentChange = useCallback((html: string) => {
    setValue('content', html, { shouldValidate: true });
  }, [setValue]);

  async function onSubmit(data: UpdateBeritaInput) {
    setPending(true);
    setMessage(null);

    const formData = new FormData();
    formData.set('id', data.id);
    formData.set('title', data.title);
    formData.set('content', data.content);
    if (data.author) formData.set('author', data.author);
    if (data.image_url) formData.set('image_url', data.image_url);
    if (data.excerpt) formData.set('excerpt', data.excerpt);
    if (data.tags) formData.set('tags', data.tags);
    formData.set('is_featured', data.is_featured ? 'true' : 'false');

    const result = await updateBerita(formData);

    if (result.success) {
      setMessage({ type: 'success', text: result.message || 'Berhasil diperbarui.' });
      router.refresh();
    } else {
      setMessage({ type: 'error', text: result.error || 'Gagal memperbarui.' });
    }
    setPending(false);
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm relative">
      {pending && <LoadingOverlay label="Menyimpan perubahan..." />}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {message && (
          <div className={`p-3 rounded-lg text-sm ${message.type === 'error' ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
            {message.text}
          </div>
        )}
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">Judul *</label>
          <input type="text" id="title" disabled={pending} {...register('title')}
            className="block w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
          {errors.title && <p className="text-red-600 text-xs mt-1">{errors.title.message}</p>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="author" className="block text-sm font-medium text-gray-700 mb-1">Penulis</label>
            <input type="text" id="author" disabled={pending} {...register('author')}
              className="block w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
            {errors.author && <p className="text-red-600 text-xs mt-1">{errors.author.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Gambar</label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input type="url" id="image_url" disabled={pending} placeholder="URL gambar (atau upload di samping)" {...register('image_url')}
                className="block w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
              <div className="shrink-0">
                <UploadButton<OurFileRouter, "cmsImage">
                  endpoint="cmsImage"
                  onClientUploadComplete={(res) => {
                    if (res?.[0]) setValue("image_url", res[0].url);
                  }}
                  onUploadError={(error: Error) => {
                    console.error("Upload error", error);
                  }}
                  appearance={{
                    button: "bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors",
                    allowedContent: "hidden",
                  }}
                />
              </div>
            </div>
            {errors.image_url && <p className="text-red-600 text-xs mt-1">{errors.image_url.message}</p>}
          </div>
        </div>
        <div>
          <label htmlFor="tags" className="block text-sm font-medium text-gray-700 mb-1">Tags (pisahkan dengan koma)</label>
          <input type="text" id="tags" disabled={pending} placeholder="contoh: politik, daerah, pemilu" {...register('tags')}
            className="block w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
          {errors.tags && <p className="text-red-600 text-xs mt-1">{errors.tags.message}</p>}
        </div>
        <div>
          <label htmlFor="excerpt" className="block text-sm font-medium text-gray-700 mb-1">Ringkasan</label>
          <textarea id="excerpt" rows={2} disabled={pending} {...register('excerpt')}
            className="block w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
          {errors.excerpt && <p className="text-red-600 text-xs mt-1">{errors.excerpt.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Konten *</label>
          <TiptapEditor
            content={contentValue || ''}
            onChange={handleContentChange}
            disabled={pending}
            error={errors.content?.message}
            placeholder="Tulis konten berita di sini..."
          />
        </div>
        <label className="flex items-center gap-3 min-h-[44px] px-4 py-2 rounded-lg border border-gray-200 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors">
          <input type="checkbox" id="is_featured" disabled={pending} {...register('is_featured')}
            className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
          <span className="text-sm font-medium text-gray-700">Tampilkan sebagai berita pilihan</span>
        </label>
        <div className="flex gap-3">
          <button type="submit" disabled={pending}
            className="min-h-[44px] px-6 py-2 rounded-lg bg-blue-600 text-white font-bold hover:bg-blue-700 disabled:opacity-50 focus:outline-none focus:ring-4 focus:ring-blue-300 transition-colors">
            {pending ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
          <button type="button" onClick={() => router.push('/admin/dashboard/berita')}
            className="min-h-[44px] px-6 py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 focus:outline-none focus:ring-4 focus:ring-gray-200 transition-colors">
            Batal
          </button>
        </div>
      </form>
    </div>
  );
}
