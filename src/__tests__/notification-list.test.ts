import { describe, expect, it } from 'vitest';
import { addUniqueNotification } from '@/src/lib/notification-list';

type TestNotification = {
  id: string;
  title: string;
};

const makeNotification = (id: string): TestNotification => ({ id, title: id });

describe('addUniqueNotification', () => {
  it('returns the previous list when the id already exists', () => {
    const prev = [makeNotification('a'), makeNotification('b')];
    const result = addUniqueNotification(prev, makeNotification('a'));

    expect(result).toBe(prev);
  });

  it('prepends a notification with a new id', () => {
    const prev = [makeNotification('a')];
    const result = addUniqueNotification(prev, makeNotification('b'));

    expect(result.map((notif) => notif.id)).toEqual(['b', 'a']);
  });

  it('limits the list to the newest 50 notifications', () => {
    const prev = Array.from({ length: 50 }, (_, index) =>
      makeNotification(`old-${index}`),
    );
    const result = addUniqueNotification(prev, makeNotification('new'));

    expect(result).toHaveLength(50);
    expect(result[0].id).toBe('new');
    expect(result.some((notif) => notif.id === 'old-49')).toBe(false);
  });
});
