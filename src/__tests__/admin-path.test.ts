import { describe, expect, it } from 'vitest';
import { isAdminPath } from '@/src/lib/admin-path';

describe('isAdminPath', () => {
  it('returns true for the admin root', () => {
    expect(isAdminPath('/admin')).toBe(true);
  });

  it('returns true for an admin login page', () => {
    expect(isAdminPath('/admin/login')).toBe(true);
  });

  it('returns true for a nested admin dashboard page', () => {
    expect(isAdminPath('/admin/dashboard/kta/1')).toBe(true);
  });

  it('returns false for a path that only shares the admin prefix', () => {
    expect(isAdminPath('/administrasi')).toBe(false);
  });

  it('returns false when admin appears later in the path', () => {
    expect(isAdminPath('/berita/admin')).toBe(false);
  });

  it('returns false for the public root', () => {
    expect(isAdminPath('/')).toBe(false);
  });

  it('returns false for an empty path', () => {
    expect(isAdminPath('')).toBe(false);
  });
});
