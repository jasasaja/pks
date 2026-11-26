import { notFound, redirect } from 'next/navigation';
import { getDb } from '@/src/lib/db';
import { BeritaEditClient } from './BeritaEditClient';

interface BeritaEditData {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  image_url: string | null;
  author: string;
  tags: string[];
  is_featured: boolean;
}

async function getBeritaById(id: string): Promise<BeritaEditData | null> {
  if (!process.env.DATABASE_URL) return null;

  const sql = getDb();
  const rows = await sql`
    SELECT b.id, b.title, b.slug, b.content, b.excerpt, b.image_url, b.author, b.is_featured,
      COALESCE(
        (SELECT array_agg(t.name ORDER BY t.name) FROM berita_tags bt
         JOIN tags t ON t.id = bt.tag_id
         WHERE bt.berita_id = b.id),
        '{}'
      ) AS tags
    FROM berita b WHERE b.id = ${id} LIMIT 1
  `;
  return (rows as BeritaEditData[])[0] || null;
}

export default async function AdminBeritaEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!id) redirect('/admin/dashboard/berita');

  const item = await getBeritaById(id);
  if (!item) notFound();

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-[1.5em] font-extrabold text-gray-900">Edit Berita</h1>
          <p className="text-sm text-gray-600 mt-1">{item.title}</p>
        </div>
        <a
          href={`/berita/${item.slug}?preview=true`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 focus:outline-none focus:ring-4 focus:ring-gray-200 transition-colors"
        >
          Pratinjau
        </a>
      </div>
      <BeritaEditClient item={item} />
    </div>
  );
}
