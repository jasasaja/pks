export interface NotificationPayload {
  id: string;
  type: string;
  title: string;
  message: string;
  reference_id: string;
  is_read: boolean;
  created_at: string | Date;
}

interface NotificationRow extends NotificationPayload {
  created_at_raw: string;
}

type NotificationSql = (
  strings: TemplateStringsArray,
  ...params: unknown[]
) => Promise<unknown>;

export async function fetchNewNotifications(
  sql: NotificationSql,
  cursor: string,
  sentIds: Set<string>,
): Promise<{ fresh: NotificationPayload[]; nextCursor: string }> {
  const rows = (await sql`
    SELECT id, type, title, message, reference_id, is_read, created_at, created_at::text AS created_at_raw
    FROM notifications
    WHERE created_at > ${cursor}::timestamptz
    ORDER BY created_at ASC
  `) as NotificationRow[];

  const fresh: NotificationPayload[] = [];

  for (const row of rows) {
    if (sentIds.has(row.id)) continue;

    fresh.push({
      id: row.id,
      type: row.type,
      title: row.title,
      message: row.message,
      reference_id: row.reference_id,
      is_read: row.is_read,
      created_at: row.created_at,
    });

    sentIds.add(row.id);
    if (sentIds.size > 200) {
      const oldest = sentIds.values().next().value;
      if (oldest !== undefined) sentIds.delete(oldest);
    }
  }

  const nextCursor = rows.length > 0 ? rows[rows.length - 1].created_at_raw : cursor;

  return { fresh, nextCursor };
}
