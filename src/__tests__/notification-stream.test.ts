import { describe, expect, it, vi } from 'vitest';
import { fetchNewNotifications } from '@/src/lib/notification-stream';

const row = {
  id: 'notif-1',
  type: 'aspirasi_baru',
  title: 'Aspirasi baru',
  message: 'Pesan aspirasi',
  reference_id: 'ref-1',
  is_read: false,
  created_at: new Date('2026-12-03T12:55:31.900Z'),
  created_at_raw: '2026-12-03 12:55:31.900558+00',
};

const createSql = (rows: unknown[]) => vi.fn(async () => rows);

describe('fetchNewNotifications', () => {
  it('uses the full precision raw timestamp as the next cursor', async () => {
    const sql = createSql([row]);
    const result = await fetchNewNotifications(
      sql,
      '2026-12-03T12:00:00.000Z',
      new Set<string>(),
    );

    expect(result.nextCursor).toBe('2026-12-03 12:55:31.900558+00');
    expect(result.fresh).toHaveLength(1);
    expect(result.fresh[0]).not.toHaveProperty('created_at_raw');
  });

  it('does not return notifications whose ids were already sent', async () => {
    const sql = createSql([row]);
    const sentIds = new Set<string>();
    const first = await fetchNewNotifications(sql, '2026-12-03T12:00:00.000Z', sentIds);
    const second = await fetchNewNotifications(sql, first.nextCursor, sentIds);

    expect(first.fresh).toHaveLength(1);
    expect(second.fresh).toEqual([]);
  });

  it('keeps the cursor unchanged when the query returns no rows', async () => {
    const sql = createSql([]);
    const cursor = '2026-12-03T12:00:00.000Z';
    const result = await fetchNewNotifications(sql, cursor, new Set<string>());

    expect(result.fresh).toEqual([]);
    expect(result.nextCursor).toBe(cursor);
  });
});
