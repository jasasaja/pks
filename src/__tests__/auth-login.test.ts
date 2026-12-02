import type { MockInstance } from 'vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { mockLimit, mockCompare, mockRatelimit, mockSlidingWindow } = vi.hoisted(() => ({
  mockLimit: vi.fn(),
  mockCompare: vi.fn(),
  mockRatelimit: vi.fn(),
  mockSlidingWindow: vi.fn(),
}));

vi.mock('@upstash/ratelimit', () => {
  mockRatelimit.mockImplementation(() => ({ limit: mockLimit }));
  mockSlidingWindow.mockImplementation((limit: number, windowText: string) => ({ limit, windowText }));
  return {
    Ratelimit: Object.assign(mockRatelimit, { slidingWindow: mockSlidingWindow }),
  };
});

vi.mock('@upstash/redis', () => ({
  Redis: vi.fn(() => ({})),
}));

vi.mock('bcryptjs', () => ({
  default: { compare: mockCompare },
}));

vi.mock('@/src/lib/db', () => ({
  getDb: vi.fn(),
}));

import { getDb } from '@/src/lib/db';
import { authOptions, DUMMY_PASSWORD_HASH } from '@/src/lib/auth';

type LoginCredentials = { email: string; password: string };
type LoginRequest = { headers?: Record<string, unknown> };
type LoginResult = { id: string; name: string; email: string; role: string };
type Authorize = (credentials: LoginCredentials, req: LoginRequest) => Promise<LoginResult | null>;

const authorize = (authOptions.providers[0] as unknown as { options: { authorize: Authorize } }).options.authorize;
const mockGetDb = vi.mocked(getDb);

const credentials: LoginCredentials = { email: 'Admin@Example.com', password: 'secret123' };

const activeUser = {
  id: 1,
  nama: 'Admin',
  email: 'admin@example.com',
  password_hash: 'stored-hash',
  role: 'ADMIN',
  is_active: true,
};

const expectedUser: LoginResult = {
  id: '1',
  name: 'Admin',
  email: 'admin@example.com',
  role: 'ADMIN',
};

function makeRequest(forwardedFor?: string | string[]): LoginRequest {
  return forwardedFor === undefined ? { headers: {} } : { headers: { 'x-forwarded-for': forwardedFor } };
}

let mockSql: ReturnType<typeof vi.fn>;
let warnSpy: MockInstance;

beforeEach(() => {
  vi.clearAllMocks();
  mockLimit.mockResolvedValue({ success: true });
  mockCompare.mockResolvedValue(true);
  mockSql = vi.fn();
  mockSql.mockResolvedValue([]);
  mockGetDb.mockReturnValue(mockSql as unknown as ReturnType<typeof getDb>);
  process.env.UPSTASH_REDIS_REST_URL = 'https://example.upstash.io';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token';
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  warnSpy.mockRestore();
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
});

describe('admin login authorize', () => {
  it('should return the user when login attempts are within both limits', async () => {
    mockSql.mockResolvedValueOnce([activeUser]);

    const result = await authorize(credentials, makeRequest('192.168.1.1, 10.0.0.1'));

    expect(result).toEqual(expectedUser);
    expect(mockLimit).toHaveBeenCalledTimes(2);
    expect(mockSlidingWindow).toHaveBeenNthCalledWith(1, 5, '15 m');
    expect(mockSlidingWindow).toHaveBeenNthCalledWith(2, 15, '15 m');
    expect(mockRatelimit).toHaveBeenNthCalledWith(1, expect.objectContaining({ prefix: 'login:email' }));
    expect(mockRatelimit).toHaveBeenNthCalledWith(2, expect.objectContaining({ prefix: 'login:ip' }));
    expect(mockLimit).toHaveBeenNthCalledWith(1, 'admin@example.com');
    expect(mockLimit).toHaveBeenNthCalledWith(2, '192.168.1.1');
  });

  it('should reject and skip the database when the email limit is exceeded', async () => {
    mockLimit.mockResolvedValueOnce({ success: false });

    await expect(authorize(credentials, makeRequest('192.168.1.1'))).rejects.toThrow(
      'Terlalu banyak percobaan. Coba lagi dalam 15 menit.'
    );

    expect(mockGetDb).not.toHaveBeenCalled();
  });

  it('should reject and skip the database when the IP limit is exceeded', async () => {
    mockLimit.mockResolvedValueOnce({ success: true }).mockResolvedValueOnce({ success: false });

    await expect(authorize(credentials, makeRequest())).rejects.toThrow(
      'Terlalu banyak percobaan. Coba lagi dalam 15 menit.'
    );

    expect(mockGetDb).not.toHaveBeenCalled();
    expect(mockLimit).toHaveBeenNthCalledWith(2, 'unknown');
  });

  it('should compare the password with the dummy hash when the email is not registered', async () => {
    mockSql.mockResolvedValueOnce([]);
    mockCompare.mockResolvedValue(false);

    await expect(authorize(credentials, makeRequest('192.168.1.1'))).rejects.toThrow('Email atau password salah.');

    expect(mockCompare).toHaveBeenCalledWith(credentials.password, DUMMY_PASSWORD_HASH);
    expect(DUMMY_PASSWORD_HASH).toMatch(/^\$2[aby]\$12\$/);
  });

  it('should return the generic error for an inactive account with a wrong password', async () => {
    mockSql.mockResolvedValueOnce([{ ...activeUser, is_active: false }]);
    mockCompare.mockResolvedValue(false);

    await expect(authorize(credentials, makeRequest('192.168.1.1'))).rejects.toThrow('Email atau password salah.');
  });

  it('should return the inactive account error when the password is correct', async () => {
    mockSql.mockResolvedValueOnce([{ ...activeUser, is_active: false }]);

    await expect(authorize(credentials, makeRequest('192.168.1.1'))).rejects.toThrow(
      'Akun Anda telah dinonaktifkan. Hubungi Super Admin.'
    );
  });

  it('should allow login when Redis environment variables are missing', async () => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    mockSql.mockResolvedValueOnce([activeUser]);

    const result = await authorize(credentials, makeRequest('192.168.1.1'));

    expect(result).toEqual(expectedUser);
    expect(warnSpy).toHaveBeenCalled();
    expect(JSON.stringify(warnSpy.mock.calls)).not.toContain(credentials.email);
    expect(JSON.stringify(warnSpy.mock.calls)).not.toContain('192.168.1.1');
  });

  it('should allow login and warn when Redis throws an error', async () => {
    mockLimit.mockRejectedValue(new Error('redis down'));
    mockSql.mockResolvedValueOnce([activeUser]);

    const result = await authorize(credentials, makeRequest('192.168.1.1'));

    expect(result).toEqual(expectedUser);
    expect(warnSpy).toHaveBeenCalled();
    expect(JSON.stringify(warnSpy.mock.calls)).not.toContain(credentials.email);
    expect(JSON.stringify(warnSpy.mock.calls)).not.toContain('192.168.1.1');
  });
});
