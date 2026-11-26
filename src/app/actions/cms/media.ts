'use server';

import { UTApi } from 'uploadthing/server';
import { getSession } from '@/src/lib/auth-helpers';

export interface MediaFile {
  key: string;
  name: string;
  size: number;
  url: string;
  status: string;
  uploadedAt: string;
}

export interface ListMediaResult {
  files: MediaFile[];
  total: number;
  hasMore: boolean;
}

export async function listMedia(offset = 0, limit = 50): Promise<ListMediaResult> {
  const session = await getSession();
  if (!session) throw new Error('Unauthorized');

  const utapi = new UTApi();
  const result = await utapi.listFiles({ offset, limit });

  const keys = result.files.map(f => f.key);
  const urlResult = await utapi.getFileUrls(keys);

  const urlMap = new Map<string, string>();
  if (urlResult) {
    for (const entry of urlResult.data) {
      urlMap.set(entry.key, entry.url);
    }
  }

  const files: MediaFile[] = result.files.map(f => ({
    key: f.key,
    name: f.name,
    size: f.size,
    url: urlMap.get(f.key) || `https://utfs.io/f/${f.key}`,
    status: f.status,
    uploadedAt: new Date(f.uploadedAt).toISOString(),
  }));

  return { files, total: files.length, hasMore: result.hasMore };
}

export async function deleteMediaFiles(keys: string[]) {
  const session = await getSession();
  if (!session || session.user.role !== 'SUPER_ADMIN') {
    throw new Error('Only Super Admin can delete media files.');
  }

  const utapi = new UTApi();
  return utapi.deleteFiles(keys);
}

export async function getMediaUsage() {
  const session = await getSession();
  if (!session) throw new Error('Unauthorized');

  const utapi = new UTApi();
  return utapi.getUsageInfo();
}
