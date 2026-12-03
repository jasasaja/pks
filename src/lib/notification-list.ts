export interface NotificationListEntry {
  id: string;
}

export function addUniqueNotification<T extends NotificationListEntry>(
  prev: T[],
  notif: T,
): T[] {
  if (prev.some((item) => item.id === notif.id)) return prev;

  return [notif, ...prev].slice(0, 50);
}
