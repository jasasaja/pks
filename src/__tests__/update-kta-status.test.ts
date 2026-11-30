import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/src/lib/auth-helpers', () => ({
  requireSession: vi.fn(),
}));

vi.mock('@/src/lib/db', () => ({
  getDb: vi.fn(),
}));

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));

import { requireSession } from '@/src/lib/auth-helpers';
import { getDb } from '@/src/lib/db';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { updateKtaStatus } from '@/src/app/actions/update-kta-status';

const mockRequireSession = vi.mocked(requireSession);
const mockGetDb = vi.mocked(getDb);
const mockRevalidatePath = vi.mocked(revalidatePath);
const mockRedirect = vi.mocked(redirect);

const ID = '00000000-0000-4000-8000-000000000001';

type MockSql = ReturnType<typeof vi.fn>;

let mockSql: MockSql;

function createFormData(status: string): FormData {
  const formData = new FormData();
  formData.append('id', ID);
  formData.append('status', status);
  return formData;
}

function createSession(
  role: 'ADMIN' | 'SUPER_ADMIN',
): Awaited<ReturnType<typeof requireSession>> {
  return {
    expires: '2099-01-01T00:00:00.000Z',
    user: {
      id: '00000000-0000-4000-8000-000000000002',
      name: 'Admin Uji',
      email: 'admin@contoh.test',
      role,
    },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockSql = vi.fn().mockResolvedValue([]);
  mockGetDb.mockReturnValue(mockSql as unknown as ReturnType<typeof getDb>);
  mockRedirect.mockImplementation((path) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  });
});

async function expectStatusUpdated(role: 'ADMIN' | 'SUPER_ADMIN', status: string) {
  const destination = `/admin/dashboard/kta/${ID}?msg=Status+berhasil+diubah+ke+${status}`;

  mockRequireSession.mockResolvedValue(createSession(role));

  await expect(updateKtaStatus(createFormData(status))).rejects.toThrow(
    `NEXT_REDIRECT:${destination}`,
  );
  expect(mockRequireSession).toHaveBeenCalledTimes(1);
  expect(mockGetDb).toHaveBeenCalledTimes(1);
  expect(mockSql).toHaveBeenCalledTimes(1);
  expect(mockSql).toHaveBeenCalledWith(
    expect.arrayContaining([expect.stringContaining('UPDATE kta_registrations')]),
    status,
    ID,
  );
  expect(mockRevalidatePath).toHaveBeenCalledTimes(2);
  expect(mockRevalidatePath).toHaveBeenNthCalledWith(1, '/admin/dashboard/kta');
  expect(mockRevalidatePath).toHaveBeenNthCalledWith(2, `/admin/dashboard/kta/${ID}`);
  expect(mockRedirect).toHaveBeenCalledWith(destination);
}

describe('updateKtaStatus', () => {
  it('should reject unauthenticated call before opening the database', async () => {
    mockRequireSession.mockRejectedValue(new Error('NEXT_REDIRECT:/admin/login'));

    await expect(updateKtaStatus(createFormData('APPROVED'))).rejects.toThrow(
      'NEXT_REDIRECT:/admin/login',
    );
    expect(mockRequireSession).toHaveBeenCalledTimes(1);
    expect(mockGetDb).not.toHaveBeenCalled();
    expect(mockSql).not.toHaveBeenCalled();
    expect(mockRevalidatePath).not.toHaveBeenCalled();
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  it('should reject unauthenticated call before validating input', async () => {
    mockRequireSession.mockRejectedValue(new Error('NEXT_REDIRECT:/admin/login'));

    await expect(updateKtaStatus(createFormData('INVALID'))).rejects.toThrow(
      'NEXT_REDIRECT:/admin/login',
    );
    expect(mockRequireSession).toHaveBeenCalledTimes(1);
    expect(mockGetDb).not.toHaveBeenCalled();
    expect(mockSql).not.toHaveBeenCalled();
    expect(mockRevalidatePath).not.toHaveBeenCalled();
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  it('should update status with ADMIN session', async () => {
    await expectStatusUpdated('ADMIN', 'APPROVED');
  });

  it('should update status with SUPER_ADMIN session', async () => {
    await expectStatusUpdated('SUPER_ADMIN', 'APPROVED');
  });
});
